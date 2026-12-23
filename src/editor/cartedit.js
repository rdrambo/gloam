// Cart helpers the editors share: a blank cart, names, and safe copies.
import { tidy, blank, SPRITE_SIZE, TILE_SIZE } from './pixels.js';
import { KEYWORDS } from '../lang/lexer.js';

export const MAP_W = 24;
export const MAP_H = 16;
// Characters a tile can be named with in the map (not "." which means empty).
export const TILE_CHARS = 'abcdefghijklmnopqrstuvwxyz0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export function blankMap() {
  return Array.from({ length: MAP_H }, () => '.'.repeat(MAP_W));
}

export function blankCart(name = 'my game') {
  return { gloam: 1, name, code: 'when start\n  \nend\n', sprites: {}, tiles: {}, solid: '', map: blankMap(), sounds: {}, music: {} };
}

// A full copy with every part present and the right size. Unknown extra fields are kept.
export function normalize(cart) {
  const c = JSON.parse(JSON.stringify(cart || {}));
  c.gloam = 1;
  c.name = String(c.name || 'my game');
  c.code = String(c.code || '');
  c.sprites = Object.fromEntries(Object.entries(c.sprites || {}).map(([k, v]) => [k.toLowerCase(), tidy(v, SPRITE_SIZE)]));
  c.tiles = Object.fromEntries(Object.entries(c.tiles || {}).filter(([k]) => k.length === 1 && k !== '.').map(([k, v]) => [k, tidy(v, TILE_SIZE)]));
  c.solid = [...new Set(String(c.solid || ''))].filter((ch) => c.tiles[ch]).join('');
  const m = Array.isArray(c.map) ? c.map : [];
  c.map = Array.from({ length: MAP_H }, (_, y) => String(m[y] || '').slice(0, MAP_W).padEnd(MAP_W, '.'));
  c.sounds = { ...(c.sounds || {}) };
  c.music = { ...(c.music || {}) };
  return c;
}

// Strips parts a cart doesn't need, so saved carts and links stay small.
export function compact(cart) {
  const c = normalize(cart);
  const out = { gloam: 1, name: c.name, code: c.code };
  if (Object.keys(c.sprites).length) out.sprites = c.sprites;
  if (Object.keys(c.tiles).length) out.tiles = c.tiles;
  if (c.solid) out.solid = c.solid;
  if (c.map.some((r) => /[^.]/.test(r))) out.map = c.map;
  if (Object.keys(c.sounds).length) out.sounds = c.sounds;
  if (Object.keys(c.music).length) out.music = c.music;
  for (const k of ['id', 'tweaks', 'about', 'controls', 'teaches']) if (cart && cart[k] !== undefined) out[k] = cart[k];
  return out;
}

// Turns whatever someone typed into a name GLOAM code can use: lower case, letters, digits, _.
export function cleanName(text) {
  let n = String(text || '').toLowerCase().replace(/[^a-z0-9_]+/g, '_').replace(/^_+|_+$/g, '');
  if (/^[0-9]/.test(n)) n = 'x' + n;
  return n;
}

// Is this a name a sprite or sound can have? Returns a friendly problem, or '' if it's fine.
export function nameProblem(name, taken = []) {
  if (!name) return 'Give it a name first.';
  if (!/^[a-z_][a-z0-9_]*$/.test(name)) return 'Names use letters, numbers and _, and start with a letter.';
  if (KEYWORDS.has(name)) return `"${name}" is a word GLOAM already uses. Pick another name.`;
  if (taken.includes(name)) return `There's already one called "${name}".`;
  return '';
}

// A name like ghost2 that isn't taken yet.
export function freeName(base, taken) {
  if (!taken.includes(base)) return base;
  for (let i = 2; ; i++) if (!taken.includes(base + i)) return base + i;
}

export function nextTileChar(tiles) {
  return [...TILE_CHARS].find((ch) => !(ch in tiles)) || null;
}

export { blank, SPRITE_SIZE, TILE_SIZE };
