// The Carts tab: save to My carts, share as a link or a picture, open a picture. Browser only.
import { h } from './dom.js';
import { readShelf, putOnShelf, takeOffShelf } from '../carts/shelf.js';
import { cartToLink } from '../carts/link.js';
import { cartToPicture, pictureToCart } from '../carts/picture.js';
import { cleanName } from '../editor/cartedit.js';

export function createCartsPanel(app, root) {
  const note = h('p.hint', { role: 'status' });
  const shelf = h('div');
  const picker = h('input', { type: 'file', accept: 'image/png', style: 'display:none', onchange: () => { if (picker.files[0]) openPicture(app, picker.files[0], say); picker.value = ''; } });

  function say(text, bad = false) { note.textContent = text; note.className = bad ? 'hint bad' : 'hint'; }

  root.append(
    h('div.box', {},
      h('h2', {}, 'This cart'),
      h('div.row', {},
        h('button.go', { onclick: () => { putOnShelf(app.storage, app.cart); say(`Saved "${app.cart.name}" to My carts.`); list(); } }, 'Save to My carts'),
        h('button', { onclick: () => shareLink(app.cart, say) }, 'Copy a link'),
        h('button', { onclick: () => savePicture(app.cart, say) }, 'Save as a picture'),
        h('button', { onclick: () => picker.click() }, 'Open a picture')),
      note, picker,
      h('p.hint', {}, 'A link opens the game ready to play. A picture cart is a PNG with the game hidden inside: drop it on the game screen to load it.')),
    shelf,
  );

  function list() {
    const carts = readShelf(app.storage);
    shelf.replaceChildren(h('div.box', {}, h('h2', {}, 'My carts'),
      carts.length ? h('ul.shelf', {}, ...carts.map((e) => h('li', {},
        h('span.name', {}, e.cart.name),
        h('span.when', {}, new Date(e.saved).toLocaleDateString()),
        h('button.small', { onclick: () => openFromShelf(e.cart) }, 'Open'),
        h('button.small', { onclick: () => shareLink(e.cart, say) }, 'Link'),
        h('button.small', { onclick: () => savePicture(e.cart, say) }, 'Picture'),
        h('button.small', { onclick: () => { if (confirm(`Take "${e.cart.name}" off the shelf?`)) { takeOffShelf(app.storage, e.cart.name); list(); } } }, 'Remove'))))
        : h('p.hint', {}, 'Nothing here yet. Make something, then press "Save to My carts".')));
  }

  function openFromShelf(cart) {
    if (app.dirty && !confirm(`Open "${cart.name}"? Your changes to "${app.cart.name}" will be replaced.`)) return;
    app.load(cart);
    app.show('play');
  }

  app.on('tab', (t) => { if (t === 'carts') list(); });
  list();
}

async function shareLink(cart, say) {
  const link = await cartToLink(cart, location.href);
  try {
    await navigator.clipboard.writeText(link);
    say(`Link copied. Paste it to share "${cart.name}". It's ${link.length} letters long.`);
  } catch {
    prompt('Copy this link:', link);
  }
}

async function savePicture(cart, say) {
  try {
    const png = await cartToPicture(cart);
    const a = h('a', { href: URL.createObjectURL(new Blob([png], { type: 'image/png' })), download: `${cleanName(cart.name) || 'game'}.png` });
    document.body.append(a);
    a.click();
    a.remove();
    say(`Saved "${cart.name}" as a picture. Look in your downloads.`);
  } catch (e) {
    say(e.friendly || "Couldn't make the picture.", true);
  }
}

// Used by the Carts tab and by dropping a file on the screen.
export async function openPicture(app, file, say = (t) => alert(t)) {
  try {
    const cart = await pictureToCart(new Uint8Array(await file.arrayBuffer()));
    if (app.dirty && !confirm(`Open "${cart.name}"? Your changes to "${app.cart.name}" will be replaced.`)) return;
    app.load(cart);
    app.show('play');
  } catch (e) {
    say(e.friendly || "That picture isn't a GLOAM cart.", true);
  }
}
