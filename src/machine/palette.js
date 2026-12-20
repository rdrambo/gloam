// The 24 GLOAM colors. Index characters: 0-9 then a-n.
export const PALETTE = [
  '#0b0a14', '#1b1a33', '#2c2a5a', '#4a3f8c', '#7a62c9', '#b9a7f0', '#f2efe6', '#8f8aa3',
  '#4e4a63', '#1f3b4d', '#2f6f7a', '#4fb3a6', '#a8f06c', '#3e8e3a', '#1d4d2b', '#ffd36b',
  '#ff9f43', '#e8553f', '#9c2c3f', '#5a1e2e', '#6b4226', '#c08552', '#ff6fb5', '#59c8ff',
];
export const COLOR_NAMES = [
  'void', 'night', 'indigo', 'dusk', 'lavender', 'lilac', 'bone', 'fog',
  'slate', 'deep teal', 'teal', 'sea glass', 'ghost green', 'moss', 'forest', 'lantern',
  'pumpkin', 'ember', 'plum', 'dried rose', 'bark', 'copper', 'neon pink', 'arcade blue',
];
export const PALETTE_CHARS = '0123456789abcdefghijklmn';
export const TRANSPARENT = -1;

export const SCREEN_W = 192;
export const SCREEN_H = 128;
export const TICKS_PER_SECOND = 30;

// Bright colors used for placeholder things, so a game is playable before any art exists.
const PLACEHOLDER_COLORS = [6, 12, 15, 16, 17, 22, 23, 11, 5, 21];
export function kindColor(kind) {
  let h = 0;
  for (const c of kind) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return PLACEHOLDER_COLORS[h % PLACEHOLDER_COLORS.length];
}

export function rgb(index) {
  const hex = PALETTE[index] || PALETTE[0];
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}

// Turns 16 (or 8) rows of palette characters into an array of color indices.
export function decodeImage(rows, size) {
  const out = new Int8Array(size * size).fill(TRANSPARENT);
  for (let y = 0; y < size; y++) {
    const row = rows[y] || '';
    for (let x = 0; x < size; x++) {
      const i = PALETTE_CHARS.indexOf((row[x] || '.').toLowerCase());
      out[y * size + x] = i;
    }
  }
  return out;
}
