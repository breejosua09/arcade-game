// Keyboard + mouse input: one object the game polls every frame. Arrow keys
// and A/D steer, mouse steers too, Space dashes, P pauses, M mutes, R
// restarts instantly, Enter starts.
export class Input {
  constructor(canvas) {
    this.left = false;
    this.right = false;
    this.mouseX = null;
    this.mouseActive = false;
    this.pressed = new Set();
    this.canvas = canvas;

    window.addEventListener('keydown', (e) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) e.preventDefault();
      if (e.repeat) return;
      this.pressed.add(e.key.toLowerCase());
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') this.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') this.right = true;
    });
    window.addEventListener('keyup', (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') this.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') this.right = false;
    });
    canvas.addEventListener('mousemove', (e) => {
      const rect = canvas.getBoundingClientRect();
      const scale = canvas.width / rect.width;
      this.mouseX = (e.clientX - rect.left) * scale;
      this.mouseActive = true;
    });
    canvas.addEventListener('mousedown', () => {
      this.pressed.add('click');
    });
    window.addEventListener('blur', () => {
      this.left = false;
      this.right = false;
    });
  }

  // True once for the frame the key went down; the game clears it each tick.
  wasPressed(key) {
    return this.pressed.has(key.toLowerCase());
  }

  endFrame() {
    this.pressed.clear();
  }
}
