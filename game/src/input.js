// input.js — keyboard and mouse state for Kampung Cup Final.
// One job: track what the player is pressing. The game loop reads this, never the DOM directly.
export function createInput(canvas) {
  const keys = new Set();
  const state = {
    up: false, down: false, left: false, right: false,
    sprint: false, shootHeld: false, shootReleased: false,
    passPressed: false, pausePressed: false, restartPressed: false,
    enterPressed: false, mouse: { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 },
  };

  const KEYMAP = {
    KeyW: 'up', ArrowUp: 'up',
    KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
    ShiftLeft: 'sprint', ShiftRight: 'sprint',
  };

  function refresh() {
    state.up = keys.has('KeyW') || keys.has('ArrowUp');
    state.down = keys.has('KeyS') || keys.has('ArrowDown');
    state.left = keys.has('KeyA') || keys.has('ArrowLeft');
    state.right = keys.has('KeyD') || keys.has('ArrowRight');
    state.sprint = keys.has('ShiftLeft') || keys.has('ShiftRight');
    state.shootHeld = keys.has('Space');
  }

  window.addEventListener('keydown', (e) => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    keys.add(e.code);
    if (e.code === 'KeyX') state.passPressed = true;
    if (e.code === 'KeyP') state.pausePressed = true;
    if (e.code === 'KeyR') state.restartPressed = true;
    if (e.code === 'Enter') state.enterPressed = true;
    if (e.code === 'Space') state.shootReleased = false;
    refresh();
  });

  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
    if (e.code === 'Space') state.shootReleased = true;
    refresh();
  });

  window.addEventListener('blur', () => { keys.clear(); refresh(); });

  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    state.mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
    state.mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
  });

  canvas.addEventListener('mousedown', (e) => {
    const r = canvas.getBoundingClientRect();
    state.mouse.clickX = (e.clientX - r.left) * (canvas.width / r.width);
    state.mouse.clickY = (e.clientY - r.top) * (canvas.height / r.height);
    state.mouse.clicked = true;
  });

  // Edge-triggered flags are consumed once per frame by the game loop.
  state.consume = () => {
    const out = {
      pass: state.passPressed,
      pause: state.pausePressed,
      restart: state.restartPressed,
      enter: state.enterPressed,
      shootReleased: state.shootReleased,
      mouseClick: state.mouse.clicked,
      clickX: state.mouse.clickX,
      clickY: state.mouse.clickY,
    };
    state.passPressed = false;
    state.pausePressed = false;
    state.restartPressed = false;
    state.enterPressed = false;
    state.shootReleased = false;
    state.mouse.clicked = false;
    return out;
  };

  return state;
}
