import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GAMES } from '../games/index.js';
import { compact } from '../src/editor/cartedit.js';
import { toBase64url, fromBase64url } from '../src/carts/bytes.js';
import { cartToLink, linkToCart } from '../src/carts/link.js';
import { cartToPicture, pictureToCart, CAPACITY, PIC_W, PIC_H } from '../src/carts/picture.js';
import { encodePng, decodePng } from '../src/carts/png.js';
import { readShelf, putOnShelf, takeOffShelf } from '../src/carts/shelf.js';
import { memoryStorage, Machine } from '../src/machine/machine.js';

const examples = JSON.parse(fs.readFileSync('examples/index.json', 'utf8')).map((e) => {
  const raw = fs.readFileSync('examples/' + e.file, 'utf8');
  return e.file.endsWith('.json') ? JSON.parse(raw) : { gloam: 1, name: e.name, code: raw };
});
const CARTS = [...GAMES, ...examples];

test('base64url round-trips any bytes', () => {
  for (let n = 0; n < 40; n++) {
    const b = Uint8Array.from({ length: n }, (_, i) => (i * 97 + n * 31) & 255);
    assert.deepEqual(fromBase64url(toBase64url(b)), b);
  }
  assert.match(toBase64url(Uint8Array.from([251, 255, 191])), /^[A-Za-z0-9_-]+$/);
});

test('every launch game and example comes back from a link exactly the same', async () => {
  for (const cart of CARTS) {
    const link = await cartToLink(cart, 'https://example.org/gloam/index.html#old');
    assert.ok(link.startsWith('https://example.org/gloam/index.html#cart='), cart.name);
    assert.deepEqual(await linkToCart(link), compact(cart), cart.name);
  }
});

test('a link cart plays the same as the original', async () => {
  const cart = GAMES.find((g) => g.id === 'bats');
  const copy = await linkToCart(await cartToLink(cart, 'x'));
  const a = new Machine(compact(cart), { seed: 3 }), b = new Machine(copy, { seed: 3 });
  for (let t = 0; t < 600; t++) { const btn = { left: t % 50 < 20, a: t % 9 === 0 }; a.setButtons(btn); b.setButtons(btn); a.step(); b.step(); }
  assert.deepEqual([...b.vars], [...a.vars]);
});

test('broken links get a plain answer', async () => {
  await assert.rejects(linkToCart('https://example.org/'), /doesn't have a GLOAM cart/);
  const good = await cartToLink(GAMES[0], 'x');
  await assert.rejects(linkToCart(good.slice(0, good.length - 30)), /broken/);
});

test('every launch game and example comes back from a picture exactly the same', async () => {
  for (const cart of CARTS) {
    const png = await cartToPicture(cart);
    assert.deepEqual(await pictureToCart(png), compact(cart), cart.name);
  }
});

test('picture carts are real PNGs of the right size with room to spare', async () => {
  const png = await cartToPicture(GAMES.at(-1));
  const img = await decodePng(png);
  assert.equal(img.width, PIC_W);
  assert.equal(img.height, PIC_H);
  assert.ok(CAPACITY > 30000);
});

test("a picture that isn't a cart gets a plain answer", async () => {
  const plain = await encodePng(4, 4, new Uint8Array(48).fill(200));
  await assert.rejects(pictureToCart(plain), /isn't a GLOAM cart/);
  await assert.rejects(pictureToCart(new Uint8Array([1, 2, 3])), /isn't a GLOAM cart/);
});

test('a cart too big for a picture says to use a link', async () => {
  let noise = '';
  let r = 12345;
  for (let i = 0; i < 80000; i++) { r = (Math.imul(r, 1103515245) + 12345) >>> 0; noise += String.fromCharCode(97 + ((r >>> 16) % 26)); }
  await assert.rejects(cartToPicture({ gloam: 1, name: 'huge', code: '# ' + noise + '\n' }), /too big/);
});

test('the shelf keeps carts by name, newest first, and can take one off', () => {
  const s = memoryStorage();
  assert.deepEqual(readShelf(s), []);
  putOnShelf(s, { gloam: 1, name: 'one', code: 'when start\nend\n' }, 1);
  putOnShelf(s, { gloam: 1, name: 'two', code: 'when start\nend\n' }, 2);
  putOnShelf(s, { gloam: 1, name: 'one', code: 'when start\n  set score to 1\nend\n' }, 3);
  const list = readShelf(s);
  assert.deepEqual(list.map((e) => e.cart.name), ['one', 'two']);
  assert.match(list[0].cart.code, /score/);
  takeOffShelf(s, 'two');
  assert.deepEqual(readShelf(s).map((e) => e.cart.name), ['one']);
  s.set('gloam:shelf', 'not json');
  assert.deepEqual(readShelf(s), []);
});
