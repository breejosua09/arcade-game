// Waves: the 12-wave escalation. Each wave has a quota of embers to resolve
// (caught or missed); the spawner rolls embers, cinders and power-ups on the
// wave's clock, and storm patterns bend the falling things sideways.
import { WAVES, WAVE_QUOTA, POWERUP_CHANCE, GAME_WIDTH } from './config.js';
import { makeEmber, makeCinder, makePowerUp } from './entities.js';
import { range } from './random.js';

export class WaveDirector {
  constructor(rng) {
    this.rng = rng;
    this.wave = 1;
    this.timer = 0;
    this.resolved = 0;
    this.wind = 0;
    this.windTarget = 0;
    this.windTimer = 0;
    this.gustFlash = 0;
  }

  get def() {
    return WAVES[this.wave - 1];
  }

  get quota() {
    return WAVE_QUOTA[this.wave - 1];
  }

  get isStormWave() {
    return this.def.pattern === 'storm' || this.def.pattern === 'emberstorm';
  }

  get windLabel() {
    if (this.wind > 25) return 'WIND →';
    if (this.wind < -25) return '← WIND';
    return null;
  }

  startWave(wave) {
    this.wave = wave;
    this.timer = 0;
    this.resolved = 0;
    this.wind = 0;
    this.windTarget = 0;
    this.gustFlash = 0;
  }

  // One spawn tick: returns the entity to add, or null. Storm waves roll
  // gusts that push everything sideways for a few seconds.
  update(dt, out) {
    const def = this.def;
    this.timer -= dt;

    if (this.isStormWave) {
      this.windTimer -= dt;
      if (this.windTimer <= 0) {
        this.windTarget = range(this.rng, -90, 90);
        this.windTimer = range(this.rng, 2.5, 4.5);
        this.gustFlash = 1;
      }
      this.wind += (this.windTarget - this.wind) * dt * 0.8;
    } else {
      this.wind += (0 - this.wind) * dt;
    }
    this.gustFlash = Math.max(0, this.gustFlash - dt * 1.5);

    if (this.timer > 0) return;
    this.timer = def.spawn * range(this.rng, 0.7, 1.3);

    const roll = this.rng();
    if (roll < POWERUP_CHANCE) {
      out.push(makePowerUp(this.rng, GAME_WIDTH, def.fall));
      return;
    }
    if (roll < POWERUP_CHANCE + def.cinder) {
      out.push(makeCinder(this.rng, GAME_WIDTH, def.fall));
      return;
    }
    const kind = def.pattern === 'comets' && this.rng() < 0.3 ? 'comet' : null;
    out.push(makeEmber(this.rng, GAME_WIDTH, def.fall, kind));
    // Emberstorm finale: embers fall in pairs.
    if (def.pattern === 'emberstorm' && this.rng() < 0.5) {
      out.push(makeEmber(this.rng, GAME_WIDTH, def.fall, null));
    }
  }

  markResolved() {
    this.resolved++;
  }

  get cleared() {
    return this.resolved >= this.quota;
  }
}
