// Wildwood Survival — the look: the dusk forest, the day/night light, the
// player and the wolves, the bars and counters, and the title and
// game-over screens. Every draw is plain canvas paths; no images.
import { WORLD_W, WORLD_H } from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bar(ctx, x, y, w, h, frac, fill, label) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x - 2, y - 2, w + 4, h + 4, 6);
  ctx.fill();
  ctx.fillStyle = '#222';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 6, y + h / 2 + 0.5);
}

/** The forest floor, the trees, bushes and stones inside the camera view. */
export function drawGround(ctx, world, cam) {
  ctx.save();
  ctx.translate(-cam.x, -cam.y);
  ctx.fillStyle = '#2c4a26';
  ctx.fillRect(cam.x, cam.y, cam.w, cam.h);
  for (const p of world.patches) {
    if (p.x + p.r < cam.x || p.x - p.r > cam.x + cam.w || p.y + p.r < cam.y || p.y - p.r > cam.y + cam.h) continue;
    ctx.fillStyle = p.shade < 0.5 ? 'rgba(0,0,0,0.10)' : 'rgba(255,255,200,0.05)';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // A faint clearing ring where the player started, so the middle reads.
  ctx.strokeStyle = 'rgba(220,230,180,0.10)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(WORLD_W / 2, WORLD_H / 2, 120, 0, Math.PI * 2);
  ctx.stroke();
  for (const s of world.stones) {
    if (s.x < cam.x - 40 || s.x > cam.x + cam.w + 40 || s.y < cam.y - 40 || s.y > cam.y + cam.h + 40) continue;
    ctx.fillStyle = '#8b8f96';
    ctx.beginPath();
    ctx.moveTo(s.x - s.size, s.y + s.size * 0.5);
    ctx.lineTo(s.x - s.size * 0.4, s.y - s.size * 0.7);
    ctx.lineTo(s.x + s.size * 0.6, s.y - s.size * 0.5);
    ctx.lineTo(s.x + s.size, s.y + s.size * 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.moveTo(s.x - s.size * 0.4, s.y - s.size * 0.7);
    ctx.lineTo(s.x + s.size * 0.6, s.y - s.size * 0.5);
    ctx.lineTo(s.x + s.size * 0.2, s.y - s.size * 0.1);
    ctx.closePath();
    ctx.fill();
  }
  for (const b of world.bushes) {
    if (b.x < cam.x - 40 || b.x > cam.x + cam.w + 40 || b.y < cam.y - 40 || b.y > cam.y + cam.h + 40) continue;
    ctx.fillStyle = '#1f5c22';
    ctx.beginPath();
    ctx.arc(b.x - 10, b.y + 4, 13, 0, Math.PI * 2);
    ctx.arc(b.x + 10, b.y + 4, 13, 0, Math.PI * 2);
    ctx.arc(b.x, b.y - 8, 14, 0, Math.PI * 2);
    ctx.fill();
    if (b.berries > 0) {
      ctx.fillStyle = '#e5484d';
      for (let i = 0; i < b.berries; i++) {
        const a = -0.6 + i * 0.7;
        ctx.beginPath();
        ctx.arc(b.x + Math.cos(a) * 11, b.y - 4 + Math.sin(a) * 7, 3.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  for (const t of world.trees) {
    if (t.x < cam.x - 50 || t.x > cam.x + cam.w + 50 || t.y < cam.y - 50 || t.y > cam.y + cam.h + 50) continue;
    const sway = Math.sin(t.sway) * 2;
    ctx.fillStyle = '#5d3f22';
    ctx.fillRect(t.x - 5, t.y - 6, 10, 26);
    ctx.fillStyle = t.hp >= 3 ? '#2f6b2a' : t.hp === 2 ? '#3a7d33' : '#4c8f3e';
    ctx.beginPath();
    ctx.arc(t.x - 12 + sway, t.y - 16, 17, 0, Math.PI * 2);
    ctx.arc(t.x + 12 + sway, t.y - 16, 17, 0, Math.PI * 2);
    ctx.arc(t.x + sway, t.y - 30, 19, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** The wolves and the player, drawn in world coordinates. */
export function drawActors(ctx, game, cam) {
  const { world, player } = game;
  ctx.save();
  ctx.translate(-cam.x, -cam.y);
  for (const w of world.wolves) {
    const a = Math.atan2(player.y - w.y, player.x - w.x);
    ctx.save();
    ctx.translate(w.x, w.y);
    ctx.rotate(a);
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 20, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6b7280';
    ctx.beginPath();
    ctx.ellipse(0, 0, 20, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(10, -8);
    ctx.lineTo(16, -16);
    ctx.lineTo(20, -6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#4b5563';
    ctx.beginPath();
    ctx.ellipse(-20, 0, 8, 4, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e5484d';
    ctx.beginPath();
    ctx.arc(12, -4, 2.2, 0, Math.PI * 2);
    ctx.arc(12, 4, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // The player: a forager with an axe, swinging when asked.
  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 12, 16, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  if (player.hurtT > 0) {
    ctx.fillStyle = 'rgba(229,72,77,0.35)';
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.fill();
  }
  const swingA = player.swing > 0 ? player.facing + (0.22 - player.swing) * 6 : player.facing;
  ctx.strokeStyle = '#7a5230';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(swingA) * 30, Math.sin(swingA) * 30);
  ctx.stroke();
  ctx.fillStyle = '#b9c0c9';
  ctx.beginPath();
  ctx.arc(Math.cos(swingA) * 32, Math.sin(swingA) * 32, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2e8b74';
  ctx.beginPath();
  ctx.arc(0, 0, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(Math.cos(player.facing) * 4, Math.sin(player.facing) * 4, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

/** The night: darkness over everything, with a ring of light around the player. */
export function drawNight(ctx, game, w, h, cam, darkness) {
  if (darkness <= 0.01) return;
  ctx.fillStyle = `rgba(5,8,28,${(darkness * 0.52).toFixed(3)})`;
  ctx.fillRect(0, 0, w, h);
  const px = game.player.x - cam.x;
  const py = game.player.y - cam.y;
  const glow = ctx.createRadialGradient(px, py, 40, px, py, 300);
  glow.addColorStop(0, 'rgba(255,220,140,0.20)');
  glow.addColorStop(1, 'rgba(255,220,140,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);
}

/** Health, hunger, stores, day, wave and score across the top. */
export function drawHud(ctx, game, w) {
  const p = game.player;
  const g = game;
  bar(ctx, 16, 14, 220, 18, p.hp / 100, '#d64545', `HP ${Math.ceil(p.hp)}`);
  bar(ctx, 16, 38, 220, 18, p.hunger / 100, '#e8912d', `FOOD ${Math.ceil(p.hunger)}`);
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, 14, 62, 268, 26, 6);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`WOOD ${p.wood}   STONE ${p.stone}   BERRIES ${p.berries}  (E to eat)`, 22, 76);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(`SCORE ${g.score}`, w - 16, 26);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 14px system-ui, sans-serif';
  const cycle = (g.dayT % 60) / 60;
  const when = cycle < 0.62 ? 'DAY' : 'NIGHT';
  ctx.fillText(`DAY ${g.world.day}  ·  WAVE ${g.world.wave}  ·  ${when}`, w - 16, 50);
  if (g.messageT > 0) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    const tw = ctx.measureText(g.message).width;
    roundRect(ctx, w / 2 - tw / 2 - 14, 92, tw + 28, 36, 8);
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(g.message, w / 2, 111);
  }
}

function overlay(ctx, w, h, alpha) {
  ctx.fillStyle = `rgba(8,14,10,${alpha})`;
  ctx.fillRect(0, 0, w, h);
}

function centerText(ctx, lines, w, h) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  let y = h / 2 - (lines.length - 1) * 26;
  for (const line of lines) {
    ctx.font = line.font;
    ctx.fillStyle = line.color;
    ctx.fillText(line.text, w / 2, y);
    y += line.gap ?? 52;
  }
}

/** The title screen over the clearing. */
export function drawTitle(ctx, game, w, h) {
  overlay(ctx, w, h, 0.62);
  centerText(ctx, [
    { text: 'WILDWOOD SURVIVAL', font: 'bold 54px system-ui, sans-serif', color: '#ffe9a8', gap: 64 },
    { text: 'Forage by day. Survive the wolves by night.', font: '20px system-ui, sans-serif', color: '#e8f0df', gap: 40 },
    { text: 'WASD move  ·  mouse aim  ·  click or Space to swing the axe', font: '16px system-ui, sans-serif', color: '#cfe3c8', gap: 30 },
    { text: 'Walk over berry bushes to pick them  ·  E eats a berry  ·  R restarts', font: '16px system-ui, sans-serif', color: '#cfe3c8', gap: 44 },
    { text: 'Click or press Enter to begin', font: 'bold 20px system-ui, sans-serif', color: '#fff', gap: 30 },
    { text: game.best > 0 ? `Best score: ${game.best}` : 'How many days can you last?', font: '15px system-ui, sans-serif', color: '#9db894' },
  ], w, h);
}

/** The game-over screen with the run's numbers. */
export function drawGameOver(ctx, game, w, h) {
  overlay(ctx, w, h, 0.72);
  const p = game.player;
  centerText(ctx, [
    { text: 'YOU DID NOT SURVIVE', font: 'bold 44px system-ui, sans-serif', color: '#ff9a9a', gap: 58 },
    { text: `The wildwood keeps what it takes.`, font: '19px system-ui, sans-serif', color: '#e8f0df', gap: 44 },
    { text: `Days survived: ${game.world.day}    Wolves defeated: ${p.kills}    Gathered: ${p.gathered}`, font: '17px system-ui, sans-serif', color: '#fff', gap: 34 },
    { text: `Survived ${Math.floor(game.survived)}s  ·  Score ${game.score}${game.score >= game.best && game.score > 0 ? '  ·  New best!' : ''}`, font: 'bold 22px system-ui, sans-serif', color: '#ffe9a8', gap: 48 },
    { text: 'Press R to try again', font: 'bold 19px system-ui, sans-serif', color: '#fff' },
  ], w, h);
}

