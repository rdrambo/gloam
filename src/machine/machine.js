// The GLOAM machine: runs a cart one tick at a time. Works the same in Node and the browser.
import { parse } from '../lang/parser.js';
import { GloamError, suggest } from '../lang/errors.js';
import { SCREEN_W, SCREEN_H, TICKS_PER_SECOND, kindColor, decodeImage } from './palette.js';
import { BUILTIN_SOUNDS, parseNotes } from './sounds.js';
import { addScore, readScores } from './scores.js';

export const MAX_THINGS = 64;
export const STEP_LIMIT = 200000; // instructions per tick before we call it stuck
export const FAR_AWAY = 64;
export const MESSAGE_TICKS = 60;
const BUTTON_NAMES = ['up', 'down', 'left', 'right', 'a', 'b', 'start'];
const BUILTIN_PROPS = new Set(['x', 'y', 'w', 'h', 'dx', 'dy', 'look', 'color', 'visible', 'glow']);

// Small seeded random number generator, so test runs repeat exactly.
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function memoryStorage() {
  const m = new Map();
  return { get: (k) => (m.has(k) ? m.get(k) : null), set: (k, v) => m.set(k, String(v)) };
}

function fmt(v) {
  if (typeof v === 'number') return Number.isInteger(v) ? String(v) : String(Math.round(v * 100) / 100);
  if (typeof v === 'boolean') return v ? 'yes' : 'no';
  return String(v);
}

function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export class Machine {
  constructor(cart, options = {}) {
    this.cart = typeof cart === 'string' ? { gloam: 1, name: 'untitled', code: cart } : cart;
    this.storage = options.storage || memoryStorage();
    this.seed = options.seed ?? 1;
    this.program = null;
    this.loadAssets();
    this.restart();
  }

  loadAssets() {
    const c = this.cart;
    this.sprites = {};
    for (const [name, rows] of Object.entries(c.sprites || {})) this.sprites[name.toLowerCase()] = decodeImage(rows, 16);
    this.tiles = {};
    for (const [ch, rows] of Object.entries(c.tiles || {})) this.tiles[ch] = decodeImage(rows, 8);
    this.solid = new Set((c.solid || '').split(''));
    this.map = c.map || null;
    this.soundDefs = { ...BUILTIN_SOUNDS };
    for (const [k, v] of Object.entries(c.sounds || {})) this.soundDefs[k.toLowerCase()] = v;
    this.musicDefs = {};
    for (const [k, v] of Object.entries(c.music || {})) this.musicDefs[k.toLowerCase()] = v;
  }

  get bestKey() { return `gloam:best:${this.cart.name || 'untitled'}`; }

  restart() {
    this.rng = mulberry32(this.seed);
    this.tick = 0;
    this.state = 'running';
    this.error = null;
    this.warnings = [];
    this.things = [];
    this.nextId = 1;
    this.last = null;
    this.vars = new Map([['background', 1]]);
    this.tasks = [];
    this.busy = new Set();
    this.contacts = new Set();
    this.held = Object.fromEntries(BUTTON_NAMES.map((b) => [b, false]));
    this.prevHeld = { ...this.held };
    this.pressed = { ...this.held };
    this.message = null;
    this.writes = [];
    this.out = []; // sound and music requests made this tick
    this.music = null;
    this.scores = readScores(this.storage, this.cart.name);
    this.best = Math.max(Number(this.storage.get(this.bestKey) || 0), this.scores[0] || 0);
    this.place = 0;
    this.newBest = false;
    try {
      this.program = parse(this.cart.code || '');
    } catch (e) {
      this.fail(e);
    }
  }

  setButtons(held) {
    for (const b of BUTTON_NAMES) this.held[b] = !!(held && held[b]);
  }

  fail(e) {
    this.state = 'error';
    if (e instanceof GloamError) this.error = e;
    else {
      this.error = new GloamError(0, `Something went wrong inside GLOAM itself (${e && e.message}). This isn't your fault.`);
      this.error.internal = e;
    }
  }

  // ---------- one tick ----------
  step() {
    this.out = [];
    if (this.state === 'over' || this.state === 'won') {
      const startPressed = this.held.start && !this.prevHeld.start;
      this.prevHeld = { ...this.held };
      if (startPressed) this.restart();
      return;
    }
    if (this.state !== 'running') return;
    this.steps = 0;
    this.writes = [];
    try {
      for (const b of BUTTON_NAMES) this.pressed[b] = this.held[b] && !this.prevHeld[b];
      this.prevHeld = { ...this.held };
      const evs = this.program.events;
      if (this.tick === 0) for (const e of evs) if (e.type === 'start') this.startTask(e, {});
      for (const e of evs) if (e.type === 'button' && this.pressed[e.button]) this.startTask(e, {});
      for (const e of evs) {
        if (e.type === 'every' && this.tick % e.ticks === 0 && !this.busy.has(e.id)) this.startTask(e, {});
      }
      this.resumeWaiting();
      if (this.state === 'running') this.drift();
      if (this.state === 'running') this.fireTouches();
      if (this.state === 'running') this.fireLeaves();
      this.things = this.things.filter((t) => t.alive);
      if (this.message && this.tick >= this.message.until) this.message = null;
      this.tick++;
    } catch (e) {
      this.fail(e);
    }
  }

  startTask(event, ctx) {
    const task = { gen: this.run(event.body, { ...ctx, depth: 0 }), wake: this.tick, event };
    if (event.type === 'every') this.busy.add(event.id);
    this.advance(task);
  }

  advance(task) {
    if (this.state !== 'running') return;
    const r = task.gen.next();
    if (r.done) {
      if (task.event && task.event.type === 'every') this.busy.delete(task.event.id);
      return;
    }
    task.wake = this.tick + r.value;
    this.tasks.push(task);
  }

  resumeWaiting() {
    const due = this.tasks.filter((t) => t.wake <= this.tick);
    this.tasks = this.tasks.filter((t) => t.wake > this.tick);
    for (const t of due) this.advance(t);
  }

  drift() {
    for (const t of this.things) {
      if (!t.alive || (!t.dx && !t.dy)) continue;
      t.x += t.dx;
      t.y += t.dy;
    }
  }

  fireTouches() {
    const now = new Set();
    for (const e of this.program.events) {
      if (e.type !== 'touch') continue;
      const as = this.things.filter((t) => t.alive && t.visible && t.kind === e.a);
      const bs = this.things.filter((t) => t.alive && t.visible && t.kind === e.b);
      for (const a of as) {
        for (const b of bs) {
          if (a === b || (e.a === e.b && a.id > b.id)) continue;
          if (!overlaps(a, b)) continue;
          const key = `${e.id}:${a.id}:${b.id}`;
          now.add(key);
          if (!this.contacts.has(key) && a.alive && b.alive) this.startTask(e, { it: a, other: b });
          if (this.state !== 'running') return;
        }
      }
    }
    this.contacts = now;
  }

  fireLeaves() {
    for (const t of this.things) {
      if (!t.alive) continue;
      const off = t.x + t.w <= 0 || t.x >= SCREEN_W || t.y + t.h <= 0 || t.y >= SCREEN_H;
      if (!off) t.seen = true;
      if (off && t.seen && !t.left) {
        t.left = true;
        for (const e of this.program.events) {
          if (e.type === 'leave' && e.kind === t.kind) this.startTask(e, { it: t });
          if (this.state !== 'running') return;
        }
      } else if (!off) t.left = false;
      const far = t.x + t.w < -FAR_AWAY || t.x > SCREEN_W + FAR_AWAY || t.y + t.h < -FAR_AWAY || t.y > SCREEN_H + FAR_AWAY;
      if (far) t.alive = false;
    }
  }

  // ---------- instructions ----------
  countStep(line) {
    if (++this.steps > STEP_LIMIT) {
      throw new GloamError(line, `Your game got stuck going round and round in a loop. Is there a "repeat while" that never stops?`);
    }
  }

  *run(stmts, ctx) {
    for (const s of stmts) {
      if (this.state !== 'running') return;
      this.countStep(s.line);
      yield* this.exec(s, ctx);
    }
  }

  *exec(s, ctx) {
    switch (s.k) {
      case 'set': this.assign(s.target, this.eval(s.expr, ctx), ctx, s.line); return;
      case 'change': {
        const cur = this.readTarget(s.target, ctx, s.line);
        const by = this.eval(s.expr, ctx);
        if (typeof cur !== 'number' || typeof by !== 'number') {
          throw new GloamError(s.line, `"change" only works with numbers.`);
        }
        this.assign(s.target, cur + by, ctx, s.line);
        return;
      }
      case 'if': {
        for (const br of s.branches) {
          if (this.truthy(this.eval(br.cond, ctx), br.cond.line || s.line)) { yield* this.run(br.body, ctx); return; }
        }
        yield* this.run(s.elseBody, ctx);
        return;
      }
      case 'repeat': {
        const n = this.num(this.eval(s.count, ctx), s.line, 'repeat');
        for (let i = 0; i < Math.round(n); i++) {
          if (this.state !== 'running') return;
          this.countStep(s.line);
          yield* this.run(s.body, ctx);
        }
        return;
      }
      case 'while': {
        while (this.state === 'running' && this.truthy(this.eval(s.cond, ctx), s.line)) {
          this.countStep(s.line);
          yield* this.run(s.body, ctx);
        }
        return;
      }
      case 'foreach': {
        const list = this.things.filter((t) => t.alive && t.kind === s.kind);
        for (const t of list) {
          if (!t.alive || this.state !== 'running') continue;
          yield* this.run(s.body, { ...ctx, it: t });
        }
        return;
      }
      case 'spawn': {
        const alive = this.things.filter((t) => t.alive).length;
        if (alive >= MAX_THINGS) {
          if (!this.warnings.includes('too-many')) this.warnings.push('too-many');
          return;
        }
        const t = {
          id: this.nextId++, kind: s.kind, alive: true, left: false, seen: false,
          x: this.num(this.eval(s.x, ctx), s.line, 'spawn'), y: this.num(this.eval(s.y, ctx), s.line, 'spawn'),
          w: 16, h: 16, dx: 0, dy: 0, look: s.kind, color: kindColor(s.kind), visible: true, glow: 0, props: {},
        };
        if (s.dir) {
          const sp = this.num(this.eval(s.speed, ctx), s.line, 'going');
          if (s.dir === 'up') t.dy = -sp; if (s.dir === 'down') t.dy = sp;
          if (s.dir === 'left') t.dx = -sp; if (s.dir === 'right') t.dx = sp;
        }
        this.things.push(t);
        this.last = t;
        return;
      }
      case 'move': {
        const t = this.resolve(s.thing, ctx, s.line);
        if (!t || !t.alive) return;
        if (s.mode === 'to') {
          t.x = this.num(this.eval(s.a, ctx), s.line, 'move'); t.y = this.num(this.eval(s.b, ctx), s.line, 'move');
          return;
        }
        let dx = 0, dy = 0;
        if (s.mode === 'dir') {
          const n = this.num(this.eval(s.a, ctx), s.line, 'move');
          if (s.dir === 'left') dx = -n; if (s.dir === 'right') dx = n;
          if (s.dir === 'up') dy = -n; if (s.dir === 'down') dy = n;
        } else if (s.mode === 'by') {
          dx = this.num(this.eval(s.a, ctx), s.line, 'move'); dy = this.num(this.eval(s.b, ctx), s.line, 'move');
        } else if (s.mode === 'toward') {
          const g = this.resolve(s.goal, ctx, s.line);
          if (!g || !g.alive) return;
          const n = this.num(this.eval(s.a, ctx), s.line, 'move');
          const vx = (g.x + g.w / 2) - (t.x + t.w / 2), vy = (g.y + g.h / 2) - (t.y + t.h / 2);
          const d = Math.hypot(vx, vy);
          if (d === 0) return;
          const k = Math.min(n, d) / d;
          dx = vx * k; dy = vy * k;
        }
        this.tryMove(t, dx, dy);
        return;
      }
      case 'remove': { const t = this.resolve(s.thing, ctx, s.line); if (t) t.alive = false; return; }
      case 'show': { const t = this.resolve(s.thing, ctx, s.line); if (t) t.visible = true; return; }
      case 'hide': { const t = this.resolve(s.thing, ctx, s.line); if (t) t.visible = false; return; }
      case 'say': this.message = { text: fmt(this.eval(s.expr, ctx)), until: this.tick + MESSAGE_TICKS }; return;
      case 'write': {
        const color = s.color ? this.colorValue(this.eval(s.color, ctx), s.line) : 6;
        this.writes.push({
          text: fmt(this.eval(s.expr, ctx)), color,
          x: Math.round(this.num(this.eval(s.x, ctx), s.line, 'write')), y: Math.round(this.num(this.eval(s.y, ctx), s.line, 'write')),
        });
        return;
      }
      case 'sound': {
        const name = String(this.eval(s.expr, ctx)).toLowerCase();
        if (!this.soundDefs[name]) throw new GloamError(s.line, `There's no sound called "${name}".${suggest(name, Object.keys(this.soundDefs))}`);
        this.out.push({ type: 'sound', name, def: this.soundDefs[name] });
        return;
      }
      case 'music': {
        const name = String(this.eval(s.expr, ctx)).toLowerCase();
        if (!this.musicDefs[name]) throw new GloamError(s.line, `There's no music called "${name}" in this cart.${suggest(name, Object.keys(this.musicDefs))}`);
        this.music = name;
        this.out.push({ type: 'music', name, def: this.musicDefs[name] });
        return;
      }
      case 'stopmusic': this.music = null; this.out.push({ type: 'stopmusic' }); return;
      case 'wait': {
        const n = this.num(this.eval(s.expr, ctx), s.line, 'wait');
        const ticks = Math.max(1, Math.round(s.unit === 'seconds' ? n * TICKS_PER_SECOND : n));
        yield ticks;
        return;
      }
      case 'do': {
        if (ctx.depth > 64) throw new GloamError(s.line, `"do ${s.name}" keeps calling itself and never stops.`);
        yield* this.run(this.program.procs.get(s.name).body, { ...ctx, depth: ctx.depth + 1 });
        return;
      }
      case 'gameover': this.finish('over'); return;
      case 'youwin': this.finish('won'); return;
      default: throw new Error(`unknown instruction ${s.k}`);
    }
  }

  finish(state) {
    this.state = state;
    this.tasks = [];
    const score = this.vars.get('score');
    if (typeof score === 'number' && score > 0) {
      const r = addScore(this.storage, this.cart.name, score);
      this.scores = r.table;
      this.place = r.place;
      if (score > this.best) {
        this.best = score;
        this.newBest = true;
        this.storage.set(this.bestKey, score);
      }
    }
    this.music = null;
    this.out.push({ type: 'stopmusic' });
  }

  tryMove(t, dx, dy) {
    if (!this.blocked(t, t.x + dx, t.y + dy)) { t.x += dx; t.y += dy; return; }
    if (dx && !this.blocked(t, t.x + dx, t.y)) { t.x += dx; return; }
    if (dy && !this.blocked(t, t.x, t.y + dy)) { t.y += dy; }
  }

  blocked(t, x, y) {
    if (!this.map || this.solid.size === 0) return false;
    const x0 = Math.floor(x / 8), x1 = Math.floor((x + t.w - 0.001) / 8);
    const y0 = Math.floor(y / 8), y1 = Math.floor((y + t.h - 0.001) / 8);
    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        const row = this.map[ty];
        if (!row) continue;
        if (this.solid.has(row[tx])) return true;
      }
    }
    return false;
  }

  // ---------- values ----------
  resolve(ref, ctx, line) {
    switch (ref.k) {
      case 'kind': return this.things.find((t) => t.alive && t.kind === ref.name) || null;
      case 'it':
        if (!ctx.it) throw new GloamError(line, `"it" doesn't point at anything here.`);
        return ctx.it;
      case 'other':
        if (!ctx.other) throw new GloamError(line, `"other" doesn't point at anything here.`);
        return ctx.other;
      case 'last': return this.last;
      default: throw new Error('bad thing ref');
    }
  }

  refName(ref) { return ref.k === 'kind' ? ref.name : ref.k; }

  readTarget(tg, ctx, line) {
    if (tg.k === 'var') return this.readVar(tg.name, line);
    return this.readProp(tg.obj, tg.prop, ctx, line);
  }

  readVar(name, line) {
    if (!this.vars.has(name)) {
      if (name === 'score' || name === 'lives') return 0;
      throw new GloamError(line, `You used "${name}" before setting it. Set it in "when start" first.`);
    }
    return this.vars.get(name);
  }

  readProp(ref, prop, ctx, line) {
    const t = this.resolve(ref, ctx, line);
    const n = this.refName(ref);
    if (!t) throw new GloamError(line, `There's no ${n} right now, so I can't read ${n}.${prop}.`);
    if (BUILTIN_PROPS.has(prop)) return t[prop];
    if (prop === 'kind') return t.kind;
    if (!(prop in t.props)) {
      throw new GloamError(line, `${n} doesn't have a value called "${prop}" yet.${suggest(prop, [...BUILTIN_PROPS, ...Object.keys(t.props)])}`);
    }
    return t.props[prop];
  }

  assign(tg, v, ctx, line) {
    if (tg.k === 'var') {
      if (tg.name === 'background') v = this.colorValue(v, line);
      this.vars.set(tg.name, v);
      return;
    }
    const t = this.resolve(tg.obj, ctx, line);
    if (!t) return; // nothing there to change
    const p = tg.prop;
    if (['x', 'y', 'w', 'h', 'dx', 'dy', 'glow'].includes(p)) t[p] = this.num(v, line, `${p}`);
    else if (p === 'color') t.color = this.colorValue(v, line);
    else if (p === 'visible') t.visible = this.truthy(v, line);
    else if (p === 'look') t.look = String(v).toLowerCase();
    else if (p === 'kind') throw new GloamError(line, `A thing's kind can't change. Remove it and spawn a new one.`);
    else t.props[p] = v;
  }

  colorValue(v, line) {
    if (typeof v !== 'number' || v < 0 || v > 23 || !Number.isInteger(v)) {
      throw new GloamError(line, `Colors are whole numbers from 0 to 23, but this was ${fmt(v)}.`);
    }
    return v;
  }

  num(v, line, what) {
    if (typeof v !== 'number' || Number.isNaN(v)) {
      throw new GloamError(line, `"${what}" needs a number here, but got ${typeof v === 'string' ? `the text "${v}"` : fmt(v)}.`);
    }
    return v;
  }

  truthy(v, line) {
    if (typeof v === 'boolean') return v;
    if (typeof v === 'number') return v !== 0;
    throw new GloamError(line, `"${fmt(v)}" isn't a yes-or-no check.`);
  }

  eval(e, ctx) {
    switch (e.k) {
      case 'num': case 'str': case 'bool': return e.v;
      case 'tick': return this.tick;
      case 'var': return this.readVar(e.name, e.line);
      case 'prop': return this.readProp(e.obj, e.prop, ctx, e.line);
      case 'neg': return -this.num(this.eval(e.e, ctx), e.line, '-');
      case 'not': return !this.truthy(this.eval(e.e, ctx), e.line);
      case 'abs': return Math.abs(this.num(this.eval(e.e, ctx), e.line, 'abs'));
      case 'button': return this.held[e.name];
      case 'count': return this.things.filter((t) => t.alive && t.kind === e.kind).length;
      case 'random': {
        const a = Math.round(this.num(this.eval(e.a, ctx), e.line, 'random'));
        const b = Math.round(this.num(this.eval(e.b, ctx), e.line, 'random'));
        const lo = Math.min(a, b), hi = Math.max(a, b);
        return lo + Math.floor(this.rng() * (hi - lo + 1));
      }
      case 'distance': {
        const a = this.resolve(e.a, ctx, e.line), b = this.resolve(e.b, ctx, e.line);
        if (!a) throw new GloamError(e.line, `There's no ${this.refName(e.a)} right now to measure from.`);
        if (!b) throw new GloamError(e.line, `There's no ${this.refName(e.b)} right now to measure to.`);
        return Math.hypot((a.x + a.w / 2) - (b.x + b.w / 2), (a.y + a.h / 2) - (b.y + b.h / 2));
      }
      case 'touches': {
        const a = this.resolve(e.a, ctx, e.line), b = this.resolve(e.b, ctx, e.line);
        if (!a || !b || !a.alive || !b.alive || !a.visible || !b.visible || a === b) return false;
        return overlaps(a, b);
      }
      case 'bin': return this.binary(e, ctx);
      default: throw new Error(`unknown value ${e.k}`);
    }
  }

  binary(e, ctx) {
    if (e.op === 'and') return this.truthy(this.eval(e.l, ctx), e.line) && this.truthy(this.eval(e.r, ctx), e.line);
    if (e.op === 'or') return this.truthy(this.eval(e.l, ctx), e.line) || this.truthy(this.eval(e.r, ctx), e.line);
    const l = this.eval(e.l, ctx), r = this.eval(e.r, ctx);
    switch (e.op) {
      case '==': return l === r;
      case '!=': return l !== r;
      case '+':
        if (typeof l === 'string' || typeof r === 'string') return fmt(l) + fmt(r);
        return this.num(l, e.line, '+') + this.num(r, e.line, '+');
      case '-': return this.num(l, e.line, '-') - this.num(r, e.line, '-');
      case '*': return this.num(l, e.line, '*') * this.num(r, e.line, '*');
      case '/': {
        const d = this.num(r, e.line, '/');
        if (d === 0) throw new GloamError(e.line, `You can't divide by zero.`);
        return this.num(l, e.line, '/') / d;
      }
      case 'mod': {
        const d = this.num(r, e.line, 'mod');
        if (d === 0) throw new GloamError(e.line, `You can't do mod 0.`);
        const x = this.num(l, e.line, 'mod');
        return ((x % d) + d) % d;
      }
      case '<': return this.num(l, e.line, '<') < this.num(r, e.line, '<');
      case '>': return this.num(l, e.line, '>') > this.num(r, e.line, '>');
      case '<=': return this.num(l, e.line, '<=') <= this.num(r, e.line, '<=');
      case '>=': return this.num(l, e.line, '>=') >= this.num(r, e.line, '>=');
      default: throw new Error(`unknown operator ${e.op}`);
    }
  }
}

export { parseNotes };
