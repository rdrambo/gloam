// Tiny DOM helpers shared by the editors. Browser only.
import { PALETTE, TRANSPARENT, decodeImage } from '../machine/palette.js';

export const $ = (s, root = document) => root.querySelector(s);
export const $$ = (s, root = document) => [...root.querySelectorAll(s)];

// h('button.big', { onclick }, 'Run') -> element
export function h(tag, attrs = {}, ...kids) {
  const [name, ...classes] = tag.split('.');
  const el = document.createElement(name || 'div');
  if (classes.length) el.className = classes.join(' ');
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'style') el.style.cssText = v;
    else if (k in el && typeof v !== 'string') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid instanceof Node ? kid : document.createTextNode(kid));
  return el;
}

// Draws picture rows ("." see-through) onto a 2D context.
export function drawRows(ctx, rows, x, y, scale, size) {
  const img = decodeImage(rows, size);
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      const c = img[j * size + i];
      if (c === TRANSPARENT) continue;
      ctx.fillStyle = PALETTE[c];
      ctx.fillRect(x + i * scale, y + j * scale, scale, scale);
    }
  }
}

// A little canvas showing a sprite or tile, for lists.
export function thumb(rows, size, scale = 2) {
  const c = h('canvas.thumb', { width: size * scale, height: size * scale });
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1b1a33';
  ctx.fillRect(0, 0, c.width, c.height);
  drawRows(ctx, rows, 0, 0, scale, size);
  return c;
}

// Pointer drag helper: calls fn(x, y, first) in canvas pixel space for each point of a stroke.
export function onStroke(canvas, fn, done) {
  let down = false;
  const at = (e) => {
    const r = canvas.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * canvas.width, ((e.clientY - r.top) / r.height) * canvas.height];
  };
  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    down = true;
    canvas.setPointerCapture(e.pointerId);
    fn(...at(e), true, e);
  });
  canvas.addEventListener('pointermove', (e) => { if (down) fn(...at(e), false, e); });
  const up = () => { if (down) { down = false; done && done(); } };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
}
