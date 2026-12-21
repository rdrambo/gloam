// "Try changing" tweaks: each says which number on which line to change.
// A tweak is { text, find, from, to }: find is a bit of one line, from is the number on it, to is what to try.

export function locateTweak(code, tw) {
  const lines = String(code).split('\n');
  const i = lines.findIndex((l) => l.includes(tw.find));
  if (i < 0) return null;
  const at = lines[i].indexOf(tw.find);
  const re = new RegExp(`(^|[^0-9.])(${tw.from.replace('.', '\\.')})(?![0-9.])`);
  const m = lines[i].slice(at).match(re);
  if (!m) return null;
  const start = at + m.index + m[1].length;
  return { line: i + 1, start, end: start + tw.from.length };
}

export function applyTweak(code, tw) {
  const at = locateTweak(code, tw);
  if (!at) return null;
  const lines = String(code).split('\n');
  const l = lines[at.line - 1];
  lines[at.line - 1] = l.slice(0, at.start) + tw.to + l.slice(at.end);
  return lines.join('\n');
}
