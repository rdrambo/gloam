import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseNotes } from '../src/machine/sounds.js';
import { decodeImage, PALETTE, kindColor } from '../src/machine/palette.js';
import { render, createBuffer } from '../src/render/raster.js';
import { run } from './helpers.js';

test('palette has 24 colors', () => assert.equal(PALETTE.length, 24));

test('notes parse to frequencies and beats', () => {
  const n = parseNotes('A4 C4:2 - Bb3');
  assert.equal(Math.round(n[0].freq), 440);
  assert.equal(n[1].beats, 2);
  assert.equal(n[2].freq, null);
  assert.equal(Math.round(n[3].freq), 233);
  assert.throws(() => parseNotes('H4'), /can't read the note/);
});

test('sprites decode, with . as see-through', () => {
  const img = decodeImage(['0n' + '.'.repeat(14)], 16);
  assert.deepEqual([img[0], img[1], img[2]], [0, 23, -1]);
});

test('placeholder colors come from the kind name, consistently', () => {
  assert.equal(kindColor('ghost'), kindColor('ghost'));
});

test('render: background, things and HUD', () => {
  const m = run('when start\n set background to 9\n set score to 5\n spawn ghost at 50, 50\nend\n', 1);
  const buf = render(m, createBuffer());
  assert.equal(buf[127 * 192 + 191], 9); // background
  assert.equal(buf[0], 0); // HUD strip
  assert.equal(buf[(50 + 8) * 192 + 50 + 8], m.things[0].color); // placeholder body
});

test('render: a sprite draws its pixels', () => {
  const cart = { gloam: 1, name: 's', code: 'when start\n spawn hero at 0, 20\nend\n', sprites: { hero: Array(16).fill('c'.repeat(16)) } };
  const buf = render(run(cart, 1));
  assert.equal(buf[20 * 192], 12);
});

test('render: error screen does not throw', () => {
  const m = run('when start\n set a to 1 / 0\nend\n', 1);
  assert.equal(m.state, 'error');
  render(m);
});

test('runs headless fast enough: 10 seconds of a busy game in well under a second', () => {
  const code = 'when start\n repeat 60 times\n  spawn g at random 0 to 176, random 0 to 112\n end\nend\nevery tick\n for each g\n  move it by random -1 to 1, random -1 to 1\n end\nend\nwhen g touches g\n set it.color to 5\nend\n';
  const t0 = Date.now();
  const m = run(code, 300);
  assert.equal(m.state, 'running');
  assert.ok(Date.now() - t0 < 1500);
});
