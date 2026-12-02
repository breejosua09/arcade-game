// Entities: everything that falls, floats or bursts. Factories make them,
// updaters move them; the game owns the lists and the collisions.
import { range, pick } from './random.js';
import { POWERUP_TYPES } from './config.js';

// A golden ember: the thing you catch. Comets are fast, fat and worth 5x.
export function makeEmber(rng, width, fallSpeed, kind = null) {
  const roll = kind || (rng() < 0.12 ? 'comet' : 'ember');
  const x = range(rng, 30, width - 30);
  return {
    kind: roll,
    x,
    y: -20,
    vx: range(rng, -30, 30),
    vy: fallSpeed * (roll === 'comet' ? 1.7 : range(rng, 0.85, 1.2)),
    r: roll === 'comet' ? 15 : range(rng, 9, 13),
    sway: range(rng, 0.6, 1.8),
    swayPhase: rng() * Math.PI * 2,
    spin: rng() * Math.PI * 2,
    spinSpeed: range(rng, 1, 3),
    caught: false,
    missed: false,
  };
}

// A dark cinder: touch it and the lantern loses a flame (unless shielded).
export function makeCinder(rng, width, fallSpeed) {
  return {
    kind: 'cinder',
    x: range(rng, 30, width - 30),
    y: -24,
    vx: range(rng, -45, 45),
    vy: fallSpeed * range(rng, 0.9, 1.35),
    r: range(rng, 13, 19),
    spikes: 7 + Math.floor(rng() * 3),
    spin: rng() * Math.PI * 2,
    spinSpeed: range(rng, -2, 2),
    hit: false,
  };
}

// A power-up orb: magnet, shield, double score, slow fall, or an extra life.
export function makePowerUp(rng, width, fallSpeed) {
  return {
    kind: 'powerup',
    type: pick(rng, POWERUP_TYPES),
    x: range(rng, 40, width - 40),
    y: -20,
    vx: 0,
    vy: fallSpeed * 0.7,
    r: 16,
    spin: 0,
    spinSpeed: 2.4,
    caught: false,
  };
}

// A spark burst: short-lived particles for catches, hits and wave clears.
export function burst(particles, x, y, color, count, speed = 160) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.3 + Math.random() * 0.7);
    particles.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - 40,
      life: 0.45 + Math.random() * 0.35,
      maxLife: 0.8,
      size: 2 + Math.random() * 3.5,
      color,
    });
  }
}

export function updateParticle(p, dt) {
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.vy += 260 * dt;
  p.life -= dt;
  return p.life > 0;
}

// A drifting background star for the night sky, drawn behind the action.
export function makeStar(rng, width, height) {
  return {
    x: rng() * width,
    y: rng() * height * 0.7,
    size: 0.6 + rng() * 1.8,
    twinkle: rng() * Math.PI * 2,
    speed: 0.4 + rng() * 1.2,
  };
}
