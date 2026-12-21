// Phase 4 check: every launch game is played by its bot. It must start, be won or survived,
// never crash, and score in a sensible range. Each "try changing" tweak must change the game as it says.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GAMES } from '../games/index.js';
import { BOTS } from '../games/bots.js';
import { Machine } from '../src/machine/machine.js';
import { render } from '../src/render/raster.js';
import { parse } from '../src/lang/parser.js';
import { locateTweak, applyTweak } from '../src/editor/tweaks.js';

// Plays a cart with its bot. Returns the machine and some numbers about the run.
function play(cart, ticks, { seed = 1, bot = BOTS[cart.id], watch } = {}) {
  const m = new Machine(cart, { seed });
  const b = bot();
  const stats = { endTick: null, maxThings: 0, sounds: new Set(), seen: {} };
  for (let t = 0; t < ticks && m.state === 'running'; t++) {
    m.setButtons(b(m, t));
    m.step();
    stats.maxThings = Math.max(stats.maxThings, m.things.length);
    for (const o of m.out) if (o.type === 'sound') stats.sounds.add(o.name);
    if (watch) watch(m, stats, t);
    if (m.state !== 'running') stats.endTick = t;
  }
  return { m, ...stats };
}
const idle = () => () => ({});
const v = (r, k) => r.m.vars.get(k);
const withTweak = (cart, i) => ({ ...cart, code: applyTweak(cart.code, cart.tweaks[i]) });

// What each game must do, and how to tell each tweak worked.
const SPECS = {
  firefly: {
    ticks: 2400, outcome: 'won', score: [20, 600],
    tweaks: [
      (cart) => { const a = play(cart, 6000), b = play(withTweak(cart, 0), 6000); assert.ok(b.endTick > a.endTick * 1.8, `${a.endTick} -> ${b.endTick}`); },
      (cart) => { const a = play(cart, 900), b = play(withTweak(cart, 1), 900); assert.ok(v(b, 'score') > v(a, 'score'), `${v(a, 'score')} -> ${v(b, 'score')}`); },
      (cart) => { const b = play(withTweak(cart, 2), 2); assert.equal(b.m.things.filter((t) => t.kind === 'firefly').length, 14); },
    ],
  },
  pumpkin: {
    ticks: 9000, outcome: 'won', score: [300, 300],
    tweaks: [
      (cart) => { const hold = () => () => ({ right: true }); const a = play(cart, 8, { bot: hold }), b = play(withTweak(cart, 0), 8, { bot: hold }); assert.ok(b.m.things[0].x > a.m.things[0].x + 15); },
      (cart) => { assert.equal(v(play(withTweak(cart, 1), 2), 'lives'), 9); },
      (cart) => { assert.equal(play(withTweak(cart, 2), 2).m.things.filter((t) => t.kind === 'pumpkin').length, 10); },
    ],
  },
  bats: {
    ticks: 12000, outcome: 'won', score: [500, 1500],
    tweaks: [
      (cart) => {
        const spam = () => (m, t) => ({ a: t % 2 === 0 });
        const most = (c) => { let n = 0; play(c, 60, { bot: spam, watch: (m) => { n = Math.max(n, m.things.filter((x) => x.kind === 'shot').length); } }); return n; };
        assert.equal(most(cart), 2); assert.ok(most(withTweak(cart, 0)) > 2);
      },
      (cart) => {
        const dives = (c) => { let n = 0; play(c, 600, { bot: idle, watch: (m) => { if (m.out.some((o) => o.name === 'screech')) n++; } }); return n; };
        assert.ok(dives(withTweak(cart, 1)) > dives(cart) * 1.5);
      },
      (cart) => { const a = play(cart, 12000), b = play(withTweak(cart, 2), 12000); assert.equal(b.m.state, 'won'); assert.ok(b.endTick < a.endTick / 2); },
    ],
  },
  crates: {
    ticks: 6000, outcome: 'won', score: [500, 1000],
    tweaks: [
      (cart) => { const a = play(cart, 6000), b = play(withTweak(cart, 0), 6000); assert.equal(play(withTweak(cart, 0), 1).m.vars.get('level'), 5); assert.equal(b.m.state, 'won'); assert.ok(b.endTick < a.endTick); },
      (cart) => { assert.ok(v(play(withTweak(cart, 1), 6000), 'score') > v(play(cart, 6000), 'score') * 3); },
      (cart) => { const b = play(withTweak(cart, 2), 6000); assert.equal(b.m.state, 'won'); assert.equal(v(b, 'level'), 3); },
    ],
  },
  lantern: {
    ticks: 9000, outcome: 'won', score: [150, 600],
    tweaks: [
      (cart) => { assert.equal(play(withTweak(cart, 0), 1).m.things[0].glow, 70); },
      (cart) => {
        // put a ghost inside the light and see how far it floats in one tick
        const step = (c) => { const { m } = play(c, 1, { bot: idle }); const g = m.things.find((t) => t.kind === 'ghost'); g.x = m.things[0].x + 20; g.y = m.things[0].y; const x0 = g.x; m.step(); return Math.abs(g.x - x0); };
        assert.ok(step(withTweak(cart, 1)) < step(cart));
      },
      (cart) => { assert.equal(v(play(withTweak(cart, 2), 1), 'lives'), 9); },
    ],
  },
  junk: {
    ticks: 9000, outcome: 'won', score: [1000, 1440],
    tweaks: [
      (cart) => { const go = () => () => ({ up: true }); const sp = (c) => Math.abs(play(c, 20, { bot: go }).m.things[0].dy); assert.ok(sp(withTweak(cart, 0)) > sp(cart) * 2); },
      (cart) => {
        const turns = (c) => { let n = 0, d = 0; play(c, 60, { bot: () => () => ({ right: true }), watch: (m) => { if (m.vars.get('dir') !== d) { n++; d = m.vars.get('dir'); } } }); return n; };
        assert.ok(turns(withTweak(cart, 1)) > turns(cart) * 2);
      },
      (cart) => { assert.equal(play(withTweak(cart, 2), 1).m.things.filter((t) => t.kind === 'junk').length, 6); },
    ],
  },
  lastlight: {
    ticks: 4000, outcome: 'won', score: [200, 700],
    tweaks: [
      (cart) => { let most = 0; play(withTweak(cart, 0), 2000, { watch: (m) => { most = Math.max(most, m.vars.get('holding')); } }); assert.ok(most > 3, `held ${most}`); },
      (cart) => { assert.ok(v(play(withTweak(cart, 1), 600, { bot: idle }), 'fire') > v(play(cart, 600, { bot: idle }), 'fire')); },
      (cart) => { const b = play(withTweak(cart, 2), 4000); assert.equal(b.m.state, 'won'); assert.ok(b.endTick < 1000); },
    ],
  },
  fort: {
    ticks: 6000, outcome: 'won', score: [800, 2500],
    tweaks: [
      (cart) => { assert.equal(v(play(withTweak(cart, 0), 2), 'scrap'), 20); },
      (cart) => { const turrets = (c) => play(c, 590).m.things.filter((t) => t.kind === 'turret').length; assert.ok(turrets(withTweak(cart, 1)) > turrets(cart)); },
      (cart) => { assert.equal(v(play(cart, 700, { bot: idle }), 'night_on'), true); assert.equal(v(play(withTweak(cart, 2), 700, { bot: idle }), 'night_on'), false); },
    ],
  },
  dive: {
    ticks: 6000, outcome: 'won', score: [500, 3500],
    tweaks: [
      (cart) => { assert.ok(v(play(withTweak(cart, 0), 300, { bot: idle }), 'air') > v(play(cart, 300, { bot: idle }), 'air')); },
      (cart) => { assert.ok(v(play(withTweak(cart, 1), 300, { bot: idle }), 'depth') > v(play(cart, 300, { bot: idle }), 'depth')); },
      (cart) => { assert.ok(play(withTweak(cart, 2), 6000).endTick > play(cart, 6000).endTick); },
    ],
  },
  manor: {
    ticks: 6000, outcome: 'won', score: [400, 1500],
    tweaks: [
      (cart) => { assert.equal(play(withTweak(cart, 0), 2).m.things.find((t) => t.kind === 'hero').glow, 80); },
      (cart) => { assert.ok(play(withTweak(cart, 1), 6000).endTick < play(cart, 6000).endTick); },
      (cart) => { assert.equal(v(play(withTweak(cart, 2), 2), 'lives'), 9); },
    ],
  },
};

test('ten launch games, each with a bot and a spec', () => {
  assert.equal(GAMES.length, 10);
  assert.equal(GAMES.length, Object.keys(SPECS).length);
  for (const g of GAMES) { assert.ok(BOTS[g.id], g.id); assert.ok(SPECS[g.id], g.id); }
});

for (const cart of GAMES) {
  const spec = SPECS[cart.id];
  test(`${cart.name}: parses, has its parts, and every line is plain`, () => {
    parse(cart.code);
    for (const k of ['name', 'about', 'controls', 'teaches']) assert.ok(cart[k], k);
    assert.ok(cart.code.split('\n').filter((l) => l.trim().startsWith('#')).length >= 8, 'commented in plain words');
    assert.equal(cart.tweaks.length, 3);
  });

  test(`${cart.name}: the bot ${spec.outcome === 'won' ? 'wins' : 'survives'}`, () => {
    for (const seed of [1, 2, 3]) {
      const r = play(cart, spec.ticks, { seed });
      assert.notEqual(r.m.state, 'error', r.m.error && r.m.error.message);
      if (spec.outcome === 'won') assert.equal(r.m.state, 'won', `seed ${seed}: ${r.m.state} at tick ${r.m.tick}, score ${v(r, 'score')}`);
      else assert.ok(r.m.state === 'running' || r.m.state === 'won', `seed ${seed}: ${r.m.state} at tick ${r.m.tick}`);
      const s = v(r, 'score');
      assert.ok(s >= spec.score[0] && s <= spec.score[1], `seed ${seed}: score ${s} not in ${spec.score}`);
      assert.ok(r.maxThings <= 64);
      render(r.m);
    }
  });

  test(`${cart.name}: never crashes, even with buttons mashed or nobody playing`, () => {
    const MASH = ['left', 'right', 'up', 'down', 'a', 'b', 'start'];
    for (const bot of [idle, () => (m, t) => ({ [MASH[Math.floor(t / 7) % 7]]: true, [MASH[(t * 5) % 6]]: t % 3 === 0 })]) {
      const r = play(cart, 3000, { bot, seed: 9 });
      assert.notEqual(r.m.state, 'error', r.m.error && r.m.error.message);
    }
  });

  cart.tweaks.forEach((tw, i) => {
    test(`${cart.name}: tweak "${tw.text}" changes the game`, () => {
      const at = locateTweak(cart.code, tw);
      assert.ok(at, 'tweak points at a real number');
      parse(applyTweak(cart.code, tw));
      spec.tweaks[i](cart);
    });
  });
}
