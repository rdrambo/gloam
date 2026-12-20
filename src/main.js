// The phase 2 player page: pick an example, play it, edit its code in a plain text box.
// Real editors (code, sprite, map, sound) come in phase 3.
import { Machine } from './machine/machine.js';
import { render, createBuffer } from './render/raster.js';
import { createScreen } from './render/canvas.js';
import { createAudio } from './sound/audio.js';
import { createInput } from './input/input.js';
import { TICKS_PER_SECOND } from './machine/palette.js';

const $ = (s) => document.querySelector(s);
const screen = createScreen($('#screen'));
const audio = createAudio();
const input = createInput({ touchRoot: $('#pad'), onFirstInput: () => audio.unlock() });
const buf = createBuffer();
const storage = {
  get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
};

let cart = null;
let machine = null;
let lastState = null;

function start(newCart) {
  cart = newCart;
  audio.stopMusic();
  machine = new Machine(cart, { storage, seed: (Math.random() * 2 ** 31) | 0 });
  $('#code').value = cart.code;
  $('#title').textContent = cart.name;
  showStatus();
}

function showStatus() {
  const el = $('#status');
  if (machine.state === 'error') { el.textContent = machine.error.message; el.className = 'error'; }
  else if (machine.warnings.includes('too-many')) { el.textContent = 'Heads up: this game tried to have more than 64 things at once.'; el.className = 'warn'; }
  else { el.textContent = ''; el.className = ''; }
  lastState = machine.state;
}

async function loadExample(file, name) {
  const raw = await (await fetch(`examples/${file}`)).text();
  return file.endsWith('.json') ? JSON.parse(raw) : { gloam: 1, name, code: raw };
}

async function init() {
  const list = await (await fetch('examples/index.json')).json();
  const pick = $('#pick');
  for (const e of list) {
    const o = document.createElement('option');
    o.value = e.file; o.textContent = e.name;
    pick.append(o);
  }
  pick.addEventListener('change', async () => {
    const e = list.find((x) => x.file === pick.value);
    start(await loadExample(e.file, e.name));
    $('#screen').focus();
  });
  $('#run').addEventListener('click', () => {
    audio.unlock();
    start({ ...cart, code: $('#code').value });
    $('#screen').focus();
  });
  start(await loadExample(list[0].file, list[0].name));
  requestAnimationFrame(frame);
}

// Fixed 30 ticks a second, whatever the screen's refresh rate.
let acc = 0, prev = performance.now();
const TICK_MS = 1000 / TICKS_PER_SECOND;
function frame(now) {
  acc += Math.min(250, now - prev);
  prev = now;
  while (acc >= TICK_MS) {
    machine.setButtons(input.read());
    machine.step();
    for (const o of machine.out) {
      if (o.type === 'sound') audio.sound(o.def);
      if (o.type === 'music') audio.music(o.def);
      if (o.type === 'stopmusic') audio.stopMusic();
    }
    if (machine.state !== lastState || machine.warnings.length) showStatus();
    acc -= TICK_MS;
  }
  screen.draw(render(machine, buf));
  requestAnimationFrame(frame);
}

init().catch((e) => {
  $('#status').textContent = `Couldn't load the examples (${e.message}). Open this page through a web server, not as a file.`;
  $('#status').className = 'error';
});
