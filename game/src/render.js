// Render: every pixel the player sees — night sky, lantern, falling things,
// particles, the HUD (score on top, lives in the corner, wave number) and
// the title / pause / game-over screens. Canvas 2D only, no images.
import { COLORS, GAME_WIDTH, GAME_HEIGHT, PLAY_FLOOR, LANTERN_RADIUS, MAX_LIVES } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawBackground(ctx, stars, time, wind) {
  const g = ctx.createLinearGradient(0, 0, 0, GAME_HEIGHT);
  g.addColorStop(0, COLORS.skyTop);
  g.addColorStop(0.55, COLORS.skyMid);
  g.addColorStop(1, COLORS.skyBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  // Stars.
  for (const s of stars) {
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(time * s.speed + s.twinkle));
    ctx.globalAlpha = tw * 0.9;
    ctx.fillStyle = '#dfe6ff';
    ctx.fillRect(s.x, s.y, s.size, s.size);
  }
  ctx.globalAlpha = 1;

  // Distant ember-glow hills.
  ctx.fillStyle = 'rgba(20, 10, 50, 0.85)';
  ctx.beginPath();
  ctx.moveTo(0, GAME_HEIGHT);
  ctx.lineTo(0, 560);
  ctx.quadraticCurveTo(240, 500, 480, 556);
  ctx.quadraticCurveTo(720, 600, GAME_WIDTH, 540);
  ctx.lineTo(GAME_WIDTH, GAME_HEIGHT);
  ctx.closePath();
  ctx.fill();

  // Wind streaks when a gust blows.
  if (Math.abs(wind) > 20) {
    ctx.strokeStyle = `rgba(180, 200, 255, ${Math.min(0.35, Math.abs(wind) / 300)})`;
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const y = 90 + i * 78 + ((time * 60) % 78);
      const x0 = (i * 173) % GAME_WIDTH;
      ctx.beginPath();
      ctx.moveTo(x0, y);
      ctx.lineTo(x0 + Math.sign(wind) * 70, y);
      ctx.stroke();
    }
  }
}

export function drawLantern(ctx, x, time, dashing, shielded, magnetized) {
  const y = PLAY_FLOOR;
  const bob = Math.sin(time * 3) * 2;

  if (magnetized) {
    ctx.strokeStyle = 'rgba(125, 255, 176, 0.5)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.arc(x, y + bob, LANTERN_RADIUS + 46, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  const glow = ctx.createRadialGradient(x, y + bob, 6, x, y + bob, 90);
  glow.addColorStop(0, COLORS.lanternGlow);
  glow.addColorStop(1, 'rgba(255, 190, 60, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y + bob, 90, 0, Math.PI * 2);
  ctx.fill();

  // Lantern body: a brass cage around a bright flame.
  ctx.fillStyle = '#7a5a1e';
  ctx.fillRect(x - 26, y - 8 + bob, 52, 10);
  ctx.fillStyle = '#a87c2a';
  ctx.fillRect(x - 22, y - 34 + bob, 44, 8);
  ctx.fillStyle = 'rgba(255, 220, 120, 0.9)';
  ctx.beginPath();
  ctx.moveTo(x, y - 30 + bob);
  ctx.quadraticCurveTo(x + 14, y - 12 + bob, x + 9, y + 2 + bob);
  ctx.quadraticCurveTo(x, y + 8 + bob, x - 9, y + 2 + bob);
  ctx.quadraticCurveTo(x - 14, y - 12 + bob, x, y - 30 + bob);
  ctx.fill();
  ctx.fillStyle = '#fff8dd';
  ctx.beginPath();
  ctx.ellipse(x, y - 12 + bob, 5, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  if (shielded) {
    ctx.strokeStyle = 'rgba(125, 220, 255, 0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y + bob, LANTERN_RADIUS + 12, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (dashing) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(x - 40 - i * 12, y - 10 + i * 10 + bob);
      ctx.lineTo(x - 58 - i * 12, y - 10 + i * 10 + bob);
      ctx.stroke();
    }
  }
}

export function drawEmber(ctx, e, time) {
  const flicker = 0.85 + 0.15 * Math.sin(time * 6 + e.spin);
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(Math.sin(e.spin) * 0.25);
  if (e.kind === 'comet') {
    // Short fading tail along the fall direction, never a long stick.
    const len = Math.hypot(e.vx, e.vy) || 1;
    const tx = e.vx / len;
    const ty = e.vy / len;
    for (let i = 1; i <= 3; i++) {
      ctx.globalAlpha = flicker * (0.5 - i * 0.13);
      ctx.fillStyle = COLORS.comet;
      ctx.beginPath();
      ctx.arc(-tx * i * 9, -ty * i * 9, e.r * (1 - i * 0.22), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = flicker;
    ctx.fillStyle = COLORS.comet;
  } else {
    ctx.fillStyle = COLORS.ember;
  }
  ctx.globalAlpha = flicker;
  ctx.beginPath();
  ctx.moveTo(0, -e.r);
  ctx.quadraticCurveTo(e.r, 0, 0, e.r);
  ctx.quadraticCurveTo(-e.r, 0, 0, -e.r);
  ctx.fill();
  ctx.fillStyle = COLORS.emberCore;
  ctx.beginPath();
  ctx.arc(0, 0, e.r * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawCinder(ctx, c) {
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.rotate(c.spin);
  ctx.fillStyle = COLORS.cinder;
  ctx.beginPath();
  for (let i = 0; i < c.spikes * 2; i++) {
    const a = (i / (c.spikes * 2)) * Math.PI * 2;
    const r = i % 2 === 0 ? c.r + 6 : c.r - 2;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLORS.cinderCore;
  ctx.beginPath();
  ctx.arc(0, 0, c.r * 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff5d73';
  ctx.beginPath();
  ctx.arc(-c.r * 0.18, -c.r * 0.15, 2.4, 0, Math.PI * 2);
  ctx.arc(c.r * 0.18, -c.r * 0.15, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

const POWERUP_GLYPHS = { magnet: 'M', shield: 'S', double: '2x', slow: '◷', life: '+' };
const POWERUP_COLORS = { magnet: '#7dffb0', shield: '#7ddcff', double: '#ffd76a', slow: '#c9a7ff', life: '#ff8fb0' };

export function drawPowerUp(ctx, p) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(Math.sin(p.spin) * 0.12);
  const color = POWERUP_COLORS[p.type];
  ctx.fillStyle = 'rgba(10, 12, 30, 0.9)';
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, p.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.font = p.type === 'double' ? 'bold 13px monospace' : 'bold 16px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(POWERUP_GLYPHS[p.type], 0, 1);
  ctx.restore();
}

export function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
}

function drawFlameIcon(ctx, x, y, lit) {
  ctx.fillStyle = lit ? COLORS.ember : 'rgba(120, 110, 160, 0.35)';
  ctx.beginPath();
  ctx.moveTo(x, y - 9);
  ctx.quadraticCurveTo(x + 7, y, x + 4, y + 5);
  ctx.quadraticCurveTo(x, y + 8, x - 4, y + 5);
  ctx.quadraticCurveTo(x - 7, y, x, y - 9);
  ctx.fill();
}

export function drawHud(ctx, state) {
  // Score, dead centre on top.
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.font = 'bold 15px monospace';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('SCORE', GAME_WIDTH / 2, 12);
  ctx.font = 'bold 34px monospace';
  ctx.fillStyle = COLORS.hudText;
  ctx.fillText(String(state.score).padStart(6, '0'), GAME_WIDTH / 2, 30);

  // Wave number, top left.
  ctx.textAlign = 'left';
  ctx.font = 'bold 15px monospace';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('WAVE', 20, 12);
  ctx.font = 'bold 30px monospace';
  ctx.fillStyle = COLORS.hudText;
  ctx.fillText(`${state.wave} / 12`, 20, 30);
  ctx.font = '13px monospace';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText(`${state.resolved}/${state.quota} embers`, 20, 66);

  // Lives (flames) + credits, top right corner.
  ctx.textAlign = 'right';
  ctx.font = 'bold 15px monospace';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('LIVES', GAME_WIDTH - 20, 12);
  for (let i = 0; i < MAX_LIVES; i++) {
    drawFlameIcon(ctx, GAME_WIDTH - 28 - i * 24, 52, i < state.lives);
  }
  ctx.font = '13px monospace';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText(`HI ${String(state.hiScore).padStart(6, '0')}`, GAME_WIDTH - 20, 66);

  // Combo meter under the score.
  if (state.combo >= 2) {
    const mult = Math.min(1 + Math.floor(state.combo / 8), 8);
    ctx.textAlign = 'center';
    ctx.font = 'bold 17px monospace';
    ctx.fillStyle = mult >= 4 ? '#ff9d5c' : COLORS.ember;
    ctx.fillText(`COMBO x${mult}  (${state.combo})`, GAME_WIDTH / 2, 72);
    ctx.fillStyle = 'rgba(255, 194, 61, 0.25)';
    ctx.fillRect(GAME_WIDTH / 2 - 60, 94, 120, 5);
    ctx.fillStyle = COLORS.ember;
    ctx.fillRect(GAME_WIDTH / 2 - 60, 94, 120 * ((state.combo % 8) / 8), 5);
  }

  // Active power-up timers, bottom left.
  let py = GAME_HEIGHT - 24;
  ctx.textAlign = 'left';
  ctx.font = 'bold 13px monospace';
  for (const [name, left] of Object.entries(state.timers)) {
    if (left <= 0) continue;
    ctx.fillStyle = POWERUP_COLORS[name] || '#ffffff';
    ctx.fillText(`${name.toUpperCase()} ${Math.ceil(left)}s`, 20, py);
    py -= 18;
  }

  // Dash cooldown pip, bottom right.
  ctx.textAlign = 'right';
  ctx.fillStyle = state.dashReady ? COLORS.safe : COLORS.hudDim;
  ctx.font = 'bold 13px monospace';
  ctx.fillText(state.dashReady ? 'DASH READY [SPACE]' : 'DASH …', GAME_WIDTH - 20, GAME_HEIGHT - 24);

  // Wind warning.
  if (state.windLabel) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 16px monospace';
    ctx.fillStyle = '#bcd2ff';
    ctx.fillText(`⚠ ${state.windLabel} GUST ⚠`, GAME_WIDTH / 2, 118);
  }
}

export function drawTitle(ctx, time, hiScore) {
  ctx.fillStyle = 'rgba(8, 8, 26, 0.55)';
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.ember;
  ctx.font = 'bold 64px monospace';
  ctx.fillText('EMBERKEEPER', GAME_WIDTH / 2, 150);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 22px monospace';
  ctx.fillText('12 waves of falling fire — catch the embers,', GAME_WIDTH / 2, 225);
  ctx.fillText('dodge the cinders, keep the last lantern lit.', GAME_WIDTH / 2, 255);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '16px monospace';
  ctx.fillText('← → / A D or MOUSE to move   •   SPACE dash   •   P pause   •   M mute', GAME_WIDTH / 2, 310);
  ctx.fillText('Comets are worth 50  •  8 catches in a row raise the combo  •  40 in a row earns a life', GAME_WIDTH / 2, 338);
  const blink = 0.55 + 0.45 * Math.sin(time * 4);
  ctx.globalAlpha = blink;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px monospace';
  ctx.fillText('PRESS ENTER OR CLICK TO PLAY', GAME_WIDTH / 2, 420);
  ctx.globalAlpha = 1;
  if (hiScore > 0) {
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = '16px monospace';
    ctx.fillText(`BEST KEEPER: ${hiScore}`, GAME_WIDTH / 2, 470);
  }
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(8, 8, 26, 0.6)';
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px monospace';
  ctx.fillText('PAUSED', GAME_WIDTH / 2, 280);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '18px monospace';
  ctx.fillText('Press P to keep keeping the flame', GAME_WIDTH / 2, 330);
}

export function drawGameOver(ctx, state) {
  ctx.fillStyle = 'rgba(10, 4, 18, 0.72)';
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.danger;
  ctx.font = 'bold 56px monospace';
  ctx.fillText('THE FLAME DIES', GAME_WIDTH / 2, 150);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 20px monospace';
  ctx.fillText('FINAL SCORE', GAME_WIDTH / 2, 235);
  ctx.font = 'bold 52px monospace';
  ctx.fillText(String(state.score), GAME_WIDTH / 2, 265);
  ctx.font = '18px monospace';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText(`Wave reached: ${state.wave} / 12   •   Embers caught: ${state.caught}   •   Best combo streak: ${state.bestCombo} catches`, GAME_WIDTH / 2, 345);
  if (state.score >= state.hiScore && state.score > 0) {
    ctx.fillStyle = COLORS.ember;
    ctx.font = 'bold 22px monospace';
    ctx.fillText('★ NEW BEST KEEPER ★', GAME_WIDTH / 2, 390);
  } else {
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = '16px monospace';
    ctx.fillText(`Best keeper: ${state.hiScore}`, GAME_WIDTH / 2, 390);
  }
  const blink = 0.55 + 0.45 * Math.sin(performance.now() / 280);
  ctx.globalAlpha = blink;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px monospace';
  ctx.fillText('PRESS R TO LIGHT THE LANTERN AGAIN', GAME_WIDTH / 2, 450);
  ctx.globalAlpha = 1;
}

export function drawWaveBanner(ctx, text, alpha) {
  if (alpha <= 0) return;
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 40px monospace';
  ctx.fillText(text, GAME_WIDTH / 2, 260);
  ctx.globalAlpha = 1;
}

export function drawFlash(ctx, color, alpha) {
  if (alpha <= 0) return;
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  ctx.globalAlpha = 1;
}
