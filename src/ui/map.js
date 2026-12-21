// The map editor: paint tiles, and place spawn points (they become "spawn" lines in "when start"). Browser only.
import { h, thumb, drawRows, onStroke } from './dom.js';
import { PALETTE, kindColor } from '../machine/palette.js';
import { paint, fillMap, border, findSpawns, addSpawn, moveSpawn, removeLine } from '../editor/mapedit.js';
import { cleanName, nameProblem, nextTileChar } from '../editor/cartedit.js';
import { blank } from '../editor/pixels.js';

const SCALE = 4; // canvas pixels per screen pixel

export function createMapEditor(app, root) {
  let tile = null; // tile char to paint, '.' to erase
  let tool = 'paint'; // paint | fill | spawn
  let dragging = null; // spawn being moved
  let hover = null;

  const canvas = h('canvas.mapcanvas', { width: 192 * SCALE, height: 128 * SCALE });
  const ctx = canvas.getContext('2d');
  const tilebar = h('div.tilebar');
  const kindIn = h('input', { value: 'hero', 'aria-label': 'Thing to spawn', style: 'width:8em', spellcheck: false });
  const where = h('span.hint');
  const note = h('p.hint');
  const toolBtns = {
    paint: h('button', { onclick: () => setTool('paint') }, 'Paint'),
    fill: h('button', { onclick: () => setTool('fill') }, 'Fill'),
    spawn: h('button', { onclick: () => setTool('spawn') }, 'Spawn point'),
  };

  root.append(
    h('div.row', { style: 'margin-bottom:8px' }, h('h2', { style: 'margin:0' }, 'Map'), where),
    canvas,
    h('div.row.tools', {}, toolBtns.paint, toolBtns.fill, toolBtns.spawn,
      h('button', { onclick: () => tile && tile !== '.' && app.edit((c) => { c.map = border(c.map, tile); }) }, 'Wall round the edge'),
      h('button.danger', { onclick: () => confirm('Clear the whole map?') && app.edit((c) => { c.map = c.map.map((r) => '.'.repeat(r.length)); }) }, 'Clear map')),
    h('div', { id: 'spawnRow', class: 'row' }, h('span.hint', {}, 'Thing to place:'), kindIn, h('span.hint', {}, 'Click the map to add it. Drag one to move it. Right-click (or long press) to take it away.')),
    h('h3', {}, 'Tiles'),
    tilebar,
    note,
  );
  const spawnRow = root.querySelector('#spawnRow');

  function setTool(t) { tool = t; refresh(); }

  function refresh() {
    const tiles = app.cart.tiles;
    if (tile !== '.' && !(tile in tiles)) tile = Object.keys(tiles)[0] || '.';
    tilebar.replaceChildren(
      ...Object.keys(tiles).map((ch) => h(`button${ch === tile && tool !== 'spawn' ? '.on' : ''}`, { title: `tile ${ch}${app.cart.solid.includes(ch) ? ' (solid)' : ''}`, onclick: () => { tile = ch; if (tool === 'spawn') tool = 'paint'; refresh(); } }, thumb(tiles[ch], 8, 4))),
      h(`button${tile === '.' && tool !== 'spawn' ? '.on' : ''}`, { title: 'eraser', onclick: () => { tile = '.'; if (tool === 'spawn') tool = 'paint'; refresh(); } }, h('span', { style: 'display:inline-block;width:32px;line-height:32px' }, 'erase')),
      h('button', { onclick: newTile, title: 'Draw a new tile' }, h('span', { style: 'display:inline-block;width:32px;line-height:32px' }, '+ new')),
    );
    for (const [k, b] of Object.entries(toolBtns)) b.classList.toggle('on', k === tool);
    spawnRow.style.display = tool === 'spawn' ? '' : 'none';
    note.textContent = Object.keys(tiles).length
      ? 'Solid tiles (set on the Sprites tab) stop things that "move". Spawn points are spawn lines in your code: look in "when start".'
      : 'Make a tile first: press "+ new", draw it, then come back and paint.';
    draw();
  }

  function newTile() {
    const ch = nextTileChar(app.cart.tiles);
    if (!ch) return;
    app.edit((c) => { c.tiles[ch] = blank(8); });
    tile = ch;
    app.pictures.open('tiles', ch);
  }

  function draw() {
    const c = app.cart;
    const bg = 1;
    ctx.fillStyle = PALETTE[bg];
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    for (let ty = 0; ty < 16; ty++) for (let tx = 0; tx < 24; tx++) {
      const ch = c.map[ty][tx];
      if (c.tiles[ch]) drawRows(ctx, c.tiles[ch], tx * 8 * SCALE, ty * 8 * SCALE, SCALE, 8);
    }
    ctx.strokeStyle = '#ffffff12';
    for (let x = 1; x < 24; x++) { ctx.beginPath(); ctx.moveTo(x * 32, 0); ctx.lineTo(x * 32, canvas.height); ctx.stroke(); }
    for (let y = 1; y < 16; y++) { ctx.beginPath(); ctx.moveTo(0, y * 32); ctx.lineTo(canvas.width, y * 32); ctx.stroke(); }
    for (const s of findSpawns(c.code)) {
      const x = s.x * SCALE, y = s.y * SCALE;
      if (c.sprites[s.kind]) drawRows(ctx, c.sprites[s.kind], x, y, SCALE, 16);
      else {
        ctx.fillStyle = PALETTE[kindColor(s.kind)];
        ctx.globalAlpha = 0.75; ctx.fillRect(x, y, 16 * SCALE, 16 * SCALE); ctx.globalAlpha = 1;
      }
      ctx.strokeStyle = dragging && dragging.line === s.line ? '#ffd36b' : '#f2efe6';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 1, y + 1, 16 * SCALE - 2, 16 * SCALE - 2);
      ctx.lineWidth = 1;
      ctx.fillStyle = '#0b0a14';
      ctx.fillRect(x, y - 16, Math.max(40, s.kind.length * 9 + 8), 16);
      ctx.fillStyle = '#f2efe6';
      ctx.font = '12px monospace';
      ctx.fillText(s.kind, x + 4, y - 4);
    }
    if (hover && tool !== 'spawn') {
      ctx.strokeStyle = '#ffd36b';
      ctx.strokeRect(hover.tx * 32 + 0.5, hover.ty * 32 + 0.5, 31, 31);
    }
  }

  const spawnAt = (sx, sy) => findSpawns(app.cart.code).reverse().find((s) => sx >= s.x && sx < s.x + 16 && sy >= s.y && sy < s.y + 16);

  let snapped = false;
  onStroke(canvas, (x, y, first, e) => {
    const sx = x / SCALE, sy = y / SCALE;
    const tx = Math.floor(sx / 8), ty = Math.floor(sy / 8);
    if (first) snapped = false;
    if (tool === 'spawn') {
      if (first) {
        const hit = spawnAt(sx, sy);
        if (hit && (e.buttons === 2)) { app.edit((c) => { c.code = removeLine(c.code, hit.line); }, { live: false }); return; }
        if (hit) { dragging = { ...hit, ox: sx - hit.x, oy: sy - hit.y }; holdTimer(hit); return; }
        const kind = cleanName(kindIn.value) || 'hero';
        const prob = nameProblem(kind);
        if (prob) { note.textContent = prob; return; }
        app.edit((c) => { c.code = addSpawn(c.code, kind, Math.max(0, Math.min(176, sx - 8)), Math.max(0, Math.min(112, sy - 8))); }, { live: false });
        return;
      }
      if (dragging) {
        clearTimeout(pressTimer);
        const nx = Math.max(-8, Math.min(184, Math.round(sx - dragging.ox))), ny = Math.max(-8, Math.min(120, Math.round(sy - dragging.oy)));
        app.edit((c) => { c.code = moveSpawn(c.code, dragging.line, nx, ny); }, { live: false, quiet: true, undo: !snapped });
        snapped = true;
        draw();
      }
      return;
    }
    if (!tile) return;
    const ch = e && e.buttons === 2 ? '.' : tile;
    if (tool === 'fill') { if (first) app.edit((c) => { c.map = fillMap(c.map, tx, ty, ch); }); return; }
    if ((app.cart.map[ty] || '')[tx] === ch) return;
    app.edit((c) => { c.map = paint(c.map, tx, ty, ch); }, { quiet: true, undo: !snapped });
    snapped = true;
    draw();
  }, () => { clearTimeout(pressTimer); if (dragging) { dragging = null; app.edit(() => {}, { undo: false, live: false }); } else refresh(); });

  // long press on a spawn point (phones) takes it away
  let pressTimer = 0;
  function holdTimer(hit) {
    clearTimeout(pressTimer);
    pressTimer = setTimeout(() => {
      if (dragging && dragging.line === hit.line && confirm(`Take away this ${hit.kind}?`)) {
        dragging = null;
        app.edit((c) => { c.code = removeLine(c.code, hit.line); }, { live: false });
      }
    }, 700);
  }

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    const sx = Math.floor(((e.clientX - r.left) / r.width) * 192), sy = Math.floor(((e.clientY - r.top) / r.height) * 128);
    hover = { tx: Math.floor(sx / 8), ty: Math.floor(sy / 8) };
    where.textContent = `x ${sx}, y ${sy}`;
    if (!dragging) draw();
  });
  canvas.addEventListener('pointerleave', () => { hover = null; where.textContent = ''; draw(); });

  app.on('cart', () => { if (document.body.dataset.tab === 'map') refresh(); });
  app.on('tab', (t) => { if (t === 'map') refresh(); });
}
