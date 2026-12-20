import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, loadExample, run, press, hold } from './helpers.js';
import { render } from '../src/render/raster.js';

const index = JSON.parse(fs.readFileSync(path.join(ROOT, 'examples', 'index.json'), 'utf8'));

test('there are 20 example programs, all listed', () => {
  const files = fs.readdirSync(path.join(ROOT, 'examples')).filter((f) => f !== 'index.json');
  assert.equal(index.length, 20);
  assert.deepEqual(index.map((e) => e.file).sort(), files.sort());
});

// Every example runs for 20 seconds of mashed buttons without an error.
const MASH = ['left', 'right', 'up', 'down', 'a', 'b'];
for (const { file } of index) {
  test(`example runs cleanly: ${file}`, () => {
    const m = run(loadExample(file), 600, (t) => ({ [MASH[Math.floor(t / 20) % 6]]: t % 3 !== 0 }));
    assert.notEqual(m.state, 'error', m.error && m.error.message);
    render(m);
  });
}

const v = (m, n) => m.vars.get(n);

test('01 hello sets the background and a message', () => {
  const m = run(loadExample('01-hello.gloam'), 1);
  assert.equal(v(m, 'background'), 3);
  assert.equal(m.message.text, 'hello, gloam!');
});

test('02 move walks the hero', () => {
  const m = run(loadExample('02-move.gloam'), 11, hold('left'));
  assert.equal(m.things[0].x, 66); // 11 ticks x 2 pixels
});

test('03 coins: grabbing a coin scores and moves it', () => {
  const cart = loadExample('03-coins.gloam');
  const m = run(cart, 1);
  const coin = m.things[1];
  coin.x = m.things[0].x; coin.y = m.things[0].y; // put the coin on the hero
  m.step();
  assert.equal(v(m, 'score'), 10);
});

test('04 lives: standing still gets you caught three times', () => {
  const m = run(loadExample('04-lives.gloam'), 900);
  assert.equal(m.state, 'over');
  assert.equal(v(m, 'lives'), 0);
});

test('05 shoot: one press, one bullet, gone after it leaves', () => {
  const m = run(loadExample('05-shoot.gloam'), 3, press('a', 1));
  assert.equal(v(m, 'shots'), 1);
  assert.equal(m.things.filter((t) => t.kind === 'bullet').length, 1);
  for (let i = 0; i < 60; i++) { m.setButtons({}); m.step(); }
  assert.equal(m.things.filter((t) => t.kind === 'bullet').length, 0);
});

test('06 waves: doing nothing loses all lives', () => {
  const m = run(loadExample('06-waves.gloam'), 1200);
  assert.equal(m.state, 'over');
});

test('07 for each: ghosts close in on a still hero', () => {
  const a = run(loadExample('07-for-each.gloam'), 1);
  const b = run(loadExample('07-for-each.gloam'), 60);
  const near = (m) => m.things.filter((t) => t.kind === 'ghost').reduce((s, g) => s + Math.hypot(g.x - m.things[0].x, g.y - m.things[0].y), 0);
  assert.ok(near(b) < near(a));
});

test('08 repeat makes a row of 10', () => {
  const m = run(loadExample('08-repeat.gloam'), 1);
  assert.equal(m.things.length, 10);
  assert.equal(m.things[9].x, 170);
});

test('09 while keeps 5 fireflies', () => {
  const m = run(loadExample('09-while.gloam'), 120, (t) => ({ [MASH[Math.floor(t / 10) % 4]]: true }));
  assert.equal(m.things.filter((t) => t.kind === 'firefly').length, 5);
});

test('10 if-else picks a message for the roll', () => {
  const m = run(loadExample('10-if-else.gloam'), 3, press('a', 1));
  const roll = v(m, 'roll');
  const want = roll > 90 ? 'amazing' : roll > 50 ? 'not bad' : 'oof';
  assert.ok(m.message.text.startsWith(want));
});

test('11 wait counts down over 3 seconds', () => {
  assert.equal(run(loadExample('11-wait.gloam'), 40).message.text, '2');
  assert.equal(run(loadExample('11-wait.gloam'), 95).message.text, 'go!');
});

test('12 to-block: B celebrates twice', () => {
  const m = run(loadExample('12-to-block.gloam'), 3, press('b', 1));
  assert.equal(v(m, 'score'), 200);
});

test('13 write shows the clock', () => {
  const m = run(loadExample('13-write.gloam'), 61);
  assert.equal(m.writes[0].text, 'time: 3');
});

test('14 random colors stay in the palette', () => {
  const m = run(loadExample('14-random.gloam'), 100);
  assert.ok(m.things.every((t) => t.color >= 0 && t.color <= 23));
});

test('15 distance turns the lantern red up close', () => {
  const far = run(loadExample('15-distance.gloam'), 2);
  assert.equal(far.things[0].color, 15);
  const near = run(loadExample('15-distance.gloam'), 56, hold('right'));
  assert.equal(near.things[0].color, 17);
});

test('16 bounce keeps the ball on screen', () => {
  const m = run(loadExample('16-bounce.gloam'), 1000);
  const b = m.things[0];
  assert.ok(b.x > -4 && b.x < 180 && b.y > -4 && b.y < 116);
});

test('17 win: collecting every star wins', () => {
  const m = run(loadExample('17-win.gloam'), 1);
  for (const s of m.things.filter((t) => t.kind === 'star')) {
    s.x = m.things[0].x; s.y = m.things[0].y;
    m.step();
  }
  assert.equal(m.state, 'won');
  assert.equal(v(m, 'score'), 100);
});

test('18 props: each ghost keeps its own speed', () => {
  const m = run(loadExample('18-props.gloam'), 1);
  assert.ok(m.things.filter((t) => t.kind === 'ghost').every((g) => g.props.speed >= 1 && g.props.speed <= 3));
});

test('19 sounds: the cart sound plays on B', () => {
  const m = run(loadExample('19-sounds.json'), 3, press('b', 1));
  assert.equal(m.message.text, 'zap');
});

test('20 hide and show', () => {
  const m = run(loadExample('20-hide.gloam'), 3, press('a', 1));
  assert.equal(m.things[0].visible, false);
});
