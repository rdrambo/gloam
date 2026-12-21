// The manual page: draws the sprite art and makes "Play it now" links. Browser only.
import { GAMES } from '../../games/index.js';
import { drawRows } from './dom.js';
import { cartToLink } from '../carts/link.js';

for (const c of document.querySelectorAll('canvas[data-sprite]')) {
  const [id, name] = c.dataset.sprite.split(':');
  const game = GAMES.find((g) => g.id === id);
  const rows = game && game.sprites[name];
  if (!rows) continue;
  drawRows(c.getContext('2d'), rows, 0, 0, c.width / 16, 16);
}

for (const a of document.querySelectorAll('a.playlink')) {
  const pre = document.querySelector(`#${a.dataset.listing} pre.listing`);
  const name = document.querySelector(`#${a.dataset.listing} h3`).textContent;
  cartToLink({ gloam: 1, name, code: pre.textContent + '\n' }, new URL('index.html', location.href).href).then((link) => { a.href = link; });
}
