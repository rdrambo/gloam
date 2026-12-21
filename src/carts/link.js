// Link carts: a whole game packed into the end of a web address, after #cart=
import { compact, normalize } from '../editor/cartedit.js';
import { deflate, inflate, toBase64url, fromBase64url, utf8, fromUtf8 } from './bytes.js';

export const LINK_KEY = 'cart=';

export async function cartToHash(cart) {
  return LINK_KEY + toBase64url(await deflate(utf8(JSON.stringify(compact(cart)))));
}

// base is the page's address without any #. Returns the full link.
export async function cartToLink(cart, base) {
  return String(base).split('#')[0] + '#' + (await cartToHash(cart));
}

// Reads a cart from a link or from just the part after #. Throws a plain-words error if it's broken.
export async function linkToCart(link) {
  const s = String(link);
  const at = s.indexOf(LINK_KEY);
  if (at < 0) throw new CartError("This link doesn't have a GLOAM cart in it.");
  let cart;
  try {
    cart = JSON.parse(fromUtf8(await inflate(fromBase64url(s.slice(at + LINK_KEY.length)))));
  } catch {
    throw new CartError('This cart link is broken. Maybe some of it got cut off when it was copied?');
  }
  return checkCart(cart);
}

export class CartError extends Error {
  constructor(message) { super(message); this.friendly = message; }
}

// Anything that claims to be a cart must at least have a name and some code.
export function checkCart(cart) {
  if (!cart || typeof cart !== 'object' || cart.gloam !== 1 || typeof cart.code !== 'string') {
    throw new CartError("That isn't a GLOAM cart.");
  }
  return compact(normalize(cart));
}
