// Screenshot scenes: ?shot=start | play | storm | end (with &seed=N).
// Each scene drives the real game state with a seeded RNG and pre-simulates
// frames, so the screenshots are true renders of the game's own code.
import { GAME_WIDTH, GAME_HEIGHT } from './config.js';
import { makeRng } from './random.js';
import { makeEmber, makeCinder, makePowerUp, burst } from './entities.js';

function seedGame(game, seed) {
  game.rng = makeRng(seed);
  game.stars = game.stars; // keep the sky already built
}

function simulate(game, seconds, dt = 1 / 60) {
  const steps = Math.floor(seconds / dt);
  for (let i = 0; i < steps; i++) game.update(dt);
}

// Fill the sky with a mid-wave field: embers, cinders, a power-up and sparks.
function fillField(game, wave, count) {
  const def = game.director.def;
  for (let i = 0; i < count; i++) {
    const e = makeEmber(game.rng, GAME_WIDTH, def.fall);
    e.y = game.rng() * 420 + 20;
    game.embers.push(e);
  }
  for (let i = 0; i < 5; i++) {
    const c = makeCinder(game.rng, GAME_WIDTH, def.fall);
    c.y = game.rng() * 380 + 30;
    game.cinders.push(c);
  }
  const p = makePowerUp(game.rng, GAME_WIDTH, def.fall);
  p.type = 'magnet';
  p.y = 250;
  p.x = GAME_WIDTH * 0.84;
  game.powerups.push(p);
  burst(game.particles, GAME_WIDTH / 2, 300, '#ffc23d', 24, 200);
}

export function applyShot(game, params) {
  const shot = params.get('shot');
  if (!shot) return false;
  const seed = Number(params.get('seed') || 1);
  seedGame(game, seed);

  if (shot === 'start') {
    game.state = 'title';
    game.demoField = true;
    for (let i = 0; i < 12; i++) {
      const e = makeEmber(game.rng, GAME_WIDTH, 90);
      e.y = game.rng() * 500 + 20;
      game.embers.push(e);
    }
    game.render();
    return true;
  }

  if (shot === 'play') {
    game.state = 'playing';
    game.score = 12450;
    game.combo = 17;
    game.lives = 3;
    game.wave = 6;
    game.director.startWave(6);
    game.director.resolved = 15;
    game.timers.double = 6;
    game.bannerText = 'WAVE 6 — COMET RAIN';
    game.bannerAlpha = 0.9;
    fillField(game, 6, 16);
    game.director.timer = 5; // keep the staged field clean: no extra spawns
    simulate(game, 0.4);
    game.render();
    return true;
  }

  if (shot === 'storm') {
    game.state = 'playing';
    game.score = 31280;
    game.combo = 31;
    game.lives = 2;
    game.wave = 9;
    game.director.startWave(9);
    game.director.resolved = 22;
    game.director.wind = 68;
    game.director.windTarget = 68;
    game.timers.magnet = 5;
    game.timers.shield = 4;
    game.bannerText = 'WAVE 9 — EMBER TEMPEST';
    game.bannerAlpha = 0.9;
    fillField(game, 9, 20);
    game.director.timer = 5; // keep the staged field clean: no extra spawns
    simulate(game, 0.5);
    game.render();
    return true;
  }

  if (shot === 'end') {
    game.state = 'gameover';
    game.score = 42860;
    game.hiScore = 42860;
    game.wave = 9;
    game.caught = 214;
    game.bestCombo = 23;
    game.director.startWave(9);
    game.director.resolved = 27;
    game.lives = 0;
    game.combo = 0;
    game.causeOfDeath = 'a cinder struck the lantern';
    for (let i = 0; i < 8; i++) {
      const e = makeEmber(game.rng, GAME_WIDTH, 90);
      e.y = game.rng() * 200 + 20;
      game.embers.push(e);
    }
    game.render();
    return true;
  }

  return false;
}
