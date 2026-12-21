// The show me cards: pick a verb, watch a 10-second preview, see the code, add it to yours. Browser only.
import { h } from './dom.js';
import { CARDS, VERBS, cardCart, cardCode, tryNumber, demoButtons, insertCard } from '../cards/cards.js';
import { highlightHtml, escapeHtml } from '../editor/highlight.js';
import { Machine } from '../machine/machine.js';
import { render, createBuffer } from '../render/raster.js';
import { createScreen } from '../render/canvas.js';

const PREVIEW_TICKS = 300; // 10 seconds, then it starts again

export function createCardsPanel(app, root) {
  let verb = VERBS[0];
  let card = CARDS[0];
  let preview = null, previewScreen = null, tick = 0, timer = 0;
  const buf = createBuffer();

  const verbs = h('div.verbs');
  const detail = h('div.carddetail');
  const cardlist = h('div.cardlist');
  root.append(h('h2', {}, 'Show me'), h('p.hint', {}, 'Little programs that work. Watch one, then add it to your code and change the glowing number.'), verbs, detail, cardlist);

  function refresh() {
    verbs.replaceChildren(...VERBS.map((v) => h(`button${v === verb ? '.on' : ''}`, { onclick: () => { verb = v; card = CARDS.find((c) => c.verb === v); refresh(); } }, v)));
    cardlist.replaceChildren(...CARDS.filter((c) => c.verb === verb).map((c) => h(`button${c === card ? '.on' : ''}`, { onclick: () => { card = c; refresh(); } }, c.title, h('small', {}, c.verb))));
    showCard();
  }

  function codeHtml(c) {
    const n = tryNumber(c);
    const code = cardCode(c);
    const lines = highlightHtml(code).split('\n');
    const src = code.split('\n')[n.line - 1];
    const one = (s) => highlightHtml(s).replace(/\n$/, '').replace(/^<span class="ln[^"]*">|<\/span>$/g, '');
    lines[n.line - 1] = `<span class="ln">${one(src.slice(0, n.start))}<span class="try">${escapeHtml(n.value)}</span>${one(src.slice(n.end))}</span>`;
    return lines.join('\n');
  }

  function showCard() {
    const canvas = h('canvas', { 'aria-label': 'Preview' });
    detail.replaceChildren(
      h('div.cardtop', {},
        h('div', {}, canvas, h('p.hint', {}, 'Preview: the buttons press themselves.')),
        h('div', {},
          h('h2', {}, card.title),
          h('p.trytext', {}, '\u2605 Try changing the glowing number. ', card.try),
          h('div.row', {},
            h('button.go', { onclick: add }, 'Add to my code'),
            h('button', { onclick: playAlone }, 'Play it on the big screen')))),
      h('pre', { html: codeHtml(card) }),
    );
    previewScreen = createScreen(canvas);
    startPreview();
  }

  function startPreview() {
    preview = new Machine(cardCart(card), { seed: 7 });
    tick = 0;
  }

  function loop() {
    if (document.body.dataset.tab !== 'cards' || !preview) { timer = 0; return; }
    preview.setButtons(demoButtons(card.demo, tick));
    preview.step();
    if (preview.state === 'over' || preview.state === 'won') preview.setButtons({});
    tick++;
    if (tick >= PREVIEW_TICKS) startPreview();
    previewScreen.draw(render(preview, buf));
    timer = setTimeout(loop, 1000 / 30);
  }

  function add() {
    const before = app.cart.code;
    app.edit((c) => { c.code = insertCard(c.code, card); }, { live: false });
    // point at the glowing number in its new home
    const n = tryNumber(card);
    const offset = insertCard(before, card).split('\n').length - cardCode(card).split('\n').length;
    app.focusRange(offset + n.line, n.start, n.end);
  }

  function playAlone() {
    if (app.dirty && !confirm('This puts the card on the workbench in place of your game. Your game will be replaced. Go on?')) return;
    app.load({ ...cardCart(card), name: card.title });
    app.show('play');
  }

  app.on('tab', (t) => { if (t === 'cards') { refresh(); if (!timer) loop(); } });
}
