// Sprite and tile pictures as arrays of row strings ("." is see-through). Every function returns a new picture.
import { PALETTE_CHARS } from '../machine/palette.js';

export const SPRITE_SIZE = 16;
export const TILE_SIZE = 8;

export function blank(size = SPRITE_SIZE) {
  return Array.from({ length: size }, () => '.'.repeat(size));
}

// Makes any picture exactly size x size, padding with see-through.
export function tidy(rows, size = SPRITE_SIZE) {
  return Array.from({ length: size }, (_, y) => {
    const r = String((rows || [])[y] || '').toLowerCase().slice(0, size);
    return [...r.padEnd(size, '.')].map((c) => (PALETTE_CHARS.includes(c) ? c : '.')).join('');
  });
}

// color is a palette index 0-23, or -1 / null for see-through.
export function colorChar(color) {
  return color == null || color < 0 ? '.' : PALETTE_CHARS[color];
}

export function getPixel(rows, x, y) {
  const c = (rows[y] || '')[x];
  return !c || c === '.' ? -1 : PALETTE_CHARS.indexOf(c);
}

export function setPixel(rows, x, y, color) {
  if (y < 0 || y >= rows.length || x < 0 || x >= rows[y].length) return rows;
  const r = rows[y];
  const out = rows.slice();
  out[y] = r.slice(0, x) + colorChar(color) + r.slice(x + 1);
  return out;
}

// Flood fill from x, y with color.
export function fill(rows, x, y, color) {
  const size = rows.length;
  const grid = rows.map((r) => [...r]);
  const from = grid[y] && grid[y][x];
  const to = colorChar(color);
  if (from === undefined || from === to) return rows;
  const stack = [[x, y]];
  while (stack.length) {
    const [px, py] = stack.pop();
    if (px < 0 || py < 0 || px >= size || py >= size || grid[py][px] !== from) continue;
    grid[py][px] = to;
    stack.push([px + 1, py], [px - 1, py], [px, py + 1], [px, py - 1]);
  }
  return grid.map((r) => r.join(''));
}

export const flipH = (rows) => rows.map((r) => [...r].reverse().join(''));
export const flipV = (rows) => rows.slice().reverse();

// Turns a picture a quarter turn clockwise.
export function turn(rows) {
  const n = rows.length;
  return Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) => rows[n - 1 - x][y]).join(''));
}

// Moves every pixel by dx, dy, wrapping round the edges.
export function shift(rows, dx, dy) {
  const n = rows.length;
  return Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) => rows[(y - dy + n * 2) % n][(x - dx + n * 2) % n]).join(''));
}

export const isBlank = (rows) => rows.every((r) => /^\.*$/.test(r));
