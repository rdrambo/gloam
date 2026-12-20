import { test } from 'node:test';
import assert from 'node:assert/strict';
import { errorOf } from './helpers.js';
import { didYouMean } from '../src/lang/errors.js';

// Each bad program, and words its friendly error must contain.
const CASES = [
  ['typo in an instruction', 'when start\n  moov hero left 2\nend\n', ['Line 2', 'moov', 'Did you mean "move"']],
  ['missing end', 'when start\n  set a to 1\n', ['Line 1', 'never wrote "end"']],
  ['missing end before next event', 'when start\n  set a to 1\nevery tick\n  set a to 2\nend\n', ['Line 1', 'never wrote "end"']],
  ['if without end', 'when start\n  if 1 > 0\n    set a to 1\nend\n', ['never wrote "end"']],
  ['repeat without end', 'when start\n  repeat 3 times\n    set a to 1\nend\n', ['never wrote "end"', 'needs its own "end" too']],
  ['code outside an event', 'set a to 1\n', ['Line 1', 'inside a "when", "every" or "to" block']],
  ['variable never set, with suggestion', 'when start\n  set lives to 3\n  set x to lifes\nend\n', ['Line 3', '"lifes"', 'Did you mean "lives"']],
  ['variable read before it is set', 'every tick\n  set y to n\nend\nwhen button a\n  set n to 1\nend\n', ['Line 2', 'before setting it']],
  ['unknown thing', 'when start\n  spawn hero at 1, 1\n  move heor left 1\nend\n', ['Line 3', 'heor', 'Did you mean "hero"']],
  ['reading a thing that is not there', 'when start\n  spawn hero at 1, 1\n  remove hero\n  set a to hero.x\nend\n', ['Line 4', "There's no hero right now"]],
  ['missing then', 'when start\n  if 1 > 0 set a to 1\nend\n', ['"then"']],
  ['stuck loop', 'when start\n  set a to 0\n  repeat while a < 1\n    set b to 1\n  end\nend\n', ['Line 3', 'stuck']],
  ['divide by zero', 'when start\n  set a to 1 / 0\nend\n', ['Line 2', 'divide by zero']],
  ['math with text', 'when start\n  set a to "cat" - 1\nend\n', ['needs a number', '"cat"']],
  ['unknown sound', 'when start\n  play sound "coyn"\nend\n', ['no sound called "coyn"', 'Did you mean "coin"']],
  ['bad button', 'when button q\nend\n', ['no button called "q"']],
  ['other outside touches', 'when start\n  remove other\nend\n', ['"other" only means something']],
  ['it outside a thing event', 'every tick\n  remove it\nend\n', ['"it" doesn\'t point']],
  ['a whole thing used as a number', 'when start\n  spawn hero at 1, 1\n  set a to hero + 1\nend\n', ['"hero" is a thing', 'hero.x']],
  ['unfinished text', 'when start\n  say "hello\nend\n', ['never ends']],
  ['stray end', 'when start\nend\nend\n', ['Instructions need to live inside']],
  ['nested event', 'when start\n  when button a\n  end\nend\n', ['never wrote "end"']],
  ['unknown do', 'when start\n  do explod\nend\nto explode\nend\n', ['no "to explod" block', 'Did you mean "explode"']],
  ['color out of range', 'when start\n  set background to 40\nend\n', ['0 to 23', '40']],
  ['change on text', 'when start\n  set a to "x"\n  change a by 1\nend\n', ['only works with numbers']],
  ['reserved word as a variable', 'when start\n  set left to 1\nend\n', ['button or direction word']],
  ['possessive instead of dot', "when start\n  spawn hero at 1,1\n  set a to hero's x\nend\n", ['Use a dot']],
  ['missing comma', 'when start\n  spawn hero at 1 2\nend\n', ['comma']],
  ['missing value name', 'when start\n  spawn hero at 1, 1\n  set a to hero.speed\nend\n', ['doesn\'t have a value called "speed"']],
  ['endless do', 'when start\n  do loop\nend\nto loop\n  do loop\nend\n', ['keeps calling itself']],
];

for (const [name, code, parts] of CASES) {
  test(`friendly error: ${name}`, () => {
    const msg = errorOf(code);
    assert.ok(msg, `expected an error for: ${name}`);
    for (const p of parts) assert.ok(msg.includes(p), `"${msg}" should mention ${p}`);
    assert.ok(!/undefined|NaN|\[object/.test(msg), `"${msg}" leaks internals`);
  });
}

test('did you mean catches small slips only', () => {
  assert.equal(didYouMean('jmup', ['jump', 'move']), 'jump');
  assert.equal(didYouMean('zzzzzz', ['jump', 'move']), null);
});
