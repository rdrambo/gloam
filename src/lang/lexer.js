// Turns GLOAM source text into tokens. Words are lower-cased: case never matters.
import { GloamError } from './errors.js';

export const KEYWORDS = new Set((
  'when start every tick ticks seconds button touches leaves screen to do set change by ' +
  'if then else end repeat times while for each spawn at going move toward remove show hide ' +
  'say write in play sound music stop wait game over you win is not and or random count ' +
  'distance abs it other last yes no mod'
).split(' '));

// Words with a built-in meaning that are still read like names.
export const BUTTONS = ['up', 'down', 'left', 'right', 'a', 'b', 'start'];
export const DIRECTIONS = ['up', 'down', 'left', 'right'];

const SYMBOLS = ['<=', '>=', '+', '-', '*', '/', ',', '.', '(', ')', '<', '>', '='];

export function lex(source) {
  const tokens = [];
  const lines = source.replace(/\r\n?/g, '\n').split('\n');
  lines.forEach((text, i) => {
    const line = i + 1;
    let p = 0;
    let any = false;
    while (p < text.length) {
      const ch = text[p];
      if (ch === ' ' || ch === '\t') { p++; continue; }
      if (ch === '#') break;
      any = true;
      if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(text[p + 1] || ''))) {
        let q = p;
        while (q < text.length && /[0-9.]/.test(text[q])) q++;
        const raw = text.slice(p, q);
        if ((raw.match(/\./g) || []).length > 1) {
          throw new GloamError(line, `"${raw}" has too many dots to be a number.`);
        }
        tokens.push({ type: 'num', value: parseFloat(raw), line });
        p = q;
        continue;
      }
      if (ch === '"' || ch === '\u201c' || ch === '\u201d') {
        let q = p + 1;
        while (q < text.length && !['"', '\u201c', '\u201d'].includes(text[q])) q++;
        if (q >= text.length) {
          throw new GloamError(line, 'This text starts with " but never ends. Add a " at the end.');
        }
        tokens.push({ type: 'str', value: text.slice(p + 1, q), line });
        p = q + 1;
        continue;
      }
      if (/[A-Za-z_]/.test(ch)) {
        let q = p;
        while (q < text.length && /[A-Za-z0-9_]/.test(text[q])) q++;
        const word = text.slice(p, q).toLowerCase();
        tokens.push({ type: KEYWORDS.has(word) ? 'kw' : 'name', value: word, line });
        p = q;
        continue;
      }
      if (ch === "'" && text[p + 1] === 's') {
        throw new GloamError(line, `Use a dot to read a value, like hero.x, not hero's x.`);
      }
      const sym = SYMBOLS.find((s) => text.startsWith(s, p));
      if (sym) {
        tokens.push({ type: 'sym', value: sym, line });
        p += sym.length;
        continue;
      }
      throw new GloamError(line, `I don't know what "${ch}" is doing here.`);
    }
    if (any) tokens.push({ type: 'nl', value: '\n', line });
  });
  tokens.push({ type: 'eof', value: '', line: lines.length });
  return tokens;
}
