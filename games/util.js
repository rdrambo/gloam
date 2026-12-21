// Helpers for writing the launch games' maps. The games themselves are plain carts.

// A 24 x 16 map from 12 x 8 big squares: each character becomes a 2 x 2 block of that tile.
export function bigMap(rows) {
  const out = [];
  for (const r of rows) {
    const line = [...r.padEnd(12, '.')].slice(0, 12).map((c) => c + c).join('');
    out.push(line, line);
  }
  return out;
}

// A 24 x 16 map filled with one tile, with another all round the edge.
export function fenced(inside, edge) {
  return Array.from({ length: 16 }, (_, y) => (y === 0 || y === 15 ? edge.repeat(24) : edge + inside.repeat(22) + edge));
}

// Sprinkles a few of one tile over a map, at the same spots every time.
export function sprinkle(map, ch, every, onto) {
  return map.map((r, y) => [...r].map((c, x) => (c === onto && ((x * 7 + y * 13) % every === 0) ? ch : c)).join(''));
}

// Pads 8-wide art into a 16 x 16 sprite (art in the top-left corner).
export function small(rows) {
  return Array.from({ length: 16 }, (_, y) => String(rows[y] || '').padEnd(16, '.'));
}
