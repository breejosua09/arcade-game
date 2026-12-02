// Game: the state machine, the loop, collisions and scoring. Title → play
// (12 waves, wave-clear banners, escalating storms) → game over, with an
// instant restart. All timing is in seconds; the loop is frame-rate safe.
import {
  GAME_WIDTH, GAME_HEIGHT, PLAY_FLOOR, LANTERN_RADIUS, LANTERN_SPEED,
  DASH_SPEED, DASH_TIME, DASH_COOLDOWN, START_LIVES, MAX_LIVES,
  EMBER_BASE_SCORE, COMET_SCORE, COMBO_STEP, COMBO_MAX, WAVE_CLEAR_BONUS,
  CATCH_STREAK_FOR_LIFE, TOTAL_WAVES,
} from './config.js';
import { makeRng, clamp } from './random.js';
import { makeStar, makeEmber, burst, updateParticle } from './entities.js';
import { WaveDirector } from './waves.js';
import { SoundEngine } from './audio.js';
import {
  drawBackground, drawLantern, drawEmber, drawCinder, drawPowerUp,
  drawParticles, drawHud, drawTitle, drawPaused, drawGameOver,
  drawWaveBanner, drawFlash,
} from './render.js';

const HI_KEY = 'emberkeeper-hiscore';

export function loadHiScore() {
  try {
    return Number(localStorage.getItem(HI_KEY) || 0) || 0;
  } catch {
    return 0;
  }
}

export function saveHiScore(score) {
  try {
    localStorage.setItem(HI_KEY, String(score));
  } catch {
    // Private mode or no storage: the score still shows this session.
  }
}

export class Game {
  constructor(canvas, input) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.input = input;
    this.sound = new SoundEngine();
    this.rng = makeRng((Date.now() % 2147483647) || 1);
    this.stars = Array.from({ length: 90 }, () => makeStar(this.rng, GAME_WIDTH, GAME_HEIGHT));
    this.state = 'title'; // title | playing | paused | gameover
    this.time = 0;
    this.hiScore = loadHiScore();
    this.resetRun();
    this.bannerText = '';
    this.bannerAlpha = 0;
    this.flashColor = '#ffffff';
    this.flashAlpha = 0;
    this.demoField = false; // title screen keeps a gentle ember rain behind it
    this.lastStatus = '';
  }

  resetRun() {
    this.score = 0;
    this.lives = START_LIVES;
    this.wave = 1;
    this.caught = 0;
    this.combo = 0;
    this.bestCombo = 0;
    this.streak = 0; // catches since the last miss or cinder
    this.embers = [];
    this.cinders = [];
    this.powerups = [];
    this.particles = [];
    this.playerX = GAME_WIDTH / 2;
    this.playerVX = 0;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.timers = { magnet: 0, shield: 0, double: 0, slow: 0 };
    this.director = new WaveDirector(this.rng);
    this.director.startWave(1);
    this.waveClearTimer = 0;
    this.causeOfDeath = '';
  }

  get multiplier() {
    return Math.min(1 + Math.floor(this.combo / COMBO_STEP), COMBO_MAX);
  }

  startGame() {
    this.sound.ensure();
    this.resetRun();
    this.state = 'playing';
    this.bannerText = 'WAVE 1 — THE FIRST EMBERS';
    this.bannerAlpha = 1;
    this.sound.waveStart();
    this.sound.startMusic();
  }

  // The reason for every death, shown in the status line and the flash.
  loseLife(cause) {
    if (this.timers.shield > 0) {
      this.timers.shield = 0;
      burst(this.particles, this.playerX, PLAY_FLOOR, '#7ddcff', 26, 220);
      this.sound.hitCinder();
      this.causeOfDeath = 'shield shattered on a cinder';
      return;
    }
    this.lives--;
    this.combo = 0;
    this.streak = 0;
    this.causeOfDeath = cause;
    this.flashColor = '#ff5d73';
    this.flashAlpha = 0.4;
    this.sound.hitCinder();
    burst(this.particles, this.playerX, PLAY_FLOOR, '#ff5d73', 30, 240);
    if (this.lives <= 0) this.endGame();
  }

  endGame() {
    this.state = 'gameover';
    this.sound.gameOver();
    this.sound.stopMusic();
    if (this.score > this.hiScore) {
      this.hiScore = this.score;
      saveHiScore(this.score);
    }
  }

  gainScore(base, x, y) {
    const gained = base * this.multiplier * (this.timers.double > 0 ? 2 : 1);
    this.score += gained;
    return gained;
  }

  catchEmber(e) {
    this.caught++;
    this.combo++;
    this.streak++;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    const base = e.kind === 'comet' ? COMET_SCORE : EMBER_BASE_SCORE;
    this.gainScore(base, e.x, e.y);
    burst(this.particles, e.x, e.y, e.kind === 'comet' ? '#ff7a3d' : '#ffc23d', e.kind === 'comet' ? 22 : 12, 200);
    if (e.kind === 'comet') this.sound.catchComet();
    else this.sound.catchEmber(this.combo);
    if (this.streak >= CATCH_STREAK_FOR_LIFE && this.lives < MAX_LIVES) {
      this.lives++;
      this.streak = 0;
      this.bannerText = '+1 FLAME — 40 CATCHES IN A ROW';
      this.bannerAlpha = 1;
    }
    this.director.markResolved();
  }

  catchPowerUp(p) {
    this.sound.powerUp();
    burst(this.particles, p.x, p.y, '#ffffff', 18, 180);
    if (p.type === 'life') {
      this.lives = Math.min(MAX_LIVES, this.lives + 1);
      this.bannerText = '+1 LIFE';
    } else if (p.type === 'shield') {
      this.timers.shield = 9;
      this.bannerText = 'SHIELD — ONE CINDER FORGIVEN';
    } else {
      this.timers[p.type] = 9;
      this.bannerText = `${p.type.toUpperCase()} FOR 9 SECONDS`;
    }
    this.bannerAlpha = 1;
  }

  update(dt) {
    this.time += dt;
    this.bannerAlpha = Math.max(0, this.bannerAlpha - dt * 0.55);
    this.flashAlpha = Math.max(0, this.flashAlpha - dt * 1.8);
    for (const p of this.particles) updateParticle(p, dt);
    this.particles = this.particles.filter((p) => p.life > 0);

    if (this.state === 'title') {
      // Attract mode: embers drift behind the title.
      if (this.embers.length < 14 && Math.random() < dt * 3) {
        this.embers.push(makeEmber(this.rng, GAME_WIDTH, 90));
      }
      this.updateFalling(dt, false);
      return;
    }
    if (this.state !== 'playing') return;

    for (const k of Object.keys(this.timers)) {
      if (this.timers[k] > 0) this.timers[k] -= dt;
    }

    // Steering: keyboard, then mouse (mouse wins while it moves).
    let dir = 0;
    if (this.input.left) dir -= 1;
    if (this.input.right) dir += 1;
    const dashing = this.dashTimer > 0;
    let speed = LANTERN_SPEED;
    if (dashing) speed = DASH_SPEED;
    if (dir !== 0) {
      this.playerVX = dir * speed;
      this.playerX = clamp(this.playerX + this.playerVX * dt, LANTERN_RADIUS, GAME_WIDTH - LANTERN_RADIUS);
      this.input.mouseActive = false;
    } else if (this.input.mouseActive && this.input.mouseX !== null) {
      const target = clamp(this.input.mouseX, LANTERN_RADIUS, GAME_WIDTH - LANTERN_RADIUS);
      const diff = target - this.playerX;
      this.playerX += clamp(diff, -speed * dt, speed * dt);
    }
    if (this.dashTimer > 0) this.dashTimer -= dt;
    if (this.dashCooldown > 0) this.dashCooldown -= dt;
    if (this.input.wasPressed(' ') && this.dashCooldown <= 0) {
      this.dashTimer = DASH_TIME;
      this.dashCooldown = DASH_COOLDOWN;
      this.sound.dash();
    }

    // Wave clear: banner, bonus, next wave — or the finale.
    if (this.waveClearTimer > 0) {
      this.waveClearTimer -= dt;
      if (this.waveClearTimer <= 0) {
        if (this.wave >= TOTAL_WAVES) {
          this.score += WAVE_CLEAR_BONUS * 2;
          this.endGame();
          this.bannerText = '';
          return;
        }
        this.wave++;
        this.director.startWave(this.wave);
        this.bannerText = this.waveName(this.wave);
        this.bannerAlpha = 1;
        this.sound.waveStart();
      }
    } else {
      const spawned = [];
      this.director.update(dt, spawned);
      for (const e of spawned) {
        if (e.kind === 'cinder') this.cinders.push(e);
        else if (e.kind === 'powerup') this.powerups.push(e);
        else this.embers.push(e);
      }
      if (this.director.cleared) {
        this.score += WAVE_CLEAR_BONUS;
        burst(this.particles, this.playerX, PLAY_FLOOR - 40, '#ffd76a', 40, 260);
        this.sound.waveClear();
        this.bannerText = this.wave >= TOTAL_WAVES ? 'THE EMBERSTORM IS SPENT' : `WAVE ${this.wave} CLEAR  +${WAVE_CLEAR_BONUS}`;
        this.bannerAlpha = 1;
        this.waveClearTimer = 2.2;
        this.embers = [];
        this.cinders = [];
        this.powerups = [];
      }
    }

    this.updateFalling(dt, true);
    this.updateStatusLine();
  }

  waveName(wave) {
    const names = {
      1: 'WAVE 1 — THE FIRST EMBERS', 2: 'WAVE 2 — WARMING UP',
      3: 'WAVE 3 — THE DRIFTING WIND', 4: 'WAVE 4 — CINDER STORM',
      5: 'WAVE 5 — FASTER FALL', 6: 'WAVE 6 — COMET RAIN',
      7: 'WAVE 7 — THE HOWLING STORM', 8: 'WAVE 8 — COMET SWARM',
      9: 'WAVE 9 — EMBER TEMPEST', 10: 'WAVE 10 — THE LONG NIGHT',
      11: 'WAVE 11 — STORM OF STORMS', 12: 'WAVE 12 — THE EMBERSTORM',
    };
    return names[wave] || `WAVE ${wave}`;
  }

  updateFalling(dt, live) {
    const wind = this.director.wind;
    const slow = this.timers.slow > 0 ? 0.55 : 1;
    const magnetR = this.timers.magnet > 0 ? LANTERN_RADIUS + 90 : 0;
    const catchY = PLAY_FLOOR - 6;
    const lanternTop = PLAY_FLOOR - LANTERN_RADIUS;

    for (const e of this.embers) {
      e.spin += e.spinSpeed * dt;
      e.x += (e.vx + wind + Math.sin(this.time * e.sway + e.swayPhase) * 24) * dt;
      e.y += e.vy * slow * dt;
      if (magnetR && Math.abs(e.x - this.playerX) < magnetR && e.y > PLAY_FLOOR - 260 && e.y < PLAY_FLOOR) {
        e.x += clamp(this.playerX - e.x, -320 * dt, 320 * dt);
      }
      if (!e.caught && !e.missed && e.y >= catchY - 4 && e.y <= catchY + 26 && Math.abs(e.x - this.playerX) < LANTERN_RADIUS + e.r) {
        e.caught = true;
        if (live) this.catchEmber(e);
      } else if (e.y > GAME_HEIGHT + 20 && !e.caught) {
        e.missed = true;
        if (live) {
          this.combo = 0;
          this.streak = 0;
          this.director.markResolved();
          this.sound.missEmber();
        }
      }
    }
    this.embers = this.embers.filter((e) => !e.caught && !e.missed && e.y < GAME_HEIGHT + 30);

    for (const c of this.cinders) {
      c.spin += c.spinSpeed * dt;
      c.x += (c.vx + wind) * dt;
      c.y += c.vy * slow * dt;
      if (!c.hit && c.y >= lanternTop && c.y <= catchY + 26 && Math.abs(c.x - this.playerX) < LANTERN_RADIUS + c.r - 6) {
        c.hit = true;
        if (live) this.loseLife('a cinder struck the lantern');
      }
    }
    this.cinders = this.cinders.filter((c) => !c.hit && c.y < GAME_HEIGHT + 30);

    for (const p of this.powerups) {
      p.spin += p.spinSpeed * dt;
      p.y += p.vy * slow * dt;
      if (!p.caught && p.y >= catchY - 4 && p.y <= catchY + 26 && Math.abs(p.x - this.playerX) < LANTERN_RADIUS + p.r) {
        p.caught = true;
        if (live) this.catchPowerUp(p);
      }
    }
    this.powerups = this.powerups.filter((p) => !p.caught && p.y < GAME_HEIGHT + 30);
  }

  handleKeys() {
    const input = this.input;
    if (input.wasPressed('m')) this.sound.setMuted(!this.sound.muted);
    if (this.state === 'title') {
      if (input.wasPressed('enter') || input.wasPressed(' ') || input.wasPressed('click')) this.startGame();
      return;
    }
    if (this.state === 'gameover') {
      if (input.wasPressed('r') || input.wasPressed('enter') || input.wasPressed('click')) this.startGame();
      return;
    }
    if (this.state === 'playing' && input.wasPressed('p')) {
      this.state = 'paused';
      this.sound.stopMusic();
      return;
    }
    if (this.state === 'paused') {
      if (input.wasPressed('p') || input.wasPressed('enter')) {
        this.state = 'playing';
        this.sound.startMusic();
      }
      if (input.wasPressed('r')) this.startGame();
    }
  }

  render() {
    const ctx = this.ctx;
    drawBackground(ctx, this.stars, this.time, this.director.wind);
    for (const e of this.embers) drawEmber(ctx, e, this.time);
    for (const c of this.cinders) drawCinder(ctx, c);
    for (const p of this.powerups) drawPowerUp(ctx, p);
    drawParticles(ctx, this.particles);
    drawLantern(ctx, this.playerX, this.time, this.dashTimer > 0, this.timers.shield > 0, this.timers.magnet > 0);

    if (this.state !== 'title') {
      drawHud(ctx, {
        score: this.score,
        hiScore: this.hiScore,
        wave: this.wave,
        lives: this.lives,
        combo: this.combo,
        resolved: this.director.resolved,
        quota: this.director.quota,
        timers: this.timers,
        dashReady: this.dashCooldown <= 0,
        windLabel: this.director.windLabel,
      });
    }
    drawWaveBanner(ctx, this.bannerText, this.bannerAlpha);
    drawFlash(ctx, this.flashColor, this.flashAlpha);

    if (this.state === 'title') drawTitle(ctx, this.time, this.hiScore);
    if (this.state === 'paused') drawPaused(ctx);
    if (this.state === 'gameover') {
      drawGameOver(ctx, {
        score: this.score,
        hiScore: this.hiScore,
        wave: this.wave,
        caught: this.caught,
        bestCombo: this.bestCombo,
      });
    }
  }

  // Screen-reader status line: score, lives, wave, and why the last life went.
  updateStatusLine() {
    const el = document.getElementById('status');
    if (!el) return;
    const text = `Score ${this.score}, wave ${this.wave} of 12, ${this.lives} lives, combo ${this.combo}. ${this.causeOfDeath ? 'Last hit: ' + this.causeOfDeath + '.' : ''}`;
    if (text !== this.lastStatus) {
      this.lastStatus = text;
      el.textContent = text;
    }
  }

  frame(dt) {
    this.handleKeys();
    this.update(dt);
    this.render();
    this.input.endFrame();
  }
}
