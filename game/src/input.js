// Keyboard and mouse state for Beach Volley Soccer.
// The game reads this module, never the DOM events directly, so the
// controls stay in one place and are easy to remap.

export function createInput(canvas) {
  const keys = new Set();
  const state = {
    keys,
    // Pointer position in canvas pixels.
    mouseX: 640,
    mouseY: 360,
    mouseDown: false,
    // True for exactly one frame after a click or a J press.
    shootPressed: false,
    jumpPressed: false,
    restartPressed: false,
    startPressed: false,
  };

  const KEYMAP = {
    KeyW: 'up', ArrowUp: 'up',
    KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
    ShiftLeft: 'sprint', ShiftRight: 'sprint',
  };

  function onKeyDown(event) {
    const action = KEYMAP[event.code];
    if (action) {
      keys.add(action);
      event.preventDefault();
      return;
    }
    if (event.code === 'Space') {
      if (!event.repeat) state.jumpPressed = true;
      event.preventDefault();
    } else if (event.code === 'KeyJ') {
      if (!event.repeat) state.shootPressed = true;
    } else if (event.code === 'KeyR') {
      if (!event.repeat) state.restartPressed = true;
    } else if (event.code === 'Enter') {
      if (!event.repeat) state.startPressed = true;
    }
  }

  function onKeyUp(event) {
    const action = KEYMAP[event.code];
    if (action) keys.delete(action);
  }

  function onMouseMove(event) {
    const rect = canvas.getBoundingClientRect();
    state.mouseX = ((event.clientX - rect.left) / rect.width) * canvas.width;
    state.mouseY = ((event.clientY - rect.top) / rect.height) * canvas.height;
  }

  function onMouseDown(event) {
    onMouseMove(event);
    state.mouseDown = true;
    state.shootPressed = true;
  }

  function onMouseUp() {
    state.mouseDown = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);

  // Call once per frame after the game has read the edge-triggered flags.
  state.consumeEdges = function consumeEdges() {
    state.shootPressed = false;
    state.jumpPressed = false;
    state.restartPressed = false;
    state.startPressed = false;
  };

  return state;
}

// Movement vector from the held keys, normalised to length 1.
export function moveVector(input) {
  let x = 0;
  let y = 0;
  if (input.keys.has('left')) x -= 1;
  if (input.keys.has('right')) x += 1;
  if (input.keys.has('up')) y -= 1;
  if (input.keys.has('down')) y += 1;
  if (x !== 0 && y !== 0) {
    const inv = 1 / Math.sqrt(2);
    x *= inv;
    y *= inv;
  }
  return { x, y };
}
