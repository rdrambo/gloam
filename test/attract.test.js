import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createAttract, pressedNow } from '../src/player/attract.js';
import { memoryStorage } from '../src/machine/machine.js';
import { addScore } from '../src/machine/scores.js';
import { createBuffer } from '../src/render/raster.js';
import { GAMES } from '../games/index.js';
import { BOTS } from '../games/bots.js';

test('attract mode plays the game by itself and starts again when a run ends', () => {
  const cart = GAMES.find((g) => g.id === 'pumpkin');
  const a = createAttract(cart, BOTS.pumpkin, { storage: memoryStorage() });
  for (let i = 0; i < 2300; i++) a.step();
  assert.equal(a.runs, 2, 'the first run ended and a second began');
  assert.equal(a.machine.state, 'running');
});

test("the bot's scores never go on the real high score table", () => {
  const storage = memoryStorage();
  const cart = GAMES.find((g) => g.id === 'pumpkin');
  const a = createAttract(cart, BOTS.pumpkin, { storage });
  for (let i = 0; i < 2100; i++) a.step();
  assert.equal(storage.get('gloam:scores:' + cart.name), null);
});

test('attract mode draws the title and the real high scores over the game', () => {
  const storage = memoryStorage();
  const cart = GAMES.find((g) => g.id === 'firefly');
  addScore(storage, cart.name, 120);
  const a = createAttract(cart, BOTS.firefly, { storage });
  for (let i = 0; i < 40; i++) a.step();
  const buf = a.draw(createBuffer());
  // the scores box is drawn in black with text in it
  const box = buf.slice(45 * 192 + 60, 45 * 192 + 130);
  assert.ok(box.some((c) => c === 22), 'HIGH SCORES heading drawn');
});

test('every launch game can run in attract mode for a minute without an error', () => {
  for (const cart of GAMES) {
    const a = createAttract(cart, BOTS[cart.id], { storage: memoryStorage() });
    for (let i = 0; i < 1800; i++) a.step();
    assert.notEqual(a.machine.state, 'error', cart.name);
  }
});

test('a game starts on a fresh press, not a button held from before', () => {
  assert.equal(pressedNow({ a: true }, { a: false }), true);
  assert.equal(pressedNow({ a: true }, { a: true }), false);
  assert.equal(pressedNow({ a: false, left: false }, {}), false);
});
