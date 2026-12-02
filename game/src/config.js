// Emberkeeper tuning: every number the game balances on lives here, so a
// wave's difficulty can be read (and retuned) without touching the loop.
export const GAME_WIDTH = 960;
export const GAME_HEIGHT = 640;
export const PLAY_FLOOR = 596; // lantern rail height
export const LANTERN_RADIUS = 30;
export const LANTERN_SPEED = 520; // px per second, keyboard
export const DASH_SPEED = 980;
export const DASH_TIME = 0.16;
export const DASH_COOLDOWN = 1.1;
export const START_LIVES = 3;
export const MAX_LIVES = 5;
export const EMBER_BASE_SCORE = 10;
export const COMET_SCORE = 50;
export const COMBO_STEP = 8; // catches in a row before the multiplier grows
export const COMBO_MAX = 8; // x8 multiplier cap
export const WAVE_CLEAR_BONUS = 150;
export const CATCH_STREAK_FOR_LIFE = 40; // catches in a row earn a life back
export const TOTAL_WAVES = 12;

// One row per wave: how fast things fall, how often they spawn, how many of
// the falling things are deadly cinders, and which weather pattern runs.
export const WAVES = [
  { fall: 120, spawn: 0.95, cinder: 0.10, pattern: 'rain' },
  { fall: 135, spawn: 0.85, cinder: 0.14, pattern: 'rain' },
  { fall: 150, spawn: 0.78, cinder: 0.18, pattern: 'drift' },
  { fall: 165, spawn: 0.72, cinder: 0.22, pattern: 'storm' },
  { fall: 180, spawn: 0.66, cinder: 0.24, pattern: 'drift' },
  { fall: 198, spawn: 0.60, cinder: 0.27, pattern: 'comets' },
  { fall: 215, spawn: 0.55, cinder: 0.30, pattern: 'storm' },
  { fall: 232, spawn: 0.50, cinder: 0.32, pattern: 'comets' },
  { fall: 250, spawn: 0.46, cinder: 0.34, pattern: 'storm' },
  { fall: 268, spawn: 0.42, cinder: 0.36, pattern: 'comets' },
  { fall: 288, spawn: 0.38, cinder: 0.38, pattern: 'storm' },
  { fall: 310, spawn: 0.34, cinder: 0.40, pattern: 'emberstorm' },
];

// How many embers must be caught (or fall past) before the wave is cleared.
export const WAVE_QUOTA = [14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 34, 40];

export const POWERUP_TYPES = ['magnet', 'shield', 'double', 'slow', 'life'];
export const POWERUP_CHANCE = 0.055; // per spawn roll
export const POWERUP_DURATION = 9; // seconds of magnet / double / slow

export const COLORS = {
  skyTop: '#0b1030',
  skyMid: '#1a1140',
  skyBottom: '#3a1040',
  ember: '#ffc23d',
  emberCore: '#fff3c4',
  comet: '#ff7a3d',
  cinder: '#8a7bd8',
  cinderCore: '#2a2350',
  lantern: '#ffd76a',
  lanternGlow: 'rgba(255, 190, 60, 0.35)',
  hudText: '#ffe9a8',
  hudDim: '#9d8fd0',
  danger: '#ff5d73',
  safe: '#7dffb0',
};
