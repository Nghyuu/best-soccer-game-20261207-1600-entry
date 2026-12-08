// input.js — one job: turn mouse and keyboard into game intents.
// The game never reads raw DOM events itself; it reads this object.
// Both devices work for everything: mouse aims and shoots, arrow keys aim
// and Space shoots, Enter starts, R restarts.

const Input = {
  // Mouse position in game coordinates (1280x720 space).
  mouseX: 640,
  mouseY: 360,
  mouseInside: false,
  // Set true once per click; the game loop consumes it.
  clicked: false,
  // Keys currently held, by e.key.
  keys: {},
  // Set true once per Space keydown; consumed by the game loop.
  spacePressed: false,
  // Set true once per Enter keydown; consumed by the game loop.
  enterPressed: false,
  // Set true once per R keydown; consumed by the game loop.
  restartPressed: false,

  attach: function (canvas) {
    const self = this;
    canvas.addEventListener('mousemove', function (e) {
      const rect = canvas.getBoundingClientRect();
      self.mouseX = ((e.clientX - rect.left) / rect.width) * GAME_W;
      self.mouseY = ((e.clientY - rect.top) / rect.height) * GAME_H;
      self.mouseInside = true;
    });
    canvas.addEventListener('mousedown', function () {
      self.clicked = true;
      ensureAudio();
    });
    canvas.addEventListener('mouseleave', function () {
      self.mouseInside = false;
    });
    window.addEventListener('keydown', function (e) {
      if (e.key === ' ' || e.key.indexOf('Arrow') === 0) {
        e.preventDefault();
      }
      if (e.repeat) return;
      self.keys[e.key] = true;
      if (e.key === ' ') self.spacePressed = true;
      if (e.key === 'Enter') self.enterPressed = true;
      if (e.key === 'r' || e.key === 'R') self.restartPressed = true;
      ensureAudio();
    });
    window.addEventListener('keyup', function (e) {
      self.keys[e.key] = false;
    });
  },

  // Arrow-key aim nudge for this frame, in pixels.
  arrowDelta: function (step) {
    let dx = 0;
    let dy = 0;
    if (this.keys['ArrowLeft']) dx -= step;
    if (this.keys['ArrowRight']) dx += step;
    if (this.keys['ArrowUp']) dy -= step;
    if (this.keys['ArrowDown']) dy += step;
    return { dx: dx, dy: dy };
  },

  // Consume the one-shot flags after the game loop reads them.
  consumeClick: function () {
    const was = this.clicked;
    this.clicked = false;
    return was;
  },
  consumeSpace: function () {
    const was = this.spacePressed;
    this.spacePressed = false;
    return was;
  },
  consumeEnter: function () {
    const was = this.enterPressed;
    this.enterPressed = false;
    return was;
  },
  consumeRestart: function () {
    const was = this.restartPressed;
    this.restartPressed = false;
    return was;
  }
};
