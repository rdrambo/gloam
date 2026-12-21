// The play panel under the big screen: restart, peek at the code, high scores and things to try. Browser only.
import { h } from './dom.js';
import { readScores } from '../machine/scores.js';
import { locateTweak } from '../editor/tweaks.js';

export function createPlayPanel(app, root) {
  const about = h('div');
  const scores = h('div');
  const tweaks = h('div');
  root.append(
    h('div.row', { style: 'margin-bottom:10px' },
      h('button', { onclick: () => app.run() }, 'Restart'),
      h('button', { onclick: () => app.show('code') }, 'Peek at the code'),
      h('a.button', { href: 'manual.html', target: '_blank' }, 'Read the manual')),
    about, scores, tweaks,
  );

  function refresh() {
    const c = app.cart;
    about.replaceChildren(h('div.box', {},
      h('h2', {}, c.name),
      h('p', {}, c.about || 'Press Run after you change something. Open "Show me" for little programs to copy.'),
      c.controls ? h('p.hint', {}, c.controls) : '',
      app.attracting ? h('p.hint', {}, 'Press any button to play.') : ''));
    showScores();
    const list = (c.tweaks || []).map((tw) => {
      const at = locateTweak(c.code, tw);
      return h('li', {},
        h('span', {}, `${tw.text}: change ${tw.from} to ${tw.to}. `),
        at ? h('button.small', { onclick: () => app.focusRange(at.line, at.start, at.end) }, 'Show me where') : '');
    });
    tweaks.replaceChildren(list.length ? h('div.box', {}, h('h3', {}, 'Try changing'), h('ul.tweaks', {}, ...list),
      h('p.hint', {}, 'Change the number, then press Run.')) : '');
  }

  function showScores() {
    const table = readScores(app.storage, app.cart.name);
    scores.replaceChildren(table.length ? h('div.box', {}, h('h3', {}, 'High scores'),
      h('ol.scores', {}, ...table.map((n) => h('li', {}, String(n))))) : '');
  }

  app.on('cart', refresh);
  app.on('run', (m) => { if (m && m.state !== 'running') showScores(); else refresh(); });
}
