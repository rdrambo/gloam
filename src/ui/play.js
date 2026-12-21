// The play panel under the big screen: restart, peek at the code, and what to try. Browser only.
import { h } from './dom.js';

export function createPlayPanel(app, root) {
  const about = h('div');
  root.append(
    h('div.row', { style: 'margin-bottom:10px' },
      h('button', { onclick: () => app.run() }, 'Restart'),
      h('button', { onclick: () => app.show('code') }, 'Peek at the code')),
    about,
  );
  function refresh() {
    const c = app.cart;
    about.replaceChildren(h('div.box', {}, h('h2', {}, c.name), h('p.hint', {}, c.about || 'Press Run after you change something. Open "Show me" for little programs to copy.')));
  }
  app.on('cart', refresh);
}
