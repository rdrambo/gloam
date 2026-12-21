// The GLOAM app: one cart on the workbench, a game screen, and the editors. Browser only; logic lives in modules Node tests.
import { Machine } from './machine/machine.js';
import { render, createBuffer } from './render/raster.js';
import { createScreen } from './render/canvas.js';
import { createAudio } from './sound/audio.js';
import { createInput } from './input/input.js';
import { TICKS_PER_SECOND } from './machine/palette.js';
import { normalize, compact, blankCart } from './editor/cartedit.js';
import { $, $$, h } from './ui/dom.js';
import { createCodeEditor } from './ui/code.js';
import { createPictureEditor } from './ui/pictures.js';
import { createMapEditor } from './ui/map.js';
import { createSoundEditor } from './ui/sounds.js';
import { createCardsPanel } from './ui/cards.js';
import { createPlayPanel } from './ui/play.js';
import { createCartsPanel, openPicture } from './ui/carts.js';
import { linkToCart } from './carts/link.js';
import { createAttract, pressedNow } from './player/attract.js';
import { GAMES } from '../games/index.js';
import { BOTS } from '../games/bots.js';

const WORKBENCH = 'gloam:workbench';
const storage = {
  get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode or full */ } },
};

const screen = createScreen($('#screen'));
const audio = createAudio();
const input = createInput({ touchRoot: $('#pad'), onFirstInput: () => audio.unlock() });
// Every tap or key press may unlock sound: phones need a real touch, and the first one may not count.
for (const ev of ['pointerup', 'touchend', 'keydown']) addEventListener(ev, () => audio.unlock(), { passive: true });
const buf = createBuffer();

let cart = normalize(blankCart());
let machine = null;
let lastState = null;
let dirty = false;
let show = null;      // attract mode, when a launch game is waiting for a player
let heldBefore = {};
let endedFor = 0;     // ticks since the player's game ended
const undo = [];
const listeners = { cart: [], run: [], tab: [] };

const app = {
  get cart() { return cart; },
  get machine() { return machine; },
  audio,
  storage,
  on(ev, fn) { listeners[ev].push(fn); },
  // Change the cart. fn gets a draft to change. live: also update the running game's art and sounds.
  edit(fn, { live = true, quiet = false, undo: snap = true } = {}) {
    if (snap) {
      undo.push(JSON.stringify(cart));
      if (undo.length > 100) undo.shift();
    }
    fn(cart);
    cart = normalize(cart);
    dirty = true;
    save();
    if (live && machine) { machine.cart = { ...machine.cart, ...assetsOf(cart) }; machine.loadAssets(); }
    needsDraw = true;
    if (!quiet) emit('cart');
  },
  setCode(code) {
    if (code === cart.code) return;
    app.edit((c) => { c.code = code; }, { live: false, quiet: true, undo: false });
  },
  undo() {
    if (!undo.length) return;
    cart = JSON.parse(undo.pop());
    save();
    emit('cart');
    if (machine) { machine.cart = { ...machine.cart, ...assetsOf(cart) }; machine.loadAssets(); }
  },
  run() { start(); },
  get attracting() { return Boolean(show); },
  load(newCart, { fresh = true } = {}) {
    cart = normalize(newCart);
    if (fresh) { undo.length = 0; dirty = false; }
    save();
    emit('cart');
    if (canAttract()) startAttract(); else start();
  },
  show(tab) { setTab(tab); },
  get dirty() { return dirty; },
};

function assetsOf(c) {
  const { sprites, tiles, solid, map, sounds, music } = compact(c);
  return { sprites, tiles, solid, map, sounds, music };
}

function emit(ev, ...args) { for (const fn of listeners[ev]) fn(...args); }

function save() { storage.set(WORKBENCH, JSON.stringify(compact(cart))); }

// A launch game that hasn't been changed can play itself while it waits for a player.
function canAttract() {
  const g = GAMES.find((x) => x.id === cart.id);
  return Boolean(g && BOTS[g.id] && g.code === cart.code);
}

function startAttract() {
  audio.stopMusic();
  show = createAttract(compact(cart), BOTS[cart.id], { storage, seed: (Math.random() * 2 ** 31) | 0 });
  machine = show.machine;
  showStatus();
  emit('run', machine);
}

function start() {
  show = null;
  endedFor = 0;
  audio.stopMusic();
  machine = new Machine(compact(cart), { storage, seed: (Math.random() * 2 ** 31) | 0 });
  showStatus();
  emit('run', machine);
}

function showStatus() {
  const el = $('#status');
  if (machine.state === 'error') { el.textContent = machine.error.message; el.className = 'error'; }
  else if (machine.warnings.includes('too-many')) { el.textContent = 'Heads up: this game tried to have more than 64 things at once.'; el.className = 'warn'; }
  else { el.textContent = ''; el.className = ''; }
  lastState = machine.state;
}

// ---------- tabs ----------
function setTab(tab) {
  document.body.dataset.tab = tab;
  for (const b of $$('.tabs button')) b.setAttribute('aria-selected', String(b.dataset.tab === tab));
  emit('tab', tab);
  if (tab === 'play') $('#screen').focus({ preventScroll: true });
}
for (const b of $$('.tabs button')) b.addEventListener('click', () => setTab(b.dataset.tab));

// ---------- header ----------
$('#cartName').addEventListener('change', (e) => app.edit((c) => { c.name = e.target.value.trim() || 'my game'; }, { live: false }));
app.on('cart', () => { $('#cartName').value = cart.name; });
$('#runBtn').addEventListener('click', () => { audio.unlock(); start(); if (innerWidth < 980) setTab('play'); else $('#screen').focus({ preventScroll: true }); });
$('#undoBtn').addEventListener('click', () => app.undo());
addEventListener('keydown', (e) => {
  const inText = e.target && ['TEXTAREA', 'INPUT'].includes(e.target.tagName);
  if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !inText) { e.preventDefault(); app.undo(); }
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); $('#runBtn').click(); }
});

// A link like index.html#cart=... opens that game. Then the address is tidied so a refresh keeps your edits.
async function cartFromLink() {
  if (!location.hash.includes('cart=')) return null;
  try {
    const c = await linkToCart(location.hash);
    history.replaceState(null, '', location.pathname + location.search);
    return c;
  } catch (e) {
    $('#status').textContent = e.friendly || "That link's cart is broken.";
    $('#status').className = 'error';
    return null;
  }
}

// Drop a picture cart on the game screen to load it.
const box = $('.screenbox');
box.addEventListener('dragover', (e) => { e.preventDefault(); box.classList.add('drop'); });
box.addEventListener('dragleave', () => box.classList.remove('drop'));
box.addEventListener('drop', (e) => {
  e.preventDefault();
  box.classList.remove('drop');
  const f = e.dataTransfer.files[0];
  if (f) openPicture(app, f, (t) => { $('#status').textContent = t; $('#status').className = 'error'; });
});

async function fetchJson(url) { return (await fetch(url)).json(); }

async function loadEntry(entry) {
  if (entry.cart) return JSON.parse(JSON.stringify(entry.cart));
  const raw = await (await fetch(entry.path)).text();
  return entry.path.endsWith('.json') ? JSON.parse(raw) : { gloam: 1, name: entry.name, code: raw };
}

async function initPicker() {
  const pick = $('#pick');
  const groups = [];
  const examples = await fetchJson('examples/index.json');
  groups.push({ label: 'Launch games', items: GAMES.map((g) => ({ name: g.name, cart: g })) });
  groups.push({ label: 'Examples', items: examples.map((e) => ({ name: e.name, path: `examples/${e.file}` })) });
  pick.append(h('option', { value: '' }, 'Open...'));
  pick.append(h('option', { value: 'new' }, 'New blank cart'));
  const all = [];
  for (const g of groups) {
    const og = h('optgroup', { label: g.label });
    for (const it of g.items) { og.append(h('option', { value: String(all.length) }, it.name)); all.push(it); }
    pick.append(og);
  }
  pick.addEventListener('change', async () => {
    const v = pick.value;
    pick.value = '';
    if (!v) return;
    const label = v === 'new' ? 'a new blank cart' : all[+v].name;
    if (dirty && !confirm(`Open ${label}? Your changes to "${cart.name}" will be replaced.`)) return;
    app.load(v === 'new' ? blankCart() : await loadEntry(all[+v]));
    setTab(v === 'new' ? 'code' : 'play');
  });
  return all;
}

// ---------- the loop: fixed 30 ticks a second, whatever the screen's refresh rate ----------
let acc = 0, prev = performance.now();
let needsDraw = true;
const TICK_MS = 1000 / TICKS_PER_SECOND;
function frame(now) {
  acc += Math.min(250, now - prev);
  prev = now;
  let ticked = false;
  while (acc >= TICK_MS) {
    const held = input.read();
    const fresh = pressedNow(held, heldBefore);
    heldBefore = held;
    if (show) {
      show.step();
      machine = show.machine;
      if (fresh) { audio.unlock(); start(); }
    } else if (machine) {
      machine.setButtons(held);
      machine.step();
      // a finished launch game goes back to attract mode after a few quiet seconds
      if (machine.state === 'over' || machine.state === 'won') {
        endedFor = fresh ? 0 : endedFor + 1;
        if (endedFor > 5 * TICKS_PER_SECOND && canAttract()) startAttract();
      }
      for (const o of machine.out) {
        if (o.type === 'sound') audio.sound(o.def);
        if (o.type === 'music') audio.music(o.def);
        if (o.type === 'stopmusic') audio.stopMusic();
      }
      if (machine.state !== lastState || machine.warnings.length) { showStatus(); emit('run', machine); }
    }
    acc -= TICK_MS;
    ticked = true;
  }
  // only redraw when something moved: a 120 Hz screen would otherwise draw every frame twice
  if (ticked || needsDraw) {
    needsDraw = false;
    if (show) screen.draw(show.draw(buf));
    else if (machine) screen.draw(render(machine, buf));
  }
  requestAnimationFrame(frame);
}

async function init() {
  createPlayPanel(app, $('#panel-play'));
  createCodeEditor(app, $('#panel-code'));
  createPictureEditor(app, $('#panel-sprites'));
  createMapEditor(app, $('#panel-map'));
  createSoundEditor(app, $('#panel-sounds'));
  createCardsPanel(app, $('#panel-cards'));
  createCartsPanel(app, $('#panel-carts'));
  const entries = await initPicker();
  const saved = storage.get(WORKBENCH);
  let first = null;
  try { first = saved && JSON.parse(saved); } catch { first = null; }
  const linked = await cartFromLink();
  if (linked) { app.load(linked); dirty = false; }
  else if (first) { app.load(first); dirty = true; }
  else app.load(await loadEntry(entries[0]));
  setTab('play');
  requestAnimationFrame(frame);
}

init().catch((e) => {
  $('#status').textContent = `GLOAM couldn't start (${e.message}). Open this page through a web server, not as a file.`;
  $('#status').className = 'error';
});

export { app };
