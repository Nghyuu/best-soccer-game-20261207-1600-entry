// Alley Cup — input: keyboard state plus mouse clicks, nothing else.
export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  let click = null;

  const keyName = (e) => (e.key.length === 1 ? e.key.toLowerCase() : e.key);

  window.addEventListener('keydown', (e) => {
    const k = keyName(e);
    if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.key)) {
      e.preventDefault();
    }
    if (!e.repeat) pressed.add(k);
    keys.add(k);
  });
  window.addEventListener('keyup', (e) => keys.delete(keyName(e)));
  window.addEventListener('blur', () => {
    keys.clear();
    pressed.clear();
  });

  canvas.addEventListener('mousedown', (e) => {
    const r = canvas.getBoundingClientRect();
    click = {
      x: ((e.clientX - r.left) / r.width) * 1280,
      y: ((e.clientY - r.top) / r.height) * 720,
    };
  });

  return {
    down(...names) {
      return names.some((n) => keys.has(n));
    },
    // True once for the frame the key went down; callers consume it.
    wasPressed(name) {
      return pressed.has(name);
    },
    moveVector() {
      let x = 0;
      let y = 0;
      if (keys.has('a') || keys.has('ArrowLeft')) x -= 1;
      if (keys.has('d') || keys.has('ArrowRight')) x += 1;
      if (keys.has('w') || keys.has('ArrowUp')) y -= 1;
      if (keys.has('s') || keys.has('ArrowDown')) y += 1;
      if (x !== 0 && y !== 0) {
        const m = Math.hypot(x, y);
        x /= m;
        y /= m;
      }
      return { x, y };
    },
    takeClick() {
      const c = click;
      click = null;
      return c;
    },
    endFrame() {
      pressed.clear();
    },
  };
}
