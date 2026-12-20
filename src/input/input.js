// Reads the d-pad, A, B and START from keyboard, gamepad and on-screen touch buttons. Browser only.
const KEYS = {
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  KeyZ: 'a', KeyJ: 'a', Space: 'a', KeyX: 'b', KeyK: 'b', Enter: 'start',
};

export function createInput({ touchRoot, onFirstInput } = {}) {
  const keys = new Set();
  const touch = new Set();
  let first = false;
  const poke = () => { if (!first) { first = true; onFirstInput && onFirstInput(); } };

  addEventListener('keydown', (e) => {
    const b = KEYS[e.code];
    if (!b) return;
    if (e.target && ['TEXTAREA', 'INPUT', 'SELECT'].includes(e.target.tagName)) return;
    e.preventDefault();
    keys.add(b);
    poke();
  });
  addEventListener('keyup', (e) => { const b = KEYS[e.code]; if (b) keys.delete(b); });
  addEventListener('blur', () => { keys.clear(); touch.clear(); });

  if (touchRoot) {
    for (const el of touchRoot.querySelectorAll('[data-btn]')) {
      const b = el.dataset.btn;
      const down = (e) => { e.preventDefault(); touch.add(b); el.classList.add('down'); poke(); };
      const up = (e) => { e.preventDefault(); touch.delete(b); el.classList.remove('down'); };
      el.addEventListener('pointerdown', down);
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
      el.addEventListener('pointerleave', up);
    }
  }

  return {
    read() {
      const held = { up: false, down: false, left: false, right: false, a: false, b: false, start: false };
      for (const b of keys) held[b] = true;
      for (const b of touch) held[b] = true;
      const pads = (navigator.getGamepads && navigator.getGamepads()) || [];
      for (const p of pads) {
        if (!p) continue;
        const btn = (i) => p.buttons[i] && p.buttons[i].pressed;
        if (btn(12) || p.axes[1] < -0.5) held.up = true;
        if (btn(13) || p.axes[1] > 0.5) held.down = true;
        if (btn(14) || p.axes[0] < -0.5) held.left = true;
        if (btn(15) || p.axes[0] > 0.5) held.right = true;
        if (btn(0)) held.a = true;
        if (btn(1)) held.b = true;
        if (btn(9)) held.start = true;
        if (Object.values(held).some(Boolean)) poke();
      }
      return held;
    },
  };
}
