// Splits GLOAM code into colored pieces for the code editor. Never throws: half-typed code still colors.
import { KEYWORDS } from '../lang/lexer.js';

const EVENT_WORDS = new Set(['when', 'every', 'to', 'end', 'start', 'tick', 'ticks', 'seconds', 'touches', 'leaves', 'screen', 'button']);
const FLOW_WORDS = new Set(['if', 'then', 'else', 'repeat', 'times', 'while', 'for', 'each', 'do', 'and', 'or', 'not', 'is']);
const VALUE_WORDS = new Set(['it', 'other', 'last', 'yes', 'no', 'random', 'count', 'distance', 'abs', 'mod']);
const BUILTIN_NAMES = new Set(['score', 'lives', 'background', 'up', 'down', 'left', 'right', 'a', 'b']);

function wordClass(w) {
  const lw = w.toLowerCase();
  if (EVENT_WORDS.has(lw)) return 'ev';
  if (FLOW_WORDS.has(lw)) return 'flow';
  if (VALUE_WORDS.has(lw)) return 'val';
  if (KEYWORDS.has(lw)) return 'verb';
  if (BUILTIN_NAMES.has(lw)) return 'builtin';
  return 'name';
}

// One line -> [{ text, cls }]. cls is '' for plain text (spaces, symbols).
export function highlightLine(line) {
  const out = [];
  let p = 0;
  const push = (text, cls) => {
    const prev = out[out.length - 1];
    if (prev && prev.cls === cls) prev.text += text; else out.push({ text, cls });
  };
  while (p < line.length) {
    const ch = line[p];
    if (ch === '#') { push(line.slice(p), 'note'); break; }
    if (ch === '"' || ch === '\u201c' || ch === '\u201d') {
      let q = p + 1;
      while (q < line.length && !['"', '\u201c', '\u201d'].includes(line[q])) q++;
      push(line.slice(p, Math.min(q + 1, line.length)), 'str');
      p = q + 1;
      continue;
    }
    if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(line[p + 1] || '') && !/[A-Za-z0-9_]/.test(line[p - 1] || ''))) {
      let q = p;
      while (q < line.length && /[0-9.]/.test(line[q])) q++;
      push(line.slice(p, q), 'num');
      p = q;
      continue;
    }
    if (/[A-Za-z_]/.test(ch)) {
      let q = p;
      while (q < line.length && /[A-Za-z0-9_]/.test(line[q])) q++;
      const w = line.slice(p, q);
      // after a dot, a word is a value name (hero.x)
      push(w, line[p - 1] === '.' ? 'prop' : wordClass(w));
      p = q;
      continue;
    }
    push(ch, '');
    p++;
  }
  return out;
}

export function highlight(source) {
  return String(source).replace(/\r\n?/g, '\n').split('\n').map(highlightLine);
}

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
export const escapeHtml = (s) => String(s).replace(/[&<>"]/g, (c) => ESC[c]);

// HTML for the editor's colored layer. errorLine (1-based) gets a marker class.
export function highlightHtml(source, errorLine = 0) {
  return highlight(source).map((parts, i) => {
    const inner = parts.map((p) => (p.cls ? `<span class="${p.cls}">${escapeHtml(p.text)}</span>` : escapeHtml(p.text))).join('');
    return `<span class="ln${i + 1 === errorLine ? ' bad' : ''}">${inner}</span>`;
  }).join('\n') + '\n';
}
