// Friendly errors. Every message is a plain sentence a first-time coder can act on.

export class GloamError extends Error {
  constructor(line, message) {
    super(line ? `Line ${line}: ${message}` : message);
    this.line = line || 0;
    this.friendly = message;
  }
}

// Edit distance, for "did you mean" suggestions.
export function distance(a, b) {
  const m = a.length, n = b.length;
  const d = Array.from({ length: m + 1 }, (_, i) => [i, ...new Array(n).fill(0)]);
  for (let j = 1; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1); // swapped letters count as one slip
      }
    }
  }
  return d[m][n];
}

export function didYouMean(word, candidates) {
  let best = null, bestScore = Infinity;
  for (const c of candidates) {
    if (c === word) continue;
    const s = distance(word, c);
    if (s < bestScore) { best = c; bestScore = s; }
  }
  const allowed = word.length <= 3 ? 1 : 2;
  return bestScore <= allowed ? best : null;
}

export function suggest(word, candidates) {
  const m = didYouMean(word, candidates);
  return m ? ` Did you mean "${m}"?` : '';
}
