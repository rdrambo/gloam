import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Machine } from '../src/machine/machine.js';

const html = fs.readFileSync('manual.html', 'utf8');
const unescape = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const blocks = [...html.matchAll(/<pre class="([^"]*)">([\s\S]*?)<\/pre>/g)].map((m) => ({ cls: m[1], code: unescape(m[2]) + '\n' }));

test('the manual has five lessons and three type-in listings', () => {
  assert.equal(blocks.filter((b) => !b.cls.includes('listing')).length, 5);
  assert.equal(blocks.filter((b) => b.cls.includes('listing')).length, 3);
});

for (const [i, b] of blocks.entries()) {
  const name = b.cls.includes('listing') ? `listing "${b.code.split('\n')[0].replace('# ', '')}"` : `lesson ${i + 1}`;
  test(`manual ${name} runs exactly as printed`, () => {
    for (const mash of [false, true]) {
      const m = new Machine({ gloam: 1, name, code: b.code }, { seed: 5 });
      for (let t = 0; t < 900 && m.state === 'running'; t++) {
        m.setButtons(mash ? { left: t % 40 < 20, right: t % 40 >= 20, up: t % 30 < 15, down: t % 30 >= 15, a: t % 3 === 0 } : {});
        m.step();
      }
      assert.notEqual(m.state, 'error', m.error && m.error.message);
    }
  });
}

test('every listing line fits the printed page (64 letters or fewer)', () => {
  for (const b of blocks) for (const line of b.code.split('\n')) assert.ok(line.length <= 64, line);
});
