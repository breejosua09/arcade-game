// All sound is synthesised with WebAudio: no audio files, no network, just
// oscillators and filtered noise. Music is a tiny step sequencer that plays a
// slow minor-key lantern theme while the game runs.
const NOTE = {
  C3: 130.81, D3: 146.83, Eb3: 155.56, F3: 174.61, G3: 196.0, Ab3: 207.65,
  Bb3: 233.08, C4: 261.63, Eb4: 311.13, F4: 349.23, G4: 392.0, Ab4: 415.3,
  Bb4: 466.16, C5: 523.25, Eb5: 622.25, G5: 783.99,
};

// Lantern theme: one bar of bass, one bar of melody, looping.
const BASS_LINE = ['C3', 'Ab3', 'F3', 'G3', 'C3', 'Ab3', 'Bb3', 'G3'];
const MELODY = ['Eb4', null, 'G4', 'Bb4', 'C5', null, 'Bb4', 'G4',
  'Ab4', null, 'G4', 'Eb4', 'F4', null, 'G4', null];

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.musicOn = false;
    this.step = 0;
    this.nextStepTime = 0;
    this.stepTimer = null;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.5;
  }

  tone(freq, dur, type, vol, when = 0, slideTo = null) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  noise(dur, vol, filterFreq, when = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t0);
  }

  catchEmber(combo) {
    const base = 520 * Math.pow(1.059, Math.min(combo, 12));
    this.tone(base, 0.12, 'sine', 0.22);
    this.tone(base * 1.5, 0.16, 'sine', 0.14, 0.03);
  }

  catchComet() {
    this.tone(392, 0.1, 'triangle', 0.25);
    this.tone(587, 0.12, 'triangle', 0.22, 0.05);
    this.tone(784, 0.2, 'sine', 0.2, 0.1);
  }

  hitCinder() {
    this.noise(0.25, 0.4, 900);
    this.tone(140, 0.3, 'sawtooth', 0.25, 0, 55);
  }

  missEmber() {
    this.tone(220, 0.18, 'sine', 0.1, 0, 160);
  }

  powerUp() {
    [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.14, 'triangle', 0.18, i * 0.06));
  }

  waveClear() {
    [392, 523, 659, 784].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.2, i * 0.09));
  }

  waveStart() {
    this.tone(262, 0.15, 'triangle', 0.18);
    this.tone(392, 0.2, 'triangle', 0.18, 0.1);
  }

  dash() {
    this.noise(0.12, 0.15, 2400);
  }

  gameOver() {
    [392, 330, 262, 196].forEach((f, i) => this.tone(f, 0.4, 'triangle', 0.2, i * 0.22));
  }

  startMusic() {
    if (!this.ctx || this.musicOn) return;
    this.musicOn = true;
    this.step = 0;
    this.nextStepTime = this.ctx.currentTime + 0.1;
    const tick = () => {
      if (!this.musicOn || !this.ctx) return;
      while (this.nextStepTime < this.ctx.currentTime + 0.25) {
        const i = this.step % 16;
        const bass = BASS_LINE[Math.floor(this.step / 2) % 8];
        if (this.step % 2 === 0) this.tone(NOTE[bass], 0.42, 'sine', 0.1, this.nextStepTime - this.ctx.currentTime);
        const mel = MELODY[i];
        if (mel) this.tone(NOTE[mel], 0.3, 'triangle', 0.06, this.nextStepTime - this.ctx.currentTime);
        this.nextStepTime += 0.24;
        this.step++;
      }
      this.stepTimer = setTimeout(tick, 90);
    };
    tick();
  }

  stopMusic() {
    this.musicOn = false;
    if (this.stepTimer) clearTimeout(this.stepTimer);
  }
}
