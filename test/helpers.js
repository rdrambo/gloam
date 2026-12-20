import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Machine } from '../src/machine/machine.js';

export const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

export function loadExample(file) {
  const raw = fs.readFileSync(path.join(ROOT, 'examples', file), 'utf8');
  if (file.endsWith('.json')) return JSON.parse(raw);
  return { gloam: 1, name: raw.split('\n')[0].replace(/^#\s*/, ''), code: raw };
}

// Runs a cart for n ticks. script(tick) returns the buttons held on that tick.
export function run(cart, n, script = () => ({}), options = {}) {
  const m = new Machine(cart, options);
  for (let i = 0; i < n; i++) {
    m.setButtons(script(i));
    m.step();
  }
  return m;
}

export function errorOf(code) {
  const m = new Machine(code);
  for (let i = 0; i < 5 && m.state === 'running'; i++) m.step();
  return m.error ? m.error.message : null;
}

export const press = (button, at) => (t) => (t === at ? { [button]: true } : {});
export const hold = (button) => () => ({ [button]: true });
