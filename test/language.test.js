import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lex } from '../src/lang/lexer.js';
import { parse } from '../src/lang/parser.js';
import { run, press } from './helpers.js';

const v = (m, name) => m.vars.get(name);

test('lexer lower-cases words and skips notes', () => {
  const t = lex('Set Score TO 3 # a note');
  assert.deepEqual(t.map((x) => x.value), ['set', 'score', 'to', 3, '\n', '']);
});

test('parser finds kinds and events', () => {
  const p = parse('when start\n spawn hero at 1, 2\nend\nwhen hero touches ghost\n remove other\nend\n');
  assert.ok(p.kinds.has('hero') && p.kinds.has('ghost'));
  assert.equal(p.events.length, 2);
});

test('case does not matter', () => {
  const m = run('WHEN START\n  SET Score TO 5\nEND\n', 1);
  assert.equal(v(m, 'score'), 5);
});

test('math follows the usual order', () => {
  const m = run('when start\n set a to 2 + 3 * 4\n set b to (2 + 3) * 4\n set c to 7 mod 3\n set d to -7 mod 3\n set e to 10 / 4\nend\n', 1);
  assert.deepEqual([v(m, 'a'), v(m, 'b'), v(m, 'c'), v(m, 'd'), v(m, 'e')], [14, 20, 1, 2, 2.5]);
});

test('+ joins text and formats numbers', () => {
  const m = run('when start\n set s to "score: " + 10 + " / " + 2.5 + " " + yes\nend\n', 1);
  assert.equal(v(m, 's'), 'score: 10 / 2.5 yes');
});

test('checks: is, is not, compare, and, or, not', () => {
  const m = run('when start\n set a to 3 is 3\n set b to 3 is not 3\n set c to 2 < 3 and not (5 <= 4)\n set d to no or 1 = 1\nend\n', 1);
  assert.deepEqual([v(m, 'a'), v(m, 'b'), v(m, 'c'), v(m, 'd')], [true, false, true, true]);
});

test('single-line and block if with else if', () => {
  const code = `when start
  set n to 5
  if n > 3 then set a to 1
  if n > 10
    set b to "big"
  else if n > 4
    set b to "medium"
  else
    set b to "small"
  end
end
`;
  const m = run(code, 1);
  assert.equal(v(m, 'a'), 1);
  assert.equal(v(m, 'b'), 'medium');
});

test('repeat, repeat while and for each', () => {
  const code = `when start
  set n to 0
  repeat 4 times
    change n by 1
    spawn dot at n * 10, 0
  end
  repeat while n < 10
    change n by 3
  end
  set total to 0
  for each dot
    change total by it.x
  end
end
`;
  const m = run(code, 1);
  assert.equal(v(m, 'n'), 10);
  assert.equal(v(m, 'total'), 100);
});

test('spawn going sets drift, and things drift every tick', () => {
  const m = run('when start\n spawn b at 50, 50 going up 2\nend\n', 3);
  assert.equal(m.things[0].dy, -2);
  assert.equal(m.things[0].y, 44);
});

test('move: directions, by, to and toward', () => {
  const code = `when start
  spawn a at 0, 0
  spawn g at 30, 40
  move a right 5
  move a down 5
  move a by 1, 1
  move g to 100, 0
  spawn c at 0, 0
  move c toward g 10
end
`;
  const m = run(code, 1);
  const [a, g, c] = m.things;
  assert.deepEqual([a.x, a.y], [6, 6]);
  assert.deepEqual([g.x, g.y], [100, 0]);
  assert.equal(Math.round(c.x), 10);
});

test('move toward never overshoots', () => {
  const m = run('when start\n spawn a at 0, 0\n spawn g at 3, 4\n move a toward g 100\nend\n', 1);
  assert.deepEqual([m.things[0].x, m.things[0].y], [3, 4]);
});

test('touches event fires once per contact, with it and other', () => {
  const code = `when start
  set hits to 0
  spawn hero at 0, 0
  spawn ghost at 40, 0 going left 2
end
when hero touches ghost
  change hits by 1
  set who to it.kind + ">" + other.kind
end
`;
  const m = run(code, 40);
  assert.equal(v(m, 'hits'), 1);
  assert.equal(v(m, 'who'), 'hero>ghost');
});

test('touches check works inside if', () => {
  const m = run('when start\n spawn a at 0, 0\n spawn b at 8, 8\n set t to a touches b\n hide b\n set u to a touches b\nend\n', 1);
  assert.equal(v(m, 't'), true);
  assert.equal(v(m, 'u'), false);
});

test('leaves screen fires once, and far-away things are removed', () => {
  const code = `when start
  set gone to 0
  spawn b at 90, 60 going up 4
end
when b leaves screen
  change gone by 1
end
`;
  const m = run(code, 60);
  assert.equal(v(m, 'gone'), 1);
  assert.equal(m.things.length, 0);
});

test('things spawned off screen do not fire leaves screen until they have been on it', () => {
  const code = `when start
  set gone to 0
  spawn b at 90, -16 going down 1
end
when b leaves screen
  change gone by 1
end
`;
  assert.equal(v(run(code, 5), 'gone'), 0);
});

test('button events fire once per press; button checks are true while held', () => {
  const code = `when start
  set presses to 0
  set held to 0
end
when button a
  change presses by 1
end
every tick
  if button a then change held by 1
end
`;
  const m = run(code, 20, (t) => ({ a: t >= 5 && t < 10 }));
  assert.equal(v(m, 'presses'), 1);
  assert.equal(v(m, 'held'), 5);
});

test('every N ticks and every N seconds', () => {
  const m = run('when start\n set a to 0\n set b to 0\nend\nevery 10 ticks\n change a by 1\nend\nevery 1 seconds\n change b by 1\nend\n', 60);
  assert.equal(v(m, 'a'), 6);
  assert.equal(v(m, 'b'), 2);
});

test('wait pauses only its own event', () => {
  const code = `when start
  set step to 1
  set n to 0
  wait 10 ticks
  set step to 2
  wait 1
  set step to 3
end
every tick
  change n by 1
end
`;
  assert.equal(v(run(code, 5), 'step'), 1);
  assert.equal(v(run(code, 12), 'step'), 2);
  const m = run(code, 45);
  assert.equal(v(m, 'step'), 3);
  assert.equal(v(m, 'n'), 45);
});

test('an every block that is waiting does not start again', () => {
  const m = run('when start\n set n to 0\nend\nevery tick\n change n by 1\n wait 10 ticks\nend\n', 30);
  assert.equal(v(m, 'n'), 3);
});

test('to blocks run with do', () => {
  const m = run('when start\n set n to 0\n do bump\n do bump\nend\nto bump\n change n by 5\nend\n', 1);
  assert.equal(v(m, 'n'), 10);
});

test('custom thing values and last', () => {
  const m = run('when start\n spawn g at 0, 0\n set last.speed to 3\n set s to g.speed * 2\nend\n', 1);
  assert.equal(v(m, 's'), 6);
});

test('acting on a thing that is not there does nothing', () => {
  const m = run('when start\n spawn a at 0,0\n remove a\nend\nevery tick\n move a left 2\n remove a\n hide a\nend\n', 5);
  assert.equal(m.state, 'running');
});

test('count, distance, abs and random', () => {
  const m = run('when start\n spawn a at 0, 0\n spawn a at 30, 40\n set c to count a\n set d to distance a to last\n set e to abs -4\n set r to random 1 to 6\nend\n', 1);
  assert.equal(v(m, 'c'), 2);
  assert.equal(v(m, 'd'), 50);
  assert.equal(v(m, 'e'), 4);
  assert.ok(v(m, 'r') >= 1 && v(m, 'r') <= 6);
});

test('random is the same for the same seed', () => {
  const code = 'when start\n set r to 0\nend\nevery tick\n change r by random 1 to 100\nend\n';
  assert.equal(v(run(code, 50, undefined, { seed: 7 }), 'r'), v(run(code, 50, undefined, { seed: 7 }), 'r'));
});

test('game over freezes the game and START restarts it', () => {
  const code = 'when start\n set score to 7\n game over\n set score to 99\nend\n';
  const m = run(code, 3);
  assert.equal(m.state, 'over');
  assert.equal(v(m, 'score'), 7);
  assert.equal(m.best, 7);
  m.setButtons({ start: true }); m.step();
  assert.equal(m.state, 'running');
});

test('high score is kept between plays', () => {
  const code = 'when start\n set score to random 1 to 1000\n game over\nend\n';
  const storage = (() => { const s = new Map(); return { get: (k) => s.get(k) ?? null, set: (k, x) => s.set(k, x) }; })();
  const a = run({ gloam: 1, name: 'hs', code }, 2, undefined, { storage, seed: 3 });
  const b = run({ gloam: 1, name: 'hs', code }, 2, undefined, { storage, seed: 4 });
  assert.equal(b.best, Math.max(a.vars.get('score'), b.vars.get('score')));
});

test('you win', () => {
  assert.equal(run('when start\n you win\nend\n', 1).state, 'won');
});

test('sounds and music are requested by name', () => {
  const cart = { gloam: 1, name: 's', code: 'when button a\n play sound "coin"\n play music "theme"\nend\nwhen button b\n stop music\nend\n', music: { theme: { voice: 'soft', notes: 'C4 E4' } } };
  const m = run(cart, 2, press('a', 1));
  assert.deepEqual(m.out.map((o) => o.type), ['sound', 'music']);
  assert.equal(m.music, 'theme');
});

test('64 things at most', () => {
  const m = run('when start\n repeat 100 times\n  spawn dot at 10, 10\n end\nend\n', 1);
  assert.equal(m.things.length, 64);
  assert.ok(m.warnings.includes('too-many'));
});

test('solid map tiles block move but not move to', () => {
  const row = (s) => s.padEnd(24, '.');
  const cart = {
    gloam: 1, name: 'walls',
    code: 'when start\n spawn hero at 8, 8\nend\nevery tick\n move hero right 2\nend\n',
    tiles: { w: Array(8).fill('77777777') }, solid: 'w',
    map: [row(''), row(''), row('.....w'), row('.....w'), ...Array(12).fill(row(''))],
  };
  const m = run(cart, 30);
  assert.equal(m.things[0].x, 24); // stops against the wall at x 40
});
