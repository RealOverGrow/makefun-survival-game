// Wildwood Survival — the clearing: the seeded scatter of trees, berry
// bushes and stones, the wolves that hunt the player, and what an axe
// swing does to each of them. Nothing here touches the DOM; main.js owns
// the loop and the input, and render.js owns the drawing.
export const WORLD_W = 1600;
export const WORLD_H = 1000;

/** A small deterministic RNG: the same seed scatters the same clearing. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
export const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
/** The smallest angle between two headings, in radians. */
export function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return Math.abs(d);
}

/** A fresh clearing for a seed: grass patches, trees, bushes and stones. */
export function createWorld(seed) {
  const rng = mulberry32(seed);
  const world = {
    seed,
    rng,
    patches: [],
    trees: [],
    bushes: [],
    stones: [],
    wolves: [],
    day: 1,
    wave: 0,
    betweenWaves: 0,
    respawnT: 0,
  };
  for (let i = 0; i < 90; i++) {
    world.patches.push({ x: rng() * WORLD_W, y: rng() * WORLD_H, r: 24 + rng() * 70, shade: rng() });
  }
  const farFromCenter = (x, y) => dist(x, y, WORLD_W / 2, WORLD_H / 2) > 130;
  let guard = 0;
  while (world.trees.length < 26 && guard++ < 400) {
    const x = 60 + rng() * (WORLD_W - 120);
    const y = 60 + rng() * (WORLD_H - 120);
    if (farFromCenter(x, y)) world.trees.push({ x, y, hp: 3, sway: rng() * Math.PI * 2 });
  }
  guard = 0;
  while (world.bushes.length < 12 && guard++ < 300) {
    const x = 60 + rng() * (WORLD_W - 120);
    const y = 60 + rng() * (WORLD_H - 120);
    if (farFromCenter(x, y)) world.bushes.push({ x, y, berries: 3, regrow: 0 });
  }
  guard = 0;
  while (world.stones.length < 10 && guard++ < 300) {
    const x = 60 + rng() * (WORLD_W - 120);
    const y = 60 + rng() * (WORLD_H - 120);
    if (farFromCenter(x, y)) world.stones.push({ x, y, hp: 3, size: 12 + rng() * 10 });
  }
  return world;
}

/** Wave n brings 2 + n wolves in from the edges of the clearing. */
export function spawnWave(world, n) {
  world.wave = n;
  for (let i = 0; i < 2 + n; i++) spawnWolf(world, n);
}

export function spawnWolf(world, wave = 1) {
  const rng = world.rng;
  const edge = Math.floor(rng() * 4);
  let x;
  let y;
  if (edge === 0) { x = rng() * WORLD_W; y = 40; }
  else if (edge === 1) { x = rng() * WORLD_W; y = WORLD_H - 40; }
  else if (edge === 2) { x = 40; y = rng() * WORLD_H; }
  else { x = WORLD_W - 40; y = rng() * WORLD_H; }
  world.wolves.push({
    x, y,
    hp: 2 + Math.floor(wave / 3),
    speed: 105 + Math.min(60, wave * 6) + rng() * 20,
    biteCd: 0,
    wob: rng() * Math.PI * 2,
  });
}

/** Move the wolves toward the player; returns the damage their bites deal. */
export function updateWolves(world, player, dt) {
  let damage = 0;
  for (const w of world.wolves) {
    w.biteCd -= dt;
    w.wob += dt * 2;
    const d = dist(w.x, w.y, player.x, player.y);
    const a = Math.atan2(player.y - w.y, player.x - w.x) + Math.sin(w.wob) * 0.25;
    const speed = w.speed * (d > 240 ? 1.15 : 1);
    w.x += Math.cos(a) * speed * dt;
    w.y += Math.sin(a) * speed * dt;
    if (d < 34 && w.biteCd <= 0) {
      damage += 9;
      w.biteCd = 1.0;
      w.x -= Math.cos(a) * 14;
      w.y -= Math.sin(a) * 14;
    }
  }
  for (let i = 0; i < world.wolves.length; i++) {
    for (let j = i + 1; j < world.wolves.length; j++) {
      const a = world.wolves[i];
      const b = world.wolves[j];
      const d = dist(a.x, a.y, b.x, b.y);
      if (d < 28 && d > 0.01) {
        const push = (28 - d) / 2;
        const nx = (b.x - a.x) / d;
        const ny = (b.y - a.y) / d;
        a.x -= nx * push; a.y -= ny * push;
        b.x += nx * push; b.y += ny * push;
      }
    }
  }
  return damage;
}

/** One axe swing: trees and stones in the arc lose a hit, wolves take one too. */
export function chop(world, player) {
  const out = { wood: 0, stone: 0, kills: 0, hit: false };
  const inArc = (x, y) =>
    dist(player.x, player.y, x, y) <= AXE_RANGE + 14 &&
    angleDiff(Math.atan2(y - player.y, x - player.x), player.facing) <= AXE_ARC;
  for (const t of world.trees) {
    if (t.hp > 0 && inArc(t.x, t.y)) {
      t.hp--;
      out.wood++;
      out.hit = true;
      if (t.hp <= 0) out.wood += 2;
    }
  }
  world.trees = world.trees.filter((t) => t.hp > 0);
  for (const s of world.stones) {
    if (s.hp > 0 && inArc(s.x, s.y)) {
      s.hp--;
      out.stone++;
      out.hit = true;
      if (s.hp <= 0) out.stone += 2;
    }
  }
  world.stones = world.stones.filter((s) => s.hp > 0);
  for (const w of world.wolves) {
    if (inArc(w.x, w.y)) {
      w.hp--;
      out.hit = true;
      const a = Math.atan2(w.y - player.y, w.x - player.x);
      w.x += Math.cos(a) * 26;
      w.y += Math.sin(a) * 26;
      if (w.hp <= 0) out.kills++;
    }
  }
  world.wolves = world.wolves.filter((w) => w.hp > 0);
  return out;
}

/** Berries picked by walking over a bush; a picked bush regrows in 20 s. */
export function pickupBerries(world, player) {
  let n = 0;
  for (const b of world.bushes) {
    if (b.berries > 0 && dist(player.x, player.y, b.x, b.y) < 30) {
      n += b.berries;
      b.berries = 0;
      b.regrow = 20;
    }
  }
  return n;
}

/** Bushes regrow; trees and stones trickle back so the clearing never empties. */
export function maintainResources(world, dt) {
  for (const b of world.bushes) {
    if (b.berries === 0) {
      b.regrow -= dt;
      if (b.regrow <= 0) b.berries = 3;
    }
  }
  world.respawnT -= dt;
  if (world.respawnT <= 0) {
    world.respawnT = 8;
    const rng = world.rng;
    if (world.trees.length < 20) {
      world.trees.push({ x: 60 + rng() * (WORLD_W - 120), y: 60 + rng() * (WORLD_H - 120), hp: 3, sway: rng() * Math.PI * 2 });
    }
    if (world.stones.length < 8) {
      world.stones.push({ x: 60 + rng() * (WORLD_W - 120), y: 60 + rng() * (WORLD_H - 120), hp: 3, size: 12 + rng() * 10 });
    }
  }
}

const AXE_RANGE = 82;
const AXE_ARC = 1.05;

