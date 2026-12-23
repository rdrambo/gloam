// The sound editor: pick a voice, tap out notes, name the effect. Browser only.
import { h } from './dom.js';
import { KEYBOARD, VOICES, addNote, addRest, undoNote, holdLast, soundProblem } from '../editor/notes.js';
import { BUILTIN_SOUNDS } from '../machine/sounds.js';
import { cleanName, nameProblem, freeName } from '../editor/cartedit.js';

const VOICE_HINT = { square: 'bright arcade beep', soft: 'round, like a flute', noise: 'hiss, crash, footsteps', wobble: 'shaky and spooky' };

export function createSoundEditor(app, root) {
  let kind = 'sounds'; // or 'music'
  let current = null;

  const list = h('div.list');
  const nameIn = h('input', { 'aria-label': 'Sound name', maxlength: 24, spellcheck: false, style: 'width:10em' });
  const voices = h('div.row.voices');
  const kb = h('div.keyboard');
  const notesIn = h('input.notes', { 'aria-label': 'Notes', spellcheck: false, autocapitalize: 'characters' });
  const msg = h('p.hint');
  const useLine = h('p.hint');
  const kindBtns = { sounds: h('button', { onclick: () => setKind('sounds') }, 'Sound effects'), music: h('button', { onclick: () => setKind('music') }, 'Music') };

  for (const v of VOICES) voices.append(h('button', { 'data-v': v, title: VOICE_HINT[v], onclick: () => change((d) => { d.voice = v; }, true) }, v));
  for (const k of KEYBOARD) {
    kb.append(h(`button${k.includes('#') ? '.sharp' : ''}`, { title: k, onclick: () => tap(k) }, k.includes('#') ? '' : k));
  }

  root.append(
    h('div.row.kinds', { style: 'margin-bottom:8px' }, h('h2', { style: 'margin:0' }, 'Sounds'), kindBtns.sounds, kindBtns.music),
    h('div.editgrid', {},
      h('div', {}, h('button.go', { onclick: newSound, style: 'width:100%;margin-bottom:6px' }, '+ New'), list),
      h('div', {},
        h('div.row', {}, h('span.hint', {}, 'Name'), nameIn, h('button.go', { onclick: play }, '\u25B6 Play'), h('button.danger', { onclick: del }, 'Delete')),
        h('h3', {}, 'Voice'), voices,
        h('h3', {}, 'Tap notes'), kb,
        h('div.row.tools', {},
          h('button', { onclick: () => change((d) => { d.notes = addRest(d.notes); }) }, 'Rest'),
          h('button', { onclick: () => change((d) => { d.notes = holdLast(d.notes); }) }, 'Longer'),
          h('button', { onclick: () => change((d) => { d.notes = undoNote(d.notes); }) }, 'Take back'),
          h('button', { onclick: () => change((d) => { d.notes = ''; }) }, 'Clear')),
        notesIn, msg, useLine)),
  );

  function setKind(k) { kind = k; current = null; refresh(); }
  const defs = () => (kind === 'sounds' ? app.cart.sounds : app.cart.music);

  function refresh() {
    const d = defs();
    const names = Object.keys(d);
    if (!names.includes(current)) current = names[0] || null;
    list.replaceChildren(...names.map((n) => h(`button${n === current ? '.on' : ''}`, { onclick: () => { current = n; refresh(); } }, n)));
    if (kind === 'sounds') {
      list.append(h('p.hint', {}, 'Built in:'), ...Object.keys(BUILTIN_SOUNDS).map((n) => h('button', { onclick: () => app.audio.sound(BUILTIN_SOUNDS[n]), title: 'tap to hear it' }, `\u25B6 ${n}`)));
    }
    for (const [k, b] of Object.entries(kindBtns)) b.classList.toggle('on', k === kind);
    const def = current ? d[current] : null;
    nameIn.value = current || '';
    for (const b of voices.children) b.classList.toggle('on', !!def && b.dataset.v === def.voice);
    if (document.activeElement !== notesIn) notesIn.value = def ? def.notes : '';
    for (const el of [nameIn, notesIn, ...voices.children, ...kb.children]) el.disabled = !def;
    const prob = def ? soundProblem(def) : '';
    msg.textContent = def ? (prob || `${def.voice}: ${VOICE_HINT[def.voice]}`) : (kind === 'sounds' ? 'Press "+ New" to make a sound effect.' : 'Press "+ New" to make a tune. Music loops until "stop music".');
    msg.className = prob ? 'err' : 'hint';
    useLine.textContent = def ? (kind === 'sounds' ? `Use it in code: play sound "${current}"` : `Use it in code: play music "${current}"`) : '';
  }

  function change(fn, preview = false) {
    if (!current) return;
    const key = current, k = kind;
    app.edit((c) => { fn(c[k][key]); });
    if (preview) play();
  }

  function tap(note) {
    if (!current) newSound();
    change((d) => { d.notes = addNote(d.notes, note); });
    const def = defs()[current];
    app.audio.unlock();
    app.audio.sound({ voice: def.voice, notes: note });
  }

  function play() {
    const def = current && defs()[current];
    if (!def || soundProblem(def)) return;
    app.audio.unlock();
    if (kind === 'sounds') app.audio.sound(def);
    else { app.audio.music(def); setTimeout(() => app.audio.stopMusic(), 8000); }
  }

  function newSound() {
    const taken = [...Object.keys(app.cart.sounds), ...Object.keys(app.cart.music), ...Object.keys(BUILTIN_SOUNDS)];
    const n = freeName(kind === 'sounds' ? 'zap' : 'tune', taken);
    const k = kind;
    app.edit((c) => { c[k][n] = { voice: k === 'sounds' ? 'square' : 'soft', notes: '' }; });
    current = n;
    refresh();
  }

  function del() {
    if (!current || !confirm(`Delete "${current}"?`)) return;
    const key = current, k = kind;
    app.edit((c) => { delete c[k][key]; });
    current = null;
    refresh();
  }

  nameIn.addEventListener('change', () => {
    const n = cleanName(nameIn.value);
    const taken = Object.keys(defs()).filter((x) => x !== current);
    const prob = n === current ? '' : nameProblem(n, [...taken, ...(kind === 'sounds' ? Object.keys(BUILTIN_SOUNDS) : [])]);
    if (prob) { msg.textContent = prob; msg.className = 'err'; nameIn.value = current; return; }
    const old = current, k = kind;
    app.edit((c) => { c[k] = Object.fromEntries(Object.entries(c[k]).map(([key, v]) => [key === old ? n : key, v])); });
    current = n;
    refresh();
  });
  notesIn.addEventListener('change', () => change((d) => { d.notes = notesIn.value.trim(); }));

  app.on('cart', () => { if (document.body.dataset.tab === 'sounds') refresh(); });
  app.on('tab', (t) => {
    if (t !== 'sounds') return;
    refresh();
    const c4 = kb.querySelector('[title=C4]');
    if (c4 && !kb.scrollLeft) kb.scrollLeft = c4.offsetLeft - kb.offsetLeft - 4;
  });
}
