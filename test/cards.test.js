import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CARDS, VERBS, cardCart, cardCode, tryNumber, demoButtons, insertCard } from '../src/cards/cards.js';
import { Machine } from '../src/machine/machine.js';
import { blankCart } from '../src/editor/cartedit.js';
import { run } from './helpers.js';

test('about 40 cards, every verb used, ids unique', () => {
  assert.ok(CARDS.length >= 40);
  assert.equal(new Set(CARDS.map((c) => c.id)).size, CARDS.length);
  for (const v of VERBS) assert.ok(CARDS.some((c) => c.verb === v), v);
  for (const c of CARDS) assert.ok(VERBS.includes(c.verb), c.id);
});

// The phase 3 check: each show me card runs on its own, for its 10-second preview and with buttons mashed.
for (const card of CARDS) {
  test(`card runs on its own: ${card.id}`, () => {
    const m = new Machine(cardCart(card));
    for (let t = 0; t < 300; t++) { m.setButtons(demoButtons(card.demo, t)); m.step(); }
    assert.notEqual(m.state, 'error', m.error && m.error.message);
    const mash = run(cardCart(card), 300, (t) => ({ [['left', 'right', 'up', 'down', 'a', 'b'][Math.floor(t / 9) % 6]]: t % 2 === 0 }));
    assert.notEqual(mash.state, 'error', mash.error && mash.error.message);
  });

  test(`card has one try-changing number and a hint: ${card.id}`, () => {
    assert.equal((card.code.match(/\{\{/g) || []).length, 1);
    const n = tryNumber(card);
    assert.ok(n, 'marked number');
    const line = cardCode(card).split('\n')[n.line - 1];
    assert.equal(line.slice(n.start, n.end), n.value);
    assert.ok(!Number.isNaN(parseFloat(n.value)));
    assert.ok(card.try && card.try.length < 80, 'short hint');
    assert.ok(card.title.length <= 32, 'short title');
  });
}

test('demo buttons loop', () => {
  assert.deepEqual(demoButtons('right*2 -', 0), { right: true });
  assert.deepEqual(demoButtons('right*2 -', 2), {});
  assert.deepEqual(demoButtons('right*2 -', 3), { right: true });
});

test('inserting cards into a blank cart still runs', () => {
  let code = blankCart().code;
  for (const id of ['walk', 'score', 'lives']) code = insertCard(code, CARDS.find((c) => c.id === id));
  const m = run(code, 100);
  assert.notEqual(m.state, 'error', m.error && m.error.message);
  assert.ok(code.includes('# from the show me card "Walk with the arrows"'));
});
