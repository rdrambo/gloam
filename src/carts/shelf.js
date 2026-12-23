// My carts: the games a kid has saved on this device, kept in local storage.
import { compact } from '../editor/cartedit.js';

export const SHELF_KEY = 'gloam:shelf';
export const SHELF_SIZE = 50;

export function readShelf(storage) {
  try {
    const list = JSON.parse(storage.get(SHELF_KEY) || '[]');
    return Array.isArray(list) ? list.filter((e) => e && e.cart && typeof e.cart.code === 'string') : [];
  } catch {
    return [];
  }
}

function write(storage, list) { storage.set(SHELF_KEY, JSON.stringify(list)); }

// Saves a cart by name, replacing an older one with the same name. Newest first.
export function putOnShelf(storage, cart, when = Date.now()) {
  const c = compact(cart);
  const list = readShelf(storage).filter((e) => e.cart.name !== c.name);
  list.unshift({ cart: c, saved: when });
  list.length = Math.min(list.length, SHELF_SIZE);
  write(storage, list);
  return list;
}

export function takeOffShelf(storage, name) {
  const list = readShelf(storage).filter((e) => e.cart.name !== name);
  write(storage, list);
  return list;
}
