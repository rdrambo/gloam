// Map painting and spawn points. A spawn point is just a "spawn KIND at X, Y" line in "when start".
import { MAP_W, MAP_H } from './cartedit.js';

export function paint(map, tx, ty, ch) {
  if (tx < 0 || ty < 0 || tx >= MAP_W || ty >= MAP_H) return map;
  const out = map.slice();
  const r = out[ty];
  out[ty] = r.slice(0, tx) + (ch || '.') + r.slice(tx + 1);
  return out;
}

export function fillMap(map, tx, ty, ch) {
  const grid = map.map((r) => [...r]);
  const from = grid[ty] && grid[ty][tx];
  const to = ch || '.';
  if (from === undefined || from === to) return map;
  const stack = [[tx, ty]];
  while (stack.length) {
    const [x, y] = stack.pop();
    if (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H || grid[y][x] !== from) continue;
    grid[y][x] = to;
    stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  return grid.map((r) => r.join(''));
}

// Draws a wall all round the edge of the map.
export function border(map, ch) {
  return map.map((r, y) => (y === 0 || y === MAP_H - 1 ? ch.repeat(MAP_W) : ch + r.slice(1, MAP_W - 1) + ch));
}

const SPAWN_RE = /^(\s*)spawn\s+([a-z_][a-z0-9_]*)\s+at\s+(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*(#.*)?$/i;

// Every "spawn KIND at N, N" line with plain numbers: these are the spawn points the map shows.
export function findSpawns(code) {
  const out = [];
  String(code).split('\n').forEach((text, i) => {
    const m = text.match(SPAWN_RE);
    if (m) out.push({ line: i + 1, kind: m[2].toLowerCase(), x: +m[3], y: +m[4] });
  });
  return out;
}

// Does this line open a block that needs its own "end"?
export function opensBlock(text) {
  const l = text.replace(/"[^"]*"/g, '""').replace(/#.*/, '').trim().toLowerCase();
  if (/^(repeat|for\s+each)\b/.test(l)) return true;
  if (/^if\b/.test(l)) return !/\bthen\s+\S/.test(l); // "if x then do-this" is one line
  return false;
}

// Finds the line that ends the first "when start" block, or -1.
function startBlockEnd(lines) {
  const start = lines.findIndex((l) => /^\s*when\s+start\s*(#.*)?$/i.test(l));
  if (start < 0) return -1;
  let depth = 1;
  for (let i = start + 1; i < lines.length; i++) {
    const l = lines[i].replace(/#.*/, '').trim().toLowerCase();
    if (opensBlock(l)) depth++;
    else if (l === 'end') { depth--; if (depth === 0) return i; }
  }
  return -1;
}

// Adds "spawn KIND at X, Y" to the end of "when start", making that block if there isn't one.
export function addSpawn(code, kind, x, y) {
  const lines = String(code).replace(/\r\n?/g, '\n').split('\n');
  const line = `spawn ${kind} at ${Math.round(x)}, ${Math.round(y)}`;
  const end = startBlockEnd(lines);
  if (end < 0) {
    const head = ['when start', `  ${line}`, 'end', ''];
    return head.join('\n') + lines.join('\n');
  }
  // drop an empty placeholder line just before "end"
  if (end > 0 && lines[end - 1].trim() === '' && !/^\s*when\s+start/i.test(lines[end - 1])) {
    lines.splice(end - 1, 1, `  ${line}`);
  } else {
    lines.splice(end, 0, `  ${line}`);
  }
  return lines.join('\n');
}

// Moves the spawn on a given line to a new spot.
export function moveSpawn(code, lineNo, x, y) {
  const lines = String(code).split('\n');
  const m = (lines[lineNo - 1] || '').match(SPAWN_RE);
  if (!m) return code;
  lines[lineNo - 1] = `${m[1]}spawn ${m[2]} at ${Math.round(x)}, ${Math.round(y)}${m[5] ? ' ' + m[5] : ''}`;
  return lines.join('\n');
}

export function removeLine(code, lineNo) {
  const lines = String(code).split('\n');
  lines.splice(lineNo - 1, 1);
  return lines.join('\n');
}
