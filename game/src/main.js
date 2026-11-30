// Wildwood Survival — the session: the loop, the input, the waves, the
// hunger and health, the score, and the staged states the screenshots
// use (?shot=start|play|gameover, same seed every load). Plain static
// files, no network, no libraries.
import { WORLD_W, WORLD_H, clamp, createWorld, mulberry32, spawnWave, spawnWolf, updateWolves, chop, pickupBerries, maintainResources } from './world.js';
import { drawGround, drawActors, drawHud, drawNight, drawTitle, drawGameOver } from './render.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(location.search);
const SEED = Number(params.get('seed') || 7) || 7;
const SHOT = params.get('shot') || '';

const DAY_LENGTH = 60; // seconds of daylight-and-night per day
const NIGHT_START = 0.62; // fraction of the day when night falls
const HUNGER_DRAIN = 100 / 240; // a full belly lasts about four minutes
const PLAYER_SPEED = 230;
const AXE_RANGE = 82;
const AXE_ARC = 1.05;

function newPlayer() {
  return {
    x: WORLD_W / 2, y: WORLD_H / 2, r: 16,
    hp: 100, hunger: 100,
    wood: 0, stone: 0, berries: 0,
    gathered: 0, kills: 0,
    facing: -Math.PI / 2, swing: 0, swingCd: 0, hurtT: 0,
  };
}

function newGame(seed) {
  return {
    seed,
    world: createWorld(seed),
    player: newPlayer(),
    state: 'title', // title | playing | gameover
    staging: false, // a ?shot= state renders frozen, so shots repeat
    dayT: 8, // seconds into the day; dawn breaks a little after start
    survived: 0,
    score: 0,
    message: '',
    messageT: 0,
    best: 0,
    // The camera, so the first update after a restart never reads it
    // before the first render has placed it.
    cam: { x: 0, y: 0, w: 1280, h: 720 },
  };
}

let game = newGame(SEED);
try {
  game.best = Number(localStorage.getItem('wildwood-best') || 0) || 0;
} catch {
  game.best = 0;
}

const keys = new Set();
let mouse = { x: 0, y: 0, down: false };

function scoreOf(g) {
  return g.player.kills * 50 + g.player.gathered * 10 + (g.world.day - 1) * 100 + Math.floor(g.survived);
}

function daylight(g) {
  const c = (g.dayT % DAY_LENGTH) / DAY_LENGTH;
  if (c < NIGHT_START - 0.08) return 1;
  if (c < NIGHT_START) return 1 - (c - (NIGHT_START - 0.08)) / 0.08;
  if (c < 0.97) return 0;
  return (c - 0.97) / 0.03;
}

function say(text) {
  game.message = text;
  game.messageT = 3;
  statusEl.textContent = text;
}

function startGame() {
  const best = game.best;
  game = newGame(SEED);
  game.best = best;
  game.state = 'playing';
  spawnWave(game.world, 1);
  say('Wave 1 — the wolves come at dusk');
  sfx.click();
}

function gameOver() {
  game.state = 'gameover';
  game.score = scoreOf(game);
  game.player.hp = 0;
  if (game.score > game.best) {
    game.best = game.score;
    try { localStorage.setItem('wildwood-best', String(game.best)); } catch { /* best score is a nicety */ }
  }
  statusEl.textContent = `Game over. Score ${game.score} after ${game.world.day} days.`;
}

function doSwing() {
  if (game.state !== 'playing' || game.player.swingCd > 0) return;
  const p = game.player;
  p.swing = 0.22;
  p.swingCd = 0.38;
  const out = chop(game.world, p);
  p.wood += out.wood;
  p.stone += out.stone;
  p.gathered += out.wood + out.stone;
  p.kills += out.kills;
  if (out.kills > 0) sfx.wolfDie();
  else if (out.hit) sfx.chop();
}

function eatBerry() {
  const p = game.player;
  if (game.state !== 'playing' || p.berries <= 0 || p.hunger >= 100) return;
  p.berries--;
  p.hunger = Math.min(100, p.hunger + 24);
  sfx.eat();
}

function update(dt) {
  const g = game;
  const p = g.player;
  g.survived += dt;
  g.dayT += dt;
  if (g.dayT >= DAY_LENGTH) {
    g.dayT -= DAY_LENGTH;
    g.world.day++;
    say(`Day ${g.world.day} — dawn breaks`);
    sfx.dawn();
  }
  let mx = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
  let my = (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - (keys.has('w') || keys.has('arrowup') ? 1 : 0);
  if (mx !== 0 || my !== 0) {
    const len = Math.hypot(mx, my);
    p.x = clamp(p.x + (mx / len) * PLAYER_SPEED * dt, 24, WORLD_W - 24);
    p.y = clamp(p.y + (my / len) * PLAYER_SPEED * dt, 24, WORLD_H - 24);
  }
  p.facing = Math.atan2(mouse.y + g.cam.y - p.y, mouse.x + g.cam.x - p.x);
  p.swing = Math.max(0, p.swing - dt);
  p.swingCd = Math.max(0, p.swingCd - dt);
  p.hurtT = Math.max(0, p.hurtT - dt);
  g.messageT = Math.max(0, g.messageT - dt);
  if (keys.has(' ') || mouse.down) doSwing();
  p.hunger = Math.max(0, p.hunger - HUNGER_DRAIN * dt);
  if (p.hunger <= 0) p.hp -= 3 * dt;
  else if (p.hunger > 60) p.hp = Math.min(100, p.hp + 1.5 * dt);
  const picked = pickupBerries(g.world, p);
  if (picked > 0) {
    p.berries += picked;
    p.gathered += picked;
    sfx.pickup();
  }
  const damage = updateWolves(g.world, p, dt);
  if (damage > 0) {
    p.hp -= damage;
    p.hurtT = 0.3;
    sfx.hurt();
  }
  if (g.world.wolves.length === 0) {
    g.world.betweenWaves += dt;
    if (g.world.betweenWaves > 4) {
      spawnWave(g.world, g.world.wave + 1);
      say(`Wave ${g.world.wave} — the wolves come`);
      sfx.wave();
      g.world.betweenWaves = 0;
    }
  } else {
    g.world.betweenWaves = 0;
  }
  if (daylight(g) < 0.3 && g.world.wolves.length < 3) {
    g.trickleT = (g.trickleT || 0) + dt;
    if (g.trickleT > 18) {
      g.trickleT = 0;
      spawnWolf(g.world, g.world.wave);
    }
  }
  maintainResources(g.world, dt);
  g.score = scoreOf(g);
  if (p.hp <= 0) gameOver();
}

function render() {
  const w = canvas.width;
  const h = canvas.height;
  const p = game.player;
  game.cam = {
    w, h,
    x: w >= WORLD_W ? (WORLD_W - w) / 2 : clamp(p.x - w / 2, 0, WORLD_W - w),
    y: h >= WORLD_H ? (WORLD_H - h) / 2 : clamp(p.y - h / 2, 0, WORLD_H - h),
  };
  ctx.clearRect(0, 0, w, h);
  drawGround(ctx, game.world, game.cam);
  drawActors(ctx, game, game.cam);
  drawNight(ctx, game, w, h, game.cam, 1 - daylight(game));
  if (game.state === 'playing') drawHud(ctx, game, w);
  else if (game.state === 'title') drawTitle(ctx, game, w, h);
  else if (game.state === 'gameover') drawGameOver(ctx, game, w, h);
}

let last = 0;
function loop(ts) {
  const dt = Math.min(0.05, (ts - last) / 1000 || 0);
  last = ts;
  if (!game.staging && game.state === 'playing') update(dt);
  render();
  requestAnimationFrame(loop);
}

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

window.addEventListener('keydown', (e) => {
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(e.key.toLowerCase())) e.preventDefault();
  game.staging = false;
  const k = e.key.toLowerCase();
  keys.add(k);
  if (k === 'enter' && game.state === 'title') startGame();
  else if (k === 'r' && (game.state === 'gameover' || game.state === 'playing')) startGame();
  else if (k === 'e') eatBerry();
  else if (k === ' ') doSwing();
});
window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
canvas.addEventListener('mousemove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; });
canvas.addEventListener('mousedown', (e) => {
  mouse.x = e.clientX;
  mouse.y = e.clientY;
  mouse.down = true;
  game.staging = false;
  if (game.state === 'title') startGame();
  else doSwing();
});
window.addEventListener('mouseup', () => { mouse.down = false; });

/** Staged states for screenshots: the same seed builds the same picture. */
function stageShot() {
  if (SHOT === 'start') {
    game.state = 'title';
    game.staging = true;
    const rng = mulberry32(SEED * 7 + 1);
    for (let i = 0; i < 3; i++) {
      const a = rng() * Math.PI * 2;
      game.world.wolves.push({ x: WORLD_W / 2 + Math.cos(a) * 260, y: WORLD_H / 2 + Math.sin(a) * 180, hp: 2, speed: 0, biteCd: 0, wob: 0 });
    }
  } else if (SHOT === 'play') {
    game.state = 'playing';
    game.staging = true;
    game.world.day = 2;
    game.world.wave = 2;
    game.dayT = 0.55 * DAY_LENGTH;
    game.survived = 95;
    const p = game.player;
    p.x = WORLD_W / 2 + 40;
    p.y = WORLD_H / 2 + 10;
    p.hp = 72;
    p.hunger = 54;
    p.wood = 6;
    p.stone = 4;
    p.berries = 3;
    p.kills = 4;
    p.gathered = 13;
    p.facing = -0.6;
    p.swing = 0.14;
    const rng = mulberry32(SEED * 31 + 5);
    for (let i = 0; i < 4; i++) {
      const a = -2.2 + i * 0.9 + rng() * 0.3;
      const d = 150 + rng() * 110;
      game.world.wolves.push({ x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d, hp: 2, speed: 0, biteCd: 0, wob: 0 });
    }
    game.score = scoreOf(game);
    say('Wave 2 — the wolves come');
  } else if (SHOT === 'gameover') {
    game.state = 'gameover';
    game.staging = true;
    game.world.day = 3;
    game.world.wave = 3;
    game.survived = 214;
    const p = game.player;
    p.hp = 0;
    p.hunger = 0;
    p.kills = 7;
    p.gathered = 31;
    p.wood = 14;
    p.stone = 9;
    p.berries = 2;
    game.score = 480;
    const rng = mulberry32(SEED * 13 + 2);
    for (let i = 0; i < 3; i++) {
      const a = rng() * Math.PI * 2;
      game.world.wolves.push({ x: WORLD_W / 2 + Math.cos(a) * 220, y: WORLD_H / 2 + Math.sin(a) * 160, hp: 2, speed: 0, biteCd: 0, wob: 0 });
    }
  }
}

stageShot();
game.cam = { x: 0, y: 0, w: canvas.width, h: canvas.height };
requestAnimationFrame(loop);

// Hooks the playtest drives: state, player, wolves and score, read-only
// except for start(), which begins a fresh run.
window.WW = {
  game: () => game,
  state: () => game.state,
  score: () => game.score,
  start: startGame,
  player: () => game.player,
  wolves: () => game.world.wolves,
  daylight: () => daylight(game),
};

