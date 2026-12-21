// Bots that play the launch games. The tests use them to prove each game can be won or survived,
// and the player uses them for attract mode. A bot is made fresh for each run: makeBot() -> (machine) => buttons.

const centre = (t) => ({ x: t.x + t.w / 2, y: t.y + t.h / 2 });
const find = (m, kind) => m.things.find((t) => t.alive && t.kind === kind);
const all = (m, kind) => m.things.filter((t) => t.alive && t.kind === kind);
const dist = (a, b) => Math.hypot(centre(a).x - centre(b).x, centre(a).y - centre(b).y);
const nearest = (m, from, kind, ok = () => true) => all(m, kind).filter(ok).sort((a, b) => dist(from, a) - dist(from, b))[0];

// Buttons that walk from a toward b (centres), within a dead zone.
function toward(a, b, dead = 2) {
  const p = centre(a), q = typeof b.x === 'number' && b.w ? centre(b) : b;
  const out = {};
  if (q.x < p.x - dead) out.left = true;
  if (q.x > p.x + dead) out.right = true;
  if (q.y < p.y - dead) out.up = true;
  if (q.y > p.y + dead) out.down = true;
  return out;
}

// Solves a crate puzzle: breadth-first search over where the hero and crates are.
// cells are { hero, crates[], goals[], walls Set } as grid numbers (y * 10 + x). Returns moves like "LLUR".
export function solveCrates({ hero, crates, goals, walls }) {
  const W = 10, H = 6;
  const D = { L: [-1, 0], R: [1, 0], U: [0, -1], D: [0, 1] };
  const open = (x, y) => x >= 0 && y >= 0 && x < W && y < H && !walls.has(y * W + x);
  const key = (h, cs) => h + '|' + [...cs].sort((a, b) => a - b).join(',');
  const seen = new Set([key(hero, crates)]);
  const q = [{ h: hero, cs: crates, path: '' }];
  for (let i = 0; i < q.length && i < 400000; i++) {
    const s = q[i];
    if (goals.every((g) => s.cs.includes(g))) return s.path;
    for (const [d, [dx, dy]] of Object.entries(D)) {
      const hx = s.h % W, hy = (s.h - hx) / W, nx = hx + dx, ny = hy + dy;
      if (!open(nx, ny)) continue;
      const nk = ny * W + nx;
      let cs = s.cs;
      if (cs.includes(nk)) {
        const bx = nx + dx, by = ny + dy;
        if (!open(bx, by) || cs.includes(by * W + bx)) continue;
        cs = cs.map((c) => (c === nk ? by * W + bx : c));
      }
      const k = key(nk, cs);
      if (!seen.has(k)) { seen.add(k); q.push({ h: nk, cs, path: s.path + d }); }
    }
  }
  return '';
}

// Shortest path on a grid of 16-pixel squares. open(x, y) says if a square can be walked.
// Returns the list of squares from start to the nearest goal, or null.
export function gridPath(start, isGoal, open, W = 12, H = 8) {
  const k = (x, y) => y * W + x;
  const prev = new Map([[k(start.x, start.y), null]]);
  const q = [start];
  for (let i = 0; i < q.length; i++) {
    const c = q[i];
    if (isGoal(c.x, c.y)) {
      const path = [];
      for (let p = c; p; p = prev.get(k(p.x, p.y))) path.unshift(p);
      return path;
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = { x: c.x + dx, y: c.y + dy };
      if (n.x < 0 || n.y < 0 || n.x >= W || n.y >= H || prev.has(k(n.x, n.y)) || !open(n.x, n.y)) continue;
      prev.set(k(n.x, n.y), c);
      q.push(n);
    }
  }
  return null;
}

// Is the 16-pixel square at x, y free of solid map tiles?
const squareOpen = (m) => (x, y) => {
  const r1 = m.map && m.map[y * 2], r2 = m.map && m.map[y * 2 + 1];
  if (!r1) return false;
  return ![r1[x * 2], r1[x * 2 + 1], r2[x * 2], r2[x * 2 + 1]].some((c) => m.solid.has(c));
};

// Walks a thing (with a hit box smaller than 16) along a path of squares, lined up at offset px.
function walkPath(t, path, offset) {
  const next = path[1] || path[0];
  return toward(t, { x: next.x * 16 + offset + t.w / 2, y: next.y * 16 + offset + t.h / 2 }, 1);
}

export const BOTS = {
  firefly: () => (m) => {
    const kid = find(m, 'kid');
    if (!kid) return {};
    const f = nearest(m, kid, 'firefly');
    return f ? toward(kid, f) : {};
  },

  // Keep the paddle under the ball, but hit it off-centre to steer toward the nearest pumpkin.
  pumpkin: () => (m) => {
    const p = find(m, 'paddle'), ball = find(m, 'ball');
    if (!p || !ball) return {};
    const bx = ball.x + 3;
    const target = all(m, 'pumpkin').sort((a, b) => b.y - a.y || Math.abs(a.x - bx) - Math.abs(b.x - bx))[0];
    let want = 0; // dx we'd like after the bounce
    if (target) want = Math.max(-2.5, Math.min(2.5, (target.x + 8 - bx) / 30));
    // predict where the ball reaches the paddle
    let x = bx, dx = ball.dx;
    if (ball.dy > 0) {
      for (let y = ball.y; y < p.y; y += ball.dy) { x += dx; if (x < 3 || x > 189) dx = -dx; }
    }
    const aim = x - want * 6; // paddle centre that gives that dx
    const c = p.x + 16;
    return { left: aim < c - 2, right: aim > c + 2 };
  },

  // Dodge diving bats that are close, otherwise line up under a bat and keep shooting.
  bats: () => (m, t) => {
    const ship = find(m, 'ship');
    if (!ship) return {};
    const sx = ship.x + 8;
    const danger = all(m, 'bat').filter((b) => b.props.diving && b.y > 50 && Math.abs(b.x + 8 - sx) < 22);
    const out = { a: t % 4 < 2 };
    if (danger.length) {
      const d = danger[0].x + 8;
      const goRight = d < sx ? sx < 170 : sx < 24;
      return { ...out, right: goRight, left: !goRight };
    }
    const target = all(m, 'bat').sort((a, b) => (b.props.diving ? 1 : 0) - (a.props.diving ? 1 : 0) || Math.abs(a.x + 8 - sx) - Math.abs(b.x + 8 - sx))[0];
    if (!target) return out;
    const tx = target.x + 8;
    return { ...out, left: tx < sx - 3, right: tx > sx + 3 };
  },

  // Reads the level off the screen, solves it, then presses one arrow every few ticks.
  crates: () => {
    let plan = '', wait = 0;
    const NAME = { L: 'left', R: 'right', U: 'up', D: 'down' };
    return (m) => {
      if (wait > 0) { wait--; return {}; }
      if (m.vars.get('done') !== false || !find(m, 'hero')) { plan = ''; return {}; }
      if (!plan) {
        const cell = (t) => ((t.y - 16) / 16) * 10 + (t.x - 16) / 16;
        plan = solveCrates({
          hero: cell(find(m, 'hero')),
          crates: all(m, 'crate').map(cell),
          goals: all(m, 'goal').map(cell),
          walls: new Set(all(m, 'wall').map(cell)),
        });
        if (!plan) return { b: true };
      }
      const d = plan[0];
      plan = plan.slice(1);
      wait = 3;
      return { [NAME[d]]: true };
    };
  },

  // Head for the nearest unlit candle, keeping out of squares a ghost is close to.
  lantern: () => (m) => {
    const hero = find(m, 'hero');
    if (!hero) return {};
    const open = squareOpen(m);
    const sq = (t) => ({ x: Math.floor((t.x + t.w / 2) / 16), y: Math.floor((t.y + t.h / 2) / 16) });
    const candles = all(m, 'candle').filter((c) => !c.props.lit).map(sq);
    const ghosts = all(m, 'ghost');
    const gap = (x, y) => Math.min(99, ...ghosts.map((g) => Math.hypot(g.x + 6 - (x * 16 + 8), g.y + 6 - (y * 16 + 8))));
    const goal = (x, y) => candles.some((c) => c.x === x && c.y === y);
    const start = sq(hero);
    const path = gridPath(start, goal, (x, y) => open(x, y) && gap(x, y) > 30);
    if (path) return walkPath(hero, path, 2);
    // no safe way yet: step to the open square furthest from the ghosts and wait
    const around = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => ({ x: start.x + dx, y: start.y + dy })).filter((c) => open(c.x, c.y));
    around.sort((a, b) => gap(b.x, b.y) - gap(a.x, a.y));
    return walkPath(hero, [start, around[0]], 2);
  },

  junk: () => (m, t) => {
    const ship = find(m, 'ship');
    if (!ship || !ship.visible) return {};
    const j = nearest(m, ship, 'junk');
    if (!j) return {};
    const c = centre(ship), q = centre(j);
    const lead = dist(ship, j) / 4; // aim where it will be
    const dx = q.x + j.dx * lead - c.x, dy = q.y + j.dy * lead - c.y;
    const want = ((Math.round(Math.atan2(dx, -dy) / (Math.PI / 4)) % 8) + 8) % 8;
    const dir = m.vars.get('dir');
    const diff = (want - dir + 8) % 8;
    const out = {};
    if (diff >= 1 && diff <= 4) out.right = true;
    else if (diff > 4) out.left = true;
    if (diff === 0 && t % 4 < 2) out.a = true;
    // something close and coming? burn the engine (it pushes the way we face, away if we face off)
    const close = all(m, 'junk').some((k) => dist(ship, k) < 26);
    if (close && diff !== 0) out.up = true;
    return out;
  },

  // Fetch sticks, feed the fire when full or when it's low, and keep away from the eyes.
  lastlight: () => (m, t) => {
    const hero = find(m, 'hero'), fire = find(m, 'campfire');
    if (!hero || !fire) return {};
    const holding = m.vars.get('holding'), carry = m.vars.get('carry'), fuel = m.vars.get('fire');
    const eyes = all(m, 'eyes');
    const safe = (s) => eyes.every((e) => dist(e, s) > 30);
    let goal;
    if (holding >= carry || (holding > 0 && fuel < 35)) goal = fire;
    else goal = nearest(m, hero, 'stick', safe) || (holding > 0 ? fire : nearest(m, hero, 'stick')) || fire;
    const out = toward(hero, goal, 2);
    if (goal === fire && dist(hero, fire) < 26 && t % 4 === 0) out.a = true;
    return out;
  },

  fort: () => {
    // squares round the beacon (80, 48): turrets on the corners, walls between
    const TURRETS = [[64, 32], [96, 32], [64, 64], [96, 64], [48, 48], [112, 48]];
    const WALLS = [[80, 32], [80, 64], [64, 48], [96, 48], [48, 32], [112, 32], [48, 64], [112, 64], [80, 16], [80, 80]];
    return (m, t) => {
      const hero = find(m, 'hero'), beacon = find(m, 'beacon');
      if (!hero || !beacon) return {};
      const taken = (x, y) => [...all(m, 'wall'), ...all(m, 'turret')].some((w) => w.x === x && w.y === y);
      if (m.vars.get('night_on')) {
        const mon = all(m, 'monster').sort((a, b) => dist(a, beacon) - dist(b, beacon))[0];
        return mon ? toward(hero, mon, 1) : toward(hero, { x: 88, y: 84 }, 2);
      }
      const sc = nearest(m, hero, 'part');
      if (sc) return toward(hero, sc, 1);
      const scrap = m.vars.get('scrap');
      let spot = null, key = null;
      if (scrap >= m.vars.get('turretcost')) { spot = TURRETS.find(([x, y]) => !taken(x, y)); key = 'b'; }
      if (!spot && scrap >= m.vars.get('wallcost')) { spot = WALLS.find(([x, y]) => !taken(x, y)); key = 'a'; }
      if (!spot) return toward(hero, { x: 88, y: 88 }, 2);
      // stand so the middle of the hero is in that square, then build
      const want = { x: spot[0] + 8, y: spot[1] + 8 };
      const out = toward(hero, want, 1);
      if (!out.left && !out.right && !out.up && !out.down && t % 3 === 0) out[key] = true;
      return out;
    };
  },

  // Pick the column that's safest over the next second or so, leaning toward air when low and pearls otherwise.
  dive: () => (m, t) => {
    const sub = find(m, 'sub');
    if (!sub) return {};
    const wreck = find(m, 'wreck');
    if (wreck) return toward(sub, wreck, 1);
    const air = m.vars.get('air');
    const bad = [...all(m, 'rock'), ...all(m, 'jelly')];
    const good = air < 70 ? all(m, 'bubble') : [...all(m, 'pearl'), ...all(m, 'bubble')];
    let best = null;
    for (let x = Math.max(0, sub.x - 48); x <= Math.min(176, sub.x + 48); x += 2) {
      let score = -Math.abs(x - sub.x) * 0.05;
      for (const b of bad) {
        const ahead = b.y - sub.y;
        // how long until it reaches us, against how long it takes to slide over there
        const reach = ahead / 1.2, slide = Math.abs(x - sub.x) / 1.5;
        const wide = b.x < x + sub.w + 4 && b.x + b.w + 4 > x;
        if (wide && ahead > -14 && ahead < 70) score -= 200 - ahead * 2;
        // can't slide sideways through something that's right beside us
        const between = (b.x + b.w > Math.min(x, sub.x) && b.x < Math.max(x, sub.x) + sub.w);
        if (between && ahead > -12 && ahead < 14 && slide > 0) score -= 300;
        if (wide && reach < slide) score -= 50;
      }
      for (const g of good) {
        const ahead = g.y - sub.y;
        if (ahead > -8 && ahead < 60 && g.x < x + sub.w && g.x + g.w > x) score += (air < 70 ? 60 : 25);
      }
      if (!best || score > best.score) best = { x, score };
    }
    const out = { left: best.x < sub.x - 1, right: best.x > sub.x + 1 };
    if (sub.y > 30) out.up = true;
    if (all(m, 'jelly').some((j) => Math.abs(j.x - sub.x) < 10 && j.y > sub.y) && t % 6 === 0) out.a = true;
    return out;
  },
  // Walks the manor room by room: keys in rooms 7, 1 and 3, then the big door, then the king.
  // It plans on a 4-pixel grid so it can line up with doorways and squeeze past furniture.
  manor: () => (m, t) => {
    const hero = find(m, 'hero');
    if (!hero || !hero.visible) return {};
    const v = (k) => m.vars.get(k);
    const room = v('room');
    const threats = [...all(m, 'ghost'), ...all(m, 'king')];
    const out = {};
    if (threats.length && t % 2 === 0) out.a = true;
    const blocks = [...all(m, 'block'), ...all(m, 'bigdoor')];
    const free = (x, y) => !m.blocked(hero, x, y) && !blocks.some((b) => x < b.x + b.w && x + 12 > b.x && y < b.y + b.h && y + 12 > b.y);
    const danger = (x, y) => Math.min(99, ...threats.map((g) => Math.hypot(g.x + g.w / 2 - x - 6, g.y + g.h / 2 - y - 6)));

    if (room === 2) {
      // keep away from the king and his helpers, and keep throwing sparks
      let best = null;
      for (let a = 0; a < 8; a++) {
        const x = hero.x + Math.round(Math.cos(a * Math.PI / 4)) * 6, y = hero.y + Math.round(Math.sin(a * Math.PI / 4)) * 6;
        if (x < 10 || x > 166 || y < 10 || y > 102 || !free(x, y)) continue;
        const score = danger(x, y) - Math.hypot(x - 90, y - 60) * 0.15;
        if (!best || score > best.score) best = { x, y, score };
      }
      if (best && danger(hero.x, hero.y) < 70) Object.assign(out, toward(hero, { x: best.x + 6, y: best.y + 6 }, 1));
      return out;
    }

    // which room next? rooms are 1-9, 3 across; 2 only opens from 5 once all three keys are found
    const want = !v('got7') ? 7 : !v('got1') ? 1 : !v('got3') ? 3 : 2;
    const links = (r) => {
      const n = [];
      if (r % 3 !== 1 && r !== 3) n.push(r - 1);
      if (r % 3 !== 0 && r !== 1) n.push(r + 1);
      if (r > 3) n.push(r - 3);
      if (r < 7) n.push(r + 3);
      return n.filter((x) => x !== 2 || r === 5);
    };
    const prev = new Map([[room, null]]);
    for (const q = [room]; q.length;) { const r = q.shift(); for (const n of links(r)) if (!prev.has(n)) { prev.set(n, r); q.push(n); } }
    let next = want;
    while (prev.get(next) !== room && prev.get(next) != null) next = prev.get(next);

    const key = find(m, 'key');
    const door = find(m, 'bigdoor');
    const W = 46, H = 30;
    let isGoal, push = {};
    if (key) {
      isGoal = (cx, cy) => Math.abs(cx * 4 - key.x) < 6 && Math.abs(cy * 4 - key.y) < 6;
    } else if (door && next === 2) {
      isGoal = (cx, cy) => Math.abs(cx * 4 - 90) < 3 && cy * 4 >= 16 && cy * 4 < 22;
    } else {
      const d = next - room;
      if (d === -1) { isGoal = (cx, cy) => cx === 0; push = { left: true }; }
      if (d === 1) { isGoal = (cx, cy) => cx === W - 1; push = { right: true }; }
      if (d === -3) { isGoal = (cx, cy) => cy === 0; push = { up: true }; }
      if (d === 3) { isGoal = (cx, cy) => cy === H - 1; push = { down: true }; }
    }
    if (!isGoal) return out;
    const start = { x: Math.round(hero.x / 4), y: Math.round(hero.y / 4) };
    const ok = (safe) => (cx, cy) => free(cx * 4, cy * 4) && (!safe || danger(cx * 4, cy * 4) > 22);
    const path = gridPath(start, isGoal, ok(true), W, H) || gridPath(start, isGoal, ok(false), W, H);
    if (!path) return out;
    if (path.length < 2) return { ...out, ...push };
    const step = path[Math.min(2, path.length - 1)];
    return { ...out, ...toward(hero, { x: step.x * 4 + 6, y: step.y * 4 + 6 }, 0.5) };
  },
};

export const helpers = { centre, find, all, dist, nearest, toward };
