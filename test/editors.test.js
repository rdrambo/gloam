import { test } from 'node:test';
import assert from 'node:assert/strict';
import { highlight, highlightHtml } from '../src/editor/highlight.js';
import * as px from '../src/editor/pixels.js';
import { blankCart, normalize, compact, cleanName, nameProblem, freeName, nextTileChar } from '../src/editor/cartedit.js';
import { paint, fillMap, border, findSpawns, addSpawn, moveSpawn, opensBlock } from '../src/editor/mapedit.js';
import { addNote, addRest, undoNote, holdLast, soundProblem, KEYBOARD } from '../src/editor/notes.js';
import { parseNotes } from '../src/machine/sounds.js';
import { run } from './helpers.js';

test('highlight colors words, numbers, text and notes', () => {
  const [line] = highlight('  move hero left 2 # go "on"');
  const cls = Object.fromEntries(line.filter((p) => p.cls).map((p) => [p.text.trim(), p.cls]));
  assert.equal(cls.move, 'verb');
  assert.equal(cls.hero, 'name');
  assert.equal(cls.left, 'builtin');
  assert.equal(cls['2'], 'num');
  assert.equal(cls['# go "on"'], 'note');
  assert.equal(highlight('when start')[0][0].cls, 'ev');
  assert.equal(highlight('set hero.x to 1')[0].find((p) => p.text === 'x').cls, 'prop');
});

test('highlight never throws on half-typed code', () => {
  for (const s of ['say "oops', '1..2', 'move .', '"', '@@@', '']) assert.ok(Array.isArray(highlight(s)));
});

test('highlight html escapes and marks the error line', () => {
  const html = highlightHtml('when start\n  say "<b>"\nend', 2);
  assert.ok(html.includes('&lt;b&gt;'));
  assert.ok(html.includes('class="ln bad"'));
  assert.equal(html.split('class="ln').length - 1, 3);
});

test('pixels: set, get, fill, flip, turn, shift', () => {
  let p = px.blank(4);
  p = px.setPixel(p, 1, 0, 23);
  assert.equal(px.getPixel(p, 1, 0), 23);
  assert.equal(px.getPixel(p, 0, 0), -1);
  assert.deepEqual(px.flipH(p)[0], '..n.');
  assert.deepEqual(px.flipV(p)[3], '.n..');
  assert.equal(px.turn(p)[1][3], 'n');
  assert.equal(px.shift(p, 3, 0)[0], 'n...');
  const f = px.fill(px.blank(4), 0, 0, 6);
  assert.ok(f.every((r) => r === '6666'));
  assert.equal(px.setPixel(p, 9, 9, 1), p); // off the edge does nothing
  assert.ok(px.isBlank(px.blank()));
});

test('pixels: tidy pads, trims and drops bad characters', () => {
  const t = px.tidy(['ZZ12'], 4);
  assert.deepEqual(t, ['..12', '....', '....', '....']);
});

test('cart helpers: blank, normalize, compact', () => {
  const c = blankCart();
  assert.equal(c.map.length, 16);
  assert.equal(c.map[0].length, 24);
  const n = normalize({ name: 'x', code: 'c', tiles: { w: ['1'], '..': ['1'] }, solid: 'wq' });
  assert.deepEqual(Object.keys(n.tiles), ['w']);
  assert.equal(n.solid, 'w');
  const small = compact(c);
  assert.deepEqual(Object.keys(small), ['gloam', 'name', 'code']);
});

test('names: clean, check, and find a free one', () => {
  assert.equal(cleanName('Big Ghost!'), 'big_ghost');
  assert.equal(cleanName('9lives'), 'x9lives');
  assert.match(nameProblem('move'), /already uses/);
  assert.match(nameProblem('hero', ['hero']), /already one/);
  assert.equal(nameProblem('hero2'), '');
  assert.equal(freeName('ghost', ['ghost', 'ghost2']), 'ghost3');
  assert.equal(nextTileChar({ a: 1, b: 1 }), 'c');
});

test('map: paint, fill and border', () => {
  let m = blankCart().map;
  m = paint(m, 2, 3, 'w');
  assert.equal(m[3][2], 'w');
  m = border(m, 'w');
  assert.equal(m[0], 'w'.repeat(24));
  assert.equal(m[5][0], 'w');
  m = fillMap(m, 5, 5, 'g');
  assert.equal(m[8][12], 'g');
  assert.equal(m[0][0], 'w');
});

test('spawn points: add to when start, find, move', () => {
  let code = 'when start\n  set score to 0\n  if score is 0\n    set lives to 3\n  end\nend\n\nevery tick\nend\n';
  code = addSpawn(code, 'hero', 40, 50.4);
  assert.ok(code.includes('    set lives to 3\n  end\n  spawn hero at 40, 50\nend'));
  const s = findSpawns(code);
  assert.deepEqual(s, [{ line: 6, kind: 'hero', x: 40, y: 50 }]);
  code = moveSpawn(code, 6, 8, 9);
  assert.ok(code.includes('spawn hero at 8, 9'));
  assert.equal(run(code, 1).things[0].x, 8);
});

test('spawn points: makes a when start block when there is none, and fills the blank line', () => {
  const made = addSpawn('every tick\nend\n', 'ghost', 1, 2);
  assert.ok(made.startsWith('when start\n  spawn ghost at 1, 2\nend\n'));
  const blank = addSpawn(blankCart().code, 'hero', 3, 4);
  assert.equal(blank, 'when start\n  spawn hero at 3, 4\nend\n');
});

test('which lines open a block', () => {
  assert.ok(opensBlock('if a > 1'));
  assert.ok(opensBlock('if a > 1 then'));
  assert.ok(!opensBlock('if a > 1 then set b to 1'));
  assert.ok(opensBlock('repeat 3 times'));
  assert.ok(opensBlock('for each ghost'));
  assert.ok(!opensBlock('say "if then"'));
});

test('notes: tap, rest, hold, undo', () => {
  let n = addNote('', 'C5');
  n = addNote(n, 'E5');
  n = holdLast(holdLast(n));
  assert.equal(n, 'C5 E5:3');
  n = addRest(n);
  assert.equal(undoNote(n), 'C5 E5:3');
  assert.equal(parseNotes(n).length, 3);
  assert.equal(KEYBOARD[0], 'C3');
  assert.equal(KEYBOARD.at(-1), 'C6');
  for (const k of KEYBOARD) parseNotes(k);
});

test('sound problems are friendly', () => {
  assert.match(soundProblem({ voice: 'kazoo', notes: 'C4' }), /Pick a voice/);
  assert.match(soundProblem({ voice: 'soft', notes: '' }), /Tap some notes/);
  assert.match(soundProblem({ voice: 'soft', notes: 'Q9' }), /can't read the note/);
  assert.equal(soundProblem({ voice: 'soft', notes: 'C4 D4' }), '');
});
