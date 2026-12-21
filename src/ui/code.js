// The code editor: colored code, line numbers, and the error shown on its line. Browser only.
import { h, $ } from './dom.js';
import { highlightHtml } from '../editor/highlight.js';
import { parse } from '../lang/parser.js';
import { opensBlock } from '../editor/mapedit.js';

export function createCodeEditor(app, root) {
  const gutter = h('div.gutter');
  const pre = h('pre', { 'aria-hidden': 'true' });
  const ta = h('textarea', { spellcheck: false, autocapitalize: 'off', autocomplete: 'off', wrap: 'off', 'aria-label': 'Game code' });
  const msg = h('p#codeMsg');
  root.append(
    h('div.row', { style: 'margin-bottom:8px' },
      h('h2', { style: 'margin:0' }, 'Code'),
      h('button.go', { onclick: () => $('#runBtn').click() }, '\u25B6 Run'),
      h('button', { onclick: () => app.show('cards') }, 'Add a show me card'),
      h('span.hint', {}, 'Ctrl+Enter runs. Tab indents.')),
    h('div.codebox', {}, gutter, h('div.codewrap', {}, pre, ta)),
    msg,
  );

  let errLine = 0;
  let errText = '';
  let tryMark = null; // { line, start, end } to glow, until the code changes

  function paint() {
    const code = ta.value;
    let html = highlightHtml(code, errLine);
    if (tryMark) html = glow(html, code, tryMark);
    pre.innerHTML = html;
    const n = code.split('\n').length;
    gutter.innerHTML = Array.from({ length: n }, (_, i) => (i + 1 === errLine ? `<span class="bad">${i + 1}</span>` : String(i + 1))).join('\n') + '\n';
    sync();
  }

  // Wraps the try-this number in a glowing span by re-highlighting that one line.
  function glow(html, code, mark) {
    const lines = html.split('\n');
    const src = code.split('\n')[mark.line - 1];
    if (src == null) return html;
    const one = (s) => highlightHtml(s).replace(/\n$/, '').replace(/^<span class="ln[^"]*">|<\/span>$/g, '');
    const before = one(src.slice(0, mark.start)), num = one(src.slice(mark.start, mark.end)), after = one(src.slice(mark.end));
    lines[mark.line - 1] = `<span class="ln">${before}<span class="try">${num}</span>${after}</span>`;
    return lines.join('\n');
  }

  function sync() {
    pre.scrollTop = ta.scrollTop;
    pre.scrollLeft = ta.scrollLeft;
    gutter.scrollTop = ta.scrollTop;
  }

  function check() {
    try {
      parse(ta.value);
      setError(0, '');
    } catch (e) {
      setError(e.line || 0, e.message);
    }
  }

  function setError(line, text) {
    errLine = line;
    errText = text;
    msg.textContent = text;
    msg.className = text ? 'err' : '';
    paint();
  }

  let timer = 0;
  ta.addEventListener('input', () => {
    tryMark = null;
    app.setCode(ta.value);
    paint();
    clearTimeout(timer);
    timer = setTimeout(check, 350);
  });
  ta.addEventListener('scroll', sync);

  ta.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      document.execCommand('insertText', false, '  ') || insert('  ');
    } else if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey) {
      // keep the indent, and step in after a line that opens a block
      const before = ta.value.slice(0, ta.selectionStart);
      const line = before.slice(before.lastIndexOf('\n') + 1);
      let indent = line.match(/^\s*/)[0];
      if (opensBlock(line) || /^\s*(when|every|to)\b/i.test(line) || /^\s*else\b/i.test(line)) indent += '  ';
      e.preventDefault();
      document.execCommand('insertText', false, '\n' + indent) || insert('\n' + indent);
    }
  });

  function insert(text) {
    const s = ta.selectionStart, en = ta.selectionEnd;
    ta.value = ta.value.slice(0, s) + text + ta.value.slice(en);
    ta.selectionStart = ta.selectionEnd = s + text.length;
    ta.dispatchEvent(new Event('input'));
  }

  // Selects a spot in the code and makes it glow, e.g. the number a tweak says to change.
  app.focusRange = (line, start, end) => {
    app.show('code');
    const lines = ta.value.split('\n');
    let off = 0;
    for (let i = 0; i < line - 1 && i < lines.length; i++) off += lines[i].length + 1;
    tryMark = { line, start, end };
    paint();
    ta.focus({ preventScroll: true });
    ta.setSelectionRange(off + start, off + end);
    ta.scrollTop = Math.max(0, (line - 6) * 20);
    sync();
  };

  app.on('cart', () => {
    if (ta.value !== app.cart.code) { ta.value = app.cart.code; tryMark = null; check(); }
  });
  app.on('run', (m) => {
    if (m.state === 'error') setError(m.error.line || 0, m.error.message);
    else if (errText && !errLine) setError(0, '');
    else if (m.tick <= 1) check();
  });
  app.on('tab', (t) => { if (t === 'code') { paint(); } });
}
