// The sprite editor: 16 x 16 sprites and 8 x 8 map tiles, the 24 colors, flip, turn and copy. Browser only.
import { h, thumb, drawRows, onStroke } from './dom.js';
import { PALETTE, COLOR_NAMES } from '../machine/palette.js';
import * as px from '../editor/pixels.js';
import { cleanName, nameProblem, freeName, nextTileChar } from '../editor/cartedit.js';

export function createPictureEditor(app, root) {
  let mode = 'sprites'; // or 'tiles'
  let current = null; // name of the sprite / char of the tile
  let color = 6;
  let tool = 'pen';
  const size = () => (mode === 'sprites' ? 16 : 8);
  const store = () => (mode === 'sprites' ? app.cart.sprites : app.cart.tiles);

  const list = h('div.list');
  const canvas = h('canvas.bigpix', { width: 384, height: 384 });
  const ctx = canvas.getContext('2d');
  const nameIn = h('input', { 'aria-label': 'Name', maxlength: 24, spellcheck: false, style: 'width:10em' });
  const solidBox = h('input', { type: 'checkbox' });
  const solidLabel = h('label.hint', {}, solidBox, ' solid (things can\'t walk through it)');
  const note = h('p.hint');
  const modeBtns = { sprites: h('button', { onclick: () => setMode('sprites') }, 'Sprites 16\u00d716'), tiles: h('button', { onclick: () => setMode('tiles') }, 'Map tiles 8\u00d78') };
  const pal = h('div.palette');
  const toolBtns = {
    pen: h('button', { onclick: () => setTool('pen') }, 'Pen'),
    fill: h('button', { onclick: () => setTool('fill') }, 'Fill'),
  };

  PALETTE.forEach((hex, i) => pal.append(h('button', { style: `background:${hex}`, title: `${i} ${COLOR_NAMES[i]}`, 'aria-label': `color ${i} ${COLOR_NAMES[i]}`, onclick: () => setColor(i) })));
  pal.append(h('button.clear', { title: 'see-through', 'aria-label': 'see-through', onclick: () => setColor(-1) }));

  root.append(
    h('div.row', { style: 'margin-bottom:8px' }, h('h2', { style: 'margin:0' }, 'Sprites'), modeBtns.sprites, modeBtns.tiles),
    h('div.editgrid', {},
      h('div', {}, h('button.go', { onclick: newPicture, style: 'width:100%;margin-bottom:6px' }, '+ New'), list),
      h('div', {},
        h('div.row', {}, h('span.hint', {}, 'Name'), nameIn, solidLabel),
        h('div', { style: 'margin-top:8px' }, canvas),
        pal,
        h('div.row.tools', {}, toolBtns.pen, toolBtns.fill,
          h('button', { onclick: () => change(px.flipH), title: 'Flip left-right' }, 'Flip \u2194'),
          h('button', { onclick: () => change(px.flipV), title: 'Flip up-down' }, 'Flip \u2195'),
          h('button', { onclick: () => change(px.turn), title: 'Turn a quarter' }, 'Turn \u21bb'),
          h('button', { onclick: copyPicture }, 'Copy'),
          h('button', { onclick: () => change(() => px.blank(size())) }, 'Clear'),
          h('button.danger', { onclick: deletePicture }, 'Delete')),
        h('div.row.tools', {}, h('span.hint', {}, 'Nudge'),
          h('button', { onclick: () => change((r) => px.shift(r, -1, 0)) }, '\u2190'),
          h('button', { onclick: () => change((r) => px.shift(r, 1, 0)) }, '\u2192'),
          h('button', { onclick: () => change((r) => px.shift(r, 0, -1)) }, '\u2191'),
          h('button', { onclick: () => change((r) => px.shift(r, 0, 1)) }, '\u2193')),
        note)),
  );

  function setMode(m) { mode = m; current = null; refresh(); }
  function setTool(t) { tool = t; refreshTools(); }
  function setColor(c) { color = c; refreshTools(); }

  function refreshTools() {
    [...pal.children].forEach((b, i) => b.classList.toggle('on', (i === 24 ? -1 : i) === color));
    for (const [k, b] of Object.entries(toolBtns)) b.classList.toggle('on', k === tool);
    for (const [k, b] of Object.entries(modeBtns)) b.classList.toggle('on', k === mode);
  }

  function refresh() {
    const s = store();
    const names = Object.keys(s);
    if (!names.includes(current)) current = names[0] || null;
    list.replaceChildren(...names.map((n) => h(`button${n === current ? '.on' : ''}`, { onclick: () => { current = n; refresh(); } }, thumb(s[n], size(), mode === 'sprites' ? 2 : 4), n)));
    if (!names.length) list.append(h('p.hint', {}, mode === 'sprites' ? 'No sprites yet. A sprite named like a thing (hero) is how that thing looks.' : 'No tiles yet. Tiles are painted on the map.'));
    nameIn.value = current || '';
    nameIn.disabled = !current;
    solidLabel.style.display = mode === 'tiles' && current ? '' : 'none';
    solidBox.checked = !!current && app.cart.solid.includes(current);
    note.textContent = mode === 'sprites'
      ? 'A thing shows the sprite with its kind name: draw "ghost" and every ghost wears it. Change a thing\'s look with set it.look to "ghost2".'
      : 'Tiles have a one-letter name. Paint them on the Map tab.';
    refreshTools();
    draw();
  }

  function draw() {
    const n = size(), cell = canvas.width / n;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      ctx.fillStyle = (x + y) % 2 ? '#1b1a33' : '#22213f';
      ctx.fillRect(x * cell, y * cell, cell, cell);
    }
    if (!current) return;
    drawRows(ctx, store()[current], 0, 0, cell, n);
    ctx.strokeStyle = '#0b0a1455';
    for (let i = 1; i < n; i++) {
      ctx.beginPath(); ctx.moveTo(i * cell, 0); ctx.lineTo(i * cell, canvas.height); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i * cell); ctx.lineTo(canvas.width, i * cell); ctx.stroke();
    }
    if (n === 16) { // centre guides
      ctx.strokeStyle = '#ffd36b33';
      ctx.beginPath(); ctx.moveTo(canvas.width / 2, 0); ctx.lineTo(canvas.width / 2, canvas.height); ctx.moveTo(0, canvas.height / 2); ctx.lineTo(canvas.width, canvas.height / 2); ctx.stroke();
    }
  }

  // Every change goes through app.edit so Undo works and the running game updates.
  function change(fn) {
    if (!current) return;
    const key = current;
    app.edit((c) => {
      const s = mode === 'sprites' ? c.sprites : c.tiles;
      s[key] = fn(s[key]);
    });
  }

  let snapped = false; // one stroke is one undo step
  onStroke(canvas, (x, y, first, e) => {
    if (first) snapped = false;
    if (!current) { newPicture(); if (!current) return; }
    const n = size(), cell = canvas.width / n;
    const cx = Math.floor(x / cell), cy = Math.floor(y / cell);
    const paintColor = e && e.buttons === 2 ? -1 : color;
    const key = current, sprites = mode === 'sprites';
    if (tool === 'fill') { if (first) change((r) => px.fill(r, cx, cy, paintColor)); return; }
    if (px.getPixel(store()[key], cx, cy) === paintColor) return;
    app.edit((c) => { const s = sprites ? c.sprites : c.tiles; s[key] = px.setPixel(s[key], cx, cy, paintColor); }, { undo: !snapped, quiet: true });
    snapped = true;
    draw();
  }, () => refresh());
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  nameIn.addEventListener('change', () => {
    if (!current) return;
    if (mode === 'tiles') {
      const ch = nameIn.value.trim().slice(-1);
      if (!ch || ch === '.' || ch === ' ' || (ch !== current && ch in app.cart.tiles)) { nameIn.value = current; note.textContent = 'A tile name is one letter or number that no other tile has.'; return; }
      const old = current;
      app.edit((c) => {
        c.tiles[ch] = c.tiles[old]; delete c.tiles[old];
        c.map = c.map.map((r) => r.split(old).join(ch));
        c.solid = c.solid.split(old).join(ch);
      });
      current = ch;
    } else {
      const n = cleanName(nameIn.value);
      const prob = n === current ? '' : nameProblem(n, Object.keys(app.cart.sprites));
      if (prob) { note.textContent = prob; note.className = 'err'; nameIn.value = current; return; }
      const old = current;
      app.edit((c) => { c.sprites = Object.fromEntries(Object.entries(c.sprites).map(([k, v]) => [k === old ? n : k, v])); });
      current = n;
    }
    note.className = 'hint';
    refresh();
  });

  solidBox.addEventListener('change', () => {
    const ch = current;
    app.edit((c) => { c.solid = solidBox.checked ? c.solid + ch : c.solid.split(ch).join(''); });
  });

  function newPicture() {
    if (mode === 'sprites') {
      const n = freeName(Object.keys(app.cart.sprites).length ? 'sprite' : 'hero', Object.keys(app.cart.sprites));
      app.edit((c) => { c.sprites[n] = px.blank(16); });
      current = n;
    } else {
      const ch = nextTileChar(app.cart.tiles);
      if (!ch) { note.textContent = 'That\'s every tile name used up.'; return; }
      app.edit((c) => { c.tiles[ch] = px.blank(8); });
      current = ch;
    }
    refresh();
  }

  function copyPicture() {
    if (!current) return;
    const src = store()[current];
    if (mode === 'sprites') {
      const n = freeName(current.replace(/\d+$/, '') + '2', Object.keys(app.cart.sprites));
      app.edit((c) => { c.sprites[n] = src.slice(); });
      current = n;
    } else {
      const ch = nextTileChar(app.cart.tiles);
      if (!ch) return;
      app.edit((c) => { c.tiles[ch] = src.slice(); });
      current = ch;
    }
    refresh();
  }

  function deletePicture() {
    if (!current || !confirm(`Delete "${current}"?`)) return;
    const key = current;
    app.edit((c) => {
      if (mode === 'sprites') delete c.sprites[key];
      else { delete c.tiles[key]; c.map = c.map.map((r) => r.split(key).join('.')); c.solid = c.solid.split(key).join(''); }
    });
    current = null;
    refresh();
  }

  app.pictures = { open(m, name) { mode = m; current = name; app.show('sprites'); refresh(); } };
  app.on('cart', refresh);
  app.on('tab', (t) => { if (t === 'sprites') refresh(); });
}
