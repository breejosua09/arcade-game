// Bootstrap: size the canvas, wire input, start the loop. A ?shot= query
// renders one deterministic screenshot scene instead of the live game.
import { GAME_WIDTH, GAME_HEIGHT } from './config.js';
import { Input } from './input.js';
import { Game } from './game.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = GAME_WIDTH;
canvas.height = GAME_HEIGHT;

const input = new Input(canvas);
const game = new Game(canvas, input);
window.__emberkeeper = game; // play-test hook: state, score, wave, lives

const params = new URLSearchParams(window.location.search);
if (!applyShot(game, params)) {
  let last = performance.now();
  const loop = (now) => {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    game.frame(dt);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
