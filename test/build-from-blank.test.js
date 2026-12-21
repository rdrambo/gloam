// Phase 3 check: a game can be built from a blank cart using only the editors.
// Each step below is what one editor button does.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { blankCart, normalize, compact, nextTileChar } from '../src/editor/cartedit.js';
import * as px from '../src/editor/pixels.js';
import { paint, border, addSpawn, findSpawns } from '../src/editor/mapedit.js';
import { addNote, holdLast, soundProblem } from '../src/editor/notes.js';
import { CARDS, insertCard } from '../src/cards/cards.js';
import { Machine } from '../src/machine/machine.js';
import { render } from '../src/render/raster.js';

const card = (id) => CARDS.find((c) => c.id === id);

test('build a little game from a blank cart with the editors only', () => {
  let cart = blankCart('gem hunt');

  // Sprites tab: draw a hero (a lantern-colored face) and flip a copy for a gem.
  let hero = px.blank();
  hero = px.fill(hero, 0, 0, 15);
  hero = px.setPixel(hero, 4, 5, 0);
  hero = px.setPixel(hero, 11, 5, 0);
  cart.sprites.hero = hero;
  cart.sprites.gem = px.turn(px.fill(px.blank(), 3, 3, 12));

  // Sprites tab, tile mode: a brick tile, marked solid.
  const ch = nextTileChar(cart.tiles);
  cart.tiles[ch] = px.fill(px.blank(8), 0, 0, 3);
  cart.solid += ch;

  // Map tab: wall round the edge plus one block in the middle, and a spawn point for the hero.
  cart.map = border(cart.map, ch);
  cart.map = paint(cart.map, 12, 8, ch);
  cart.code = addSpawn(cart.code, 'hero', 40, 56);

  // Sounds tab: tap out a pickup sound.
  cart.sounds.ding = { voice: 'soft', notes: holdLast(addNote(addNote('', 'C5'), 'G5')) };
  assert.equal(soundProblem(cart.sounds.ding), '');

  // Code tab: add show me cards, then change a word or two like a player would.
  cart.code = insertCard(cart.code, card('walk'));
  cart.code = insertCard(cart.code, card('score'));
  cart.code = cart.code.replace('play sound "coin"', 'play sound "ding"');
  // the walk card brought its own hero; keep the one placed on the map
  cart.code = cart.code.replace('  spawn hero at 88, 56\n', '').replace('  spawn hero at 88, 100\n', '');
  assert.equal(findSpawns(cart.code).filter((s) => s.kind === 'hero').length, 1);

  cart = compact(normalize(cart));
  const m = new Machine(cart, { seed: 3 });
  let scored = false, dinged = false;
  for (let t = 0; t < 900; t++) {
    // a simple player: walk toward the lowest gem
    const h = m.things.find((x) => x.kind === 'hero');
    const g = m.things.filter((x) => x.kind === 'gem').sort((a, b) => b.y - a.y)[0];
    const b = {};
    if (h && g) { if (g.x < h.x - 2) b.left = true; if (g.x > h.x + 2) b.right = true; if (g.y > h.y) b.down = true; if (g.y < h.y) b.up = true; }
    m.setButtons(b);
    m.step();
    if (m.vars.get('score') > 0) scored = true;
    if (m.out.some((o) => o.type === 'sound' && o.name === 'ding')) dinged = true;
  }
  assert.notEqual(m.state, 'error', m.error && m.error.message);
  assert.ok(scored, 'the player scored');
  assert.ok(dinged, 'the cart sound played');

  // solid wall: the hero can never be inside the border
  const h = m.things.find((x) => x.kind === 'hero');
  assert.ok(h.x >= 8 && h.y >= 8 && h.x <= 192 - 24 && h.y <= 128 - 24, `hero stayed inside at ${h.x}, ${h.y}`);

  // the drawn sprite and tiles show up on screen
  const buf = render(m);
  assert.equal(buf[127 * 192 + 100], 3, 'wall tile drawn');
  assert.equal(buf[Math.round(h.y + 1) * 192 + Math.round(h.x + 1)], 15, 'hero sprite drawn');
});
