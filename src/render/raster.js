// Draws a machine's current state into a 192 x 128 buffer of palette indices.
// No browser needed, so tests can check pixels.
import { SCREEN_W, SCREEN_H, TRANSPARENT } from '../machine/palette.js';
import { glyph, GLYPH_W, GLYPH_H, ADVANCE, textWidth } from '../machine/font.js';

export function createBuffer() {
  return new Uint8Array(SCREEN_W * SCREEN_H);
}

function px(buf, x, y, c) {
  if (x < 0 || y < 0 || x >= SCREEN_W || y >= SCREEN_H || c === TRANSPARENT) return;
  buf[y * SCREEN_W + x] = c;
}

function rect(buf, x, y, w, h, c) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) px(buf, x + i, y + j, c);
}

function image(buf, img, size, x, y) {
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) px(buf, x + i, y + j, img[j * size + i]);
}

export function text(buf, str, x, y, color, scale = 1) {
  let cx = x;
  for (const ch of String(str)) {
    const g = glyph(ch);
    for (let r = 0; r < GLYPH_H; r++) {
      for (let c = 0; c < GLYPH_W; c++) {
        if (g[r * GLYPH_W + c] === '1') rect(buf, cx + c * scale, y + r * scale, scale, scale, color);
      }
    }
    cx += ADVANCE * scale;
  }
}

function centered(buf, str, y, color, scale) {
  text(buf, str, Math.floor((SCREEN_W - textWidth(str, scale)) / 2), y, color, scale);
}

function wrap(str, maxChars) {
  const words = String(str).split(/\s+/);
  const lines = [];
  let cur = '';
  for (const w of words) {
    if ((cur + ' ' + w).trim().length > maxChars && cur) { lines.push(cur); cur = w; }
    else cur = (cur + ' ' + w).trim();
  }
  if (cur) lines.push(cur);
  return lines;
}

// A placeholder for things with no sprite: a rounded block with two eyes.
function placeholder(buf, t) {
  const x = Math.round(t.x), y = Math.round(t.y), w = Math.max(2, Math.round(t.w)), h = Math.max(2, Math.round(t.h));
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const corner = (i === 0 || i === w - 1) && (j === 0 || j === h - 1);
      if (!corner) px(buf, x + i, y + j, t.color);
    }
  }
  if (w >= 8 && h >= 8) {
    const ey = y + Math.floor(h / 3);
    const ex1 = x + Math.floor(w / 3) - 1, ex2 = x + w - Math.floor(w / 3);
    rect(buf, ex1, ey, 2, 2, 0);
    rect(buf, ex2, ey, 2, 2, 0);
  }
}

export function render(m, buf = createBuffer()) {
  const bg = m.vars.get('background');
  buf.fill(typeof bg === 'number' ? bg : 1);

  if (m.map) {
    for (let ty = 0; ty < 16; ty++) {
      const row = m.map[ty] || '';
      for (let tx = 0; tx < 24; tx++) {
        const tile = m.tiles[row[tx]];
        if (tile) image(buf, tile, 8, tx * 8, ty * 8);
      }
    }
  }

  for (const t of m.things) {
    if (!t.alive || !t.visible) continue;
    const spr = m.sprites[t.look];
    if (spr) image(buf, spr, 16, Math.round(t.x), Math.round(t.y));
    else placeholder(buf, t);
  }

  for (const w of m.writes) text(buf, w.text, w.x, w.y, w.color);

  const hasScore = m.vars.has('score'), hasLives = m.vars.has('lives');
  if (hasScore || hasLives) {
    rect(buf, 0, 0, SCREEN_W, 8, 0);
    if (hasScore) text(buf, `SCORE ${m.vars.get('score')}`, 2, 2, 15);
    if (hasLives) {
      const s = `LIVES ${m.vars.get('lives')}`;
      text(buf, s, SCREEN_W - 2 - textWidth(s), 2, 17);
    }
  }

  if (m.message) {
    const lines = wrap(m.message.text, 22);
    const top = Math.floor((SCREEN_H - lines.length * 12) / 2);
    rect(buf, 0, top - 4, SCREEN_W, lines.length * 12 + 6, 0);
    lines.forEach((l, i) => centered(buf, l, top + i * 12, 6, 2));
  }

  if (m.state === 'over' || m.state === 'won') {
    rect(buf, 16, 34, SCREEN_W - 32, 60, 0);
    rect(buf, 16, 34, SCREEN_W - 32, 1, m.state === 'won' ? 12 : 17);
    rect(buf, 16, 93, SCREEN_W - 32, 1, m.state === 'won' ? 12 : 17);
    centered(buf, m.state === 'won' ? 'YOU WIN!' : 'GAME OVER', 42, m.state === 'won' ? 12 : 17, 3);
    if (m.vars.has('score')) centered(buf, `SCORE ${m.vars.get('score')}   BEST ${m.best}`, 66, 15, 1);
    if (m.newBest) centered(buf, 'NEW HIGH SCORE!', 74, 22, 1);
    centered(buf, 'PRESS START', 84, 6, 1);
  }

  if (m.state === 'error') {
    rect(buf, 0, 0, SCREEN_W, SCREEN_H, 1);
    centered(buf, 'OOPS!', 10, 16, 3);
    const lines = wrap(m.error ? m.error.message : 'Something went wrong.', 46);
    lines.slice(0, 12).forEach((l, i) => text(buf, l, 4, 36 + i * 7, 6));
  }
  return buf;
}
