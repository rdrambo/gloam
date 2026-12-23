// Picture carts: a PNG that looks like a cartridge, with a frame of the game on the label
// and the whole cart hidden in the lowest 2 bits of every red, green and blue value.
import { Machine } from '../machine/machine.js';
import { render, createBuffer, text } from '../render/raster.js';
import { rgb } from '../machine/palette.js';
import { textWidth } from '../machine/font.js';
import { compact } from '../editor/cartedit.js';
import { deflate, inflate, utf8, fromUtf8 } from './bytes.js';
import { encodePng, decodePng } from './png.js';
import { CartError, checkCart } from './link.js';

export const PIC_W = 224;
export const PIC_H = 240;
const MAGIC = 'GLOAM1';
const HEADER = MAGIC.length + 4;
export const CAPACITY = Math.floor((PIC_W * PIC_H * 6) / 8) - HEADER; // bytes of squashed cart that fit

// A frame of the game for the label: run it for a moment with nobody pressing anything.
export function labelFrame(cart, ticks = 45) {
  const m = new Machine(compact(cart), { seed: 7 });
  for (let i = 0; i < ticks && m.state === 'running'; i++) m.step();
  return render(m, createBuffer());
}

// The cartridge drawing, as palette numbers, PIC_W x PIC_H.
export function drawCartridge(name, frame) {
  const pic = new Uint8Array(PIC_W * PIC_H).fill(0);
  const fill = (x, y, w, h, c) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) pic[j * PIC_W + i] = c; };
  fill(4, 2, PIC_W - 8, PIC_H - 4, 8); // the shell
  fill(2, 4, PIC_W - 4, PIC_H - 8, 8);
  for (let y = 8; y < 30; y += 4) fill(24, y, PIC_W - 48, 2, 7); // grip lines
  fill(12, 36, PIC_W - 24, PIC_H - 46, 6); // the label
  fill(12, 36, PIC_W - 24, 12, 3);
  // words: drawn on a scratch screen, then copied over
  const words = createBuffer().fill(255);
  text(words, 'GLOAM', 4, 2, 6);
  text(words, 'GAME CART', 188 - textWidth('GAME CART'), 2, 6);
  const title = String(name || 'my game').toUpperCase().slice(0, 40);
  const scale = textWidth(title, 2) <= 192 ? 2 : 1;
  text(words, title, Math.max(0, Math.floor((192 - textWidth(title, scale)) / 2)), 14, 0, scale);
  for (let y = 0; y < 26; y++) for (let x = 0; x < 192; x++) {
    const c = words[y * 192 + x];
    if (c !== 255) pic[(38 + y) * PIC_W + 16 + x] = c;
  }
  fill(14, 66, 196, 132, 0); // a dark edge round the screen
  for (let y = 0; y < 128; y++) for (let x = 0; x < 192; x++) pic[(68 + y) * PIC_W + 16 + x] = frame[y * 192 + x];
  return pic;
}

// Makes the PNG bytes for a cart.
export async function cartToPicture(cart, frame = labelFrame(cart)) {
  const data = await deflate(utf8(JSON.stringify(compact(cart))));
  if (data.length > CAPACITY) throw new CartError('This cart is too big to fit in a picture. Share it as a link instead.');
  const bytes = new Uint8Array(HEADER + data.length);
  for (let i = 0; i < MAGIC.length; i++) bytes[i] = MAGIC.charCodeAt(i);
  new DataView(bytes.buffer).setUint32(MAGIC.length, data.length);
  bytes.set(data, HEADER);

  const pic = drawCartridge(cart.name, frame);
  const out = new Uint8Array(PIC_W * PIC_H * 3);
  for (let i = 0; i < pic.length; i++) out.set(rgb(pic[i]), i * 3);
  // hide the bytes, 2 bits at a time
  let slot = 0;
  for (const byte of bytes) {
    for (let s = 6; s >= 0; s -= 2) {
      out[slot] = (out[slot] & 0xfc) | ((byte >> s) & 3);
      slot++;
    }
  }
  return encodePng(PIC_W, PIC_H, out);
}

// Reads a cart back out of PNG bytes.
export async function pictureToCart(png) {
  let img;
  try { img = await decodePng(png); } catch { throw new CartError("That picture isn't a GLOAM cart."); }
  const vals = img.rgb;
  const byteAt = (i) => {
    let b = 0;
    for (let k = 0; k < 4; k++) b = (b << 2) | ((vals[i * 4 + k] ?? 0) & 3);
    return b;
  };
  for (let i = 0; i < MAGIC.length; i++) {
    if (byteAt(i) !== MAGIC.charCodeAt(i)) throw new CartError("That picture isn't a GLOAM cart.");
  }
  const len = ((byteAt(6) << 24) | (byteAt(7) << 16) | (byteAt(8) << 8) | byteAt(9)) >>> 0;
  if (len > CAPACITY) throw new CartError('This picture cart is damaged.');
  const data = new Uint8Array(len);
  for (let i = 0; i < len; i++) data[i] = byteAt(HEADER + i);
  let cart;
  try { cart = JSON.parse(fromUtf8(await inflate(data))); } catch { throw new CartError('This picture cart is damaged. Was it shrunk or edited?'); }
  return checkCart(cart);
}
