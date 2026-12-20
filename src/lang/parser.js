// Turns tokens into a program tree, with friendly errors for every mistake it can spot early.
import { lex, BUTTONS, DIRECTIONS } from './lexer.js';
import { GloamError, suggest } from './errors.js';

export const MAX_LINES = 2000;
const STATEMENT_WORDS = [
  'set', 'change', 'if', 'repeat', 'for', 'spawn', 'move', 'remove', 'show', 'hide',
  'say', 'write', 'play', 'stop', 'wait', 'do', 'game', 'you',
];
const RESERVED_NAMES = new Set(['up', 'down', 'left', 'right', 'tick']); // a and b are free to use as names
const BUILTIN_VARS = new Set(['score', 'lives', 'background']);

// First pass: find every kind of thing the program mentions.
function findKinds(tokens) {
  const kinds = new Set();
  const isName = (t) => t && t.type === 'name';
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i], n = tokens[i + 1], n2 = tokens[i + 2];
    if (t.type !== 'kw') {
      if (isName(t) && n && n.value === 'touches') kinds.add(t.value);
      continue;
    }
    if (t.value === 'spawn' && isName(n)) kinds.add(n.value);
    if (t.value === 'count' && isName(n)) kinds.add(n.value);
    if (t.value === 'for' && n && n.value === 'each' && isName(n2)) kinds.add(n2.value);
    if (t.value === 'touches' && isName(n)) kinds.add(n.value);
    if (t.value === 'when' && isName(n) && n2 && n2.value === 'leaves') kinds.add(n.value);
  }
  for (const b of ['up', 'down', 'left', 'right']) kinds.delete(b);
  return kinds;
}

export function parse(source) {
  const lineCount = source.split('\n').length;
  if (lineCount > MAX_LINES) {
    throw new GloamError(0, `This cart has ${lineCount} lines. A GLOAM cart can hold ${MAX_LINES}. Small games are the point!`);
  }
  const tokens = lex(source);
  const kinds = findKinds(tokens);
  let pos = 0;
  const assigned = new Set();
  const reads = [];
  const procCalls = [];
  let eventCtx = null; // what `it` / `other` can mean right now
  let loopDepth = 0;

  const peek = (o = 0) => tokens[pos + o];
  const next = () => tokens[pos++];
  const is = (v, o = 0) => peek(o).value === v && peek(o).type !== 'str';
  const atEol = () => peek().type === 'nl' || peek().type === 'eof';
  const describe = (t) => (t.type === 'nl' || t.type === 'eof' ? 'the end of the line' : `"${t.value}"`);

  function expect(v, hint) {
    const t = peek();
    if (t.value === v && t.type !== 'str') return next();
    throw new GloamError(t.line, hint || `I expected "${v}" here but found ${describe(t)}.`);
  }
  function endLine() {
    const t = peek();
    if (t.type === 'nl') { next(); return; }
    if (t.type === 'eof') return;
    throw new GloamError(t.line, `I didn't expect ${describe(t)} here. Each instruction goes on its own line.`);
  }
  function expectName(what) {
    const t = peek();
    if (t.type === 'name') return next();
    if (t.type === 'kw') throw new GloamError(t.line, `"${t.value}" is a word GLOAM already uses, so it can't be ${what}.`);
    throw new GloamError(t.line, `I expected ${what} here but found ${describe(t)}.`);
  }

  // ---------- things ----------
  function thingRef() {
    const t = peek();
    if (t.type === 'kw' && ['it', 'other', 'last'].includes(t.value)) {
      next();
      checkPronoun(t);
      return { k: t.value, line: t.line };
    }
    if (t.type === 'name') {
      next();
      if (!kinds.has(t.value)) {
        throw new GloamError(t.line, `I don't know a thing called "${t.value}". Things are made with spawn.${suggest(t.value, kinds)}`);
      }
      return { k: 'kind', name: t.value, line: t.line };
    }
    throw new GloamError(t.line, `I expected a thing here (like hero, it or other) but found ${describe(t)}.`);
  }
  function checkPronoun(t) {
    if (t.value === 'other' && eventCtx && eventCtx !== 'touch' && eventCtx !== 'proc') {
      throw new GloamError(t.line, `"other" only means something inside a "when ... touches ..." event.`);
    }
    if (t.value === 'it' && eventCtx && !['touch', 'leave', 'proc'].includes(eventCtx) && loopDepth === 0) {
      throw new GloamError(t.line, `"it" doesn't point at anything here. It works inside "touches", "leaves screen" and "for each".`);
    }
  }
  function kindName() {
    const t = peek();
    if (t.type === 'name' && kinds.has(t.value)) return next().value;
    if (t.type === 'name') return next().value; // first mention, e.g. spawn
    throw new GloamError(t.line, `I expected the name of a kind of thing here but found ${describe(t)}.`);
  }

  // ---------- expressions ----------
  function expr() { return orExpr(); }
  function orExpr() {
    let l = andExpr();
    while (is('or')) { const t = next(); l = { k: 'bin', op: 'or', l, r: andExpr(), line: t.line }; }
    return l;
  }
  function andExpr() {
    let l = notExpr();
    while (is('and')) { const t = next(); l = { k: 'bin', op: 'and', l, r: notExpr(), line: t.line }; }
    return l;
  }
  function notExpr() {
    if (is('not')) { const t = next(); return { k: 'not', e: notExpr(), line: t.line }; }
    return comparison();
  }
  function comparison() {
    const l = additive();
    const t = peek();
    if (is('touches')) {
      next();
      if (l.k !== 'thing') throw new GloamError(t.line, `"touches" needs a thing on each side, like hero touches ghost.`);
      return { k: 'touches', a: l.ref, b: thingRef(), line: t.line };
    }
    noBareThing(l);
    let op = null;
    if (is('is')) { next(); op = is('not') ? (next(), '!=') : '=='; }
    else if (t.type === 'sym' && ['=', '<', '>', '<=', '>='].includes(t.value)) { next(); op = t.value === '=' ? '==' : t.value; }
    if (!op) return l;
    const r = additive();
    noBareThing(r);
    return { k: 'bin', op, l, r, line: t.line };
  }
  function noBareThing(e) {
    if (e.k === 'thing') {
      const n = e.ref.k === 'kind' ? e.ref.name : e.ref.k;
      throw new GloamError(e.line, `"${n}" is a thing, not a number or text. Did you mean ${n}.x?`);
    }
  }
  function additive() {
    let l = multiplicative();
    while (peek().type === 'sym' && (is('+') || is('-'))) {
      const t = next(); noBareThing(l);
      const r = multiplicative(); noBareThing(r);
      l = { k: 'bin', op: t.value, l, r, line: t.line };
    }
    return l;
  }
  function multiplicative() {
    let l = unary();
    while ((peek().type === 'sym' && (is('*') || is('/'))) || is('mod')) {
      const t = next(); noBareThing(l);
      const r = unary(); noBareThing(r);
      l = { k: 'bin', op: t.value, l, r, line: t.line };
    }
    return l;
  }
  function unary() {
    if (peek().type === 'sym' && is('-')) { const t = next(); const e = unary(); noBareThing(e); return { k: 'neg', e, line: t.line }; }
    return postfix();
  }
  function postfix() {
    const e = primary();
    if (e.k === 'thing' && peek().type === 'sym' && is('.')) {
      next();
      const p = peek();
      if (p.type !== 'name' && p.type !== 'kw') throw new GloamError(p.line, `After the dot I expected a value name, like x or speed.`);
      next();
      return { k: 'prop', obj: e.ref, prop: p.value, line: p.line };
    }
    return e;
  }
  function primary() {
    const t = peek();
    if (t.type === 'num') { next(); return { k: 'num', v: t.value, line: t.line }; }
    if (t.type === 'str') { next(); return { k: 'str', v: t.value, line: t.line }; }
    if (t.type === 'sym' && t.value === '(') {
      next(); const e = expr();
      expect(')', `I expected ")" to close the "(" on this line.`);
      return e;
    }
    if (t.type === 'kw') {
      switch (t.value) {
        case 'yes': next(); return { k: 'bool', v: true, line: t.line };
        case 'no': next(); return { k: 'bool', v: false, line: t.line };
        case 'tick': next(); return { k: 'tick', line: t.line };
        case 'it': case 'other': case 'last': next(); checkPronoun(t); return { k: 'thing', ref: { k: t.value, line: t.line }, line: t.line };
        case 'random': {
          next(); const a = additive();
          expect('to', `Write random like this: random 1 to 6.`);
          return { k: 'random', a, b: additive(), line: t.line };
        }
        case 'count': {
          next(); const k = peek();
          if (k.type !== 'name' || !kinds.has(k.value)) throw new GloamError(t.line, `Write count like this: count ghost.`);
          next(); return { k: 'count', kind: k.value, line: t.line };
        }
        case 'distance': {
          next(); const a = thingRef();
          expect('to', `Write distance like this: distance hero to ghost.`);
          return { k: 'distance', a, b: thingRef(), line: t.line };
        }
        case 'abs': next(); return { k: 'abs', e: unary(), line: t.line };
        case 'button': {
          next(); const b = peek();
          if (!BUTTONS.includes(b.value)) throw new GloamError(t.line, `There's no button called ${describe(b)}. Buttons are up, down, left, right, a, b and start.`);
          next(); return { k: 'button', name: b.value, line: t.line };
        }
        default:
          throw new GloamError(t.line, `I expected a number, text or name here but found "${t.value}".`);
      }
    }
    if (t.type === 'name') {
      next();
      if (kinds.has(t.value)) return { k: 'thing', ref: { k: 'kind', name: t.value, line: t.line }, line: t.line };
      if (RESERVED_NAMES.has(t.value)) throw new GloamError(t.line, `"${t.value}" is a button or direction word. Did you mean button ${t.value}?`);
      reads.push(t);
      return { k: 'var', name: t.value, line: t.line };
    }
    throw new GloamError(t.line, `I expected a number, text or name here but found ${describe(t)}.`);
  }

  // ---------- statements ----------
  function target(verb) {
    const t = peek();
    if (t.type === 'kw' && ['it', 'other', 'last'].includes(t.value) || (t.type === 'name' && kinds.has(t.value))) {
      const obj = thingRef();
      if (!is('.')) {
        const n = obj.k === 'kind' ? obj.name : obj.k;
        throw new GloamError(t.line, `You can't ${verb} a whole thing. Try ${verb} ${n}.x or another value.`);
      }
      next();
      const p = peek();
      if (p.type !== 'name' && p.type !== 'kw') throw new GloamError(p.line, `After the dot I expected a value name, like x or speed.`);
      next();
      return { k: 'prop', obj, prop: p.value };
    }
    if (t.type === 'kw' && t.value === 'tick') throw new GloamError(t.line, `"tick" counts by itself. You can read it but not ${verb} it.`);
    const n = expectName('a variable name');
    if (RESERVED_NAMES.has(n.value)) throw new GloamError(n.line, `"${n.value}" is a button or direction word, so it can't be a variable name.`);
    assigned.add(n.value);
    return { k: 'var', name: n.value };
  }

  function block(stops) {
    const body = [];
    for (;;) {
      const t = peek();
      if (t.type === 'eof') return { body, stop: null };
      if (t.type === 'kw' && stops.includes(t.value)) return { body, stop: t.value };
      body.push(statement());
      endLine();
    }
  }
  function statement() {
    const t = peek();
    if (t.type !== 'kw') {
      if (t.type === 'name') {
        throw new GloamError(t.line, `I don't know what "${t.value}" means.${suggest(t.value, STATEMENT_WORDS)}`);
      }
      throw new GloamError(t.line, `I didn't expect ${describe(t)} at the start of a line.`);
    }
    next();
    const line = t.line;
    switch (t.value) {
      case 'set': {
        const tg = target('set');
        expect('to', `Write set like this: set score to 0.`);
        return { k: 'set', target: tg, expr: expr(), line };
      }
      case 'change': {
        const tg = target('change');
        expect('by', `Write change like this: change score by 10.`);
        return { k: 'change', target: tg, expr: expr(), line };
      }
      case 'if': return ifStatement(line);
      case 'repeat': {
        if (is('while')) {
          next(); const cond = expr(); endLine();
          const { body } = block(['end']); closeBlockNoEol('repeat', line);
          return { k: 'while', cond, body, line };
        }
        const count = expr();
        expect('times', `Write repeat like this: repeat 5 times (or repeat while ...).`);
        endLine();
        const { body } = block(['end']); closeBlockNoEol('repeat', line);
        return { k: 'repeat', count, body, line };
      }
      case 'for': {
        expect('each', `Write for each like this: for each ghost.`);
        const kind = kindName(); endLine();
        loopDepth++;
        const { body } = block(['end']);
        loopDepth--;
        closeBlockNoEol('for each', line);
        return { k: 'foreach', kind, body, line };
      }
      case 'spawn': {
        const kind = kindName();
        expect('at', `Write spawn like this: spawn ghost at 20, 30.`);
        const x = expr(); expect(',', `Put a comma between the two numbers, like 20, 30.`); const y = expr();
        let dir = null, speed = null;
        if (is('going')) {
          next(); const d = peek();
          if (!DIRECTIONS.includes(d.value)) throw new GloamError(line, `After "going" put a direction: up, down, left or right.`);
          next(); dir = d.value; speed = expr();
        }
        return { k: 'spawn', kind, x, y, dir, speed, line };
      }
      case 'move': {
        const thing = thingRef();
        const d = peek();
        if (DIRECTIONS.includes(d.value) && d.type === 'name') { next(); return { k: 'move', mode: 'dir', thing, dir: d.value, a: expr(), line }; }
        if (is('toward')) { next(); const goal = thingRef(); return { k: 'move', mode: 'toward', thing, goal, a: expr(), line }; }
        if (is('by') || is('to')) {
          const mode = next().value;
          const a = expr(); expect(',', `Put a comma between the two numbers, like 1, -1.`);
          return { k: 'move', mode, thing, a, b: expr(), line };
        }
        throw new GloamError(line, `Tell me which way to move: left, right, up, down, toward something, by x, y or to x, y.`);
      }
      case 'remove': case 'show': case 'hide':
        return { k: t.value, thing: thingRef(), line };
      case 'say': return { k: 'say', expr: expr(), line };
      case 'write': {
        const e = expr();
        expect('at', `Write it like this: write score at 4, 120.`);
        const x = expr(); expect(',', `Put a comma between the two numbers.`); const y = expr();
        let color = null;
        if (is('in')) { next(); color = expr(); }
        return { k: 'write', expr: e, x, y, color, line };
      }
      case 'play': {
        if (is('sound')) { next(); return { k: 'sound', expr: expr(), line }; }
        if (is('music')) { next(); return { k: 'music', expr: expr(), line }; }
        throw new GloamError(line, `Write play sound "coin" or play music "theme".`);
      }
      case 'stop': expect('music', `Write stop music.`); return { k: 'stopmusic', line };
      case 'wait': {
        const e = expr();
        let unit = 'seconds';
        if (is('ticks') || is('tick') || is('seconds')) unit = next().value === 'seconds' ? 'seconds' : 'ticks';
        return { k: 'wait', expr: e, unit, line };
      }
      case 'do': {
        const n = expectName('the name of a "to" block');
        procCalls.push(n);
        return { k: 'do', name: n.value, line };
      }
      case 'game': expect('over', `Write game over.`); return { k: 'gameover', line };
      case 'you': expect('win', `Write you win.`); return { k: 'youwin', line };
      case 'end':
        throw new GloamError(line, `This "end" doesn't close anything.`);
      case 'else':
        throw new GloamError(line, `This "else" isn't inside an "if" block.`);
      case 'when': case 'every': case 'to':
        throw new GloamError(line, `A "${t.value}" block can't go inside another block. Did you forget an "end" above?`);
      default:
        throw new GloamError(line, `"${t.value}" can't start an instruction.${suggest(t.value, STATEMENT_WORDS)}`);
    }
  }
  function closeBlockNoEol(opener, startLine) {
    const t = peek();
    if (t.type === 'eof' || t.value !== 'end') throw new GloamError(startLine, `You started a "${opener}" block but never wrote "end".`);
    next();
  }
  function ifStatement(line) {
    const cond = expr();
    if (is('then')) {
      next();
      if (!atEol()) {
        const s = statement();
        return { k: 'if', branches: [{ cond, body: [s] }], elseBody: [], line };
      }
    } else if (!atEol()) {
      throw new GloamError(line, `Put "then" after the check, like: if lives is 0 then game over.`);
    }
    endLine();
    const branches = [];
    let elseBody = [];
    let c = cond;
    for (;;) {
      const { body, stop } = block(['else', 'end']);
      branches.push({ cond: c, body });
      if (stop === null) throw new GloamError(line, `You started an "if" block but never wrote "end".`);
      if (stop === 'end') { next(); break; }
      next(); // else
      if (is('if')) {
        next(); c = expr(); if (is('then')) next(); endLine();
        continue;
      }
      endLine();
      const r = block(['end']);
      elseBody = r.body;
      if (r.stop === null) throw new GloamError(line, `You started an "if" block but never wrote "end".`);
      next();
      break;
    }
    return { k: 'if', branches, elseBody, line };
  }

  // ---------- events ----------
  const events = [];
  const procs = new Map();
  while (peek().type !== 'eof') {
    if (peek().type === 'nl') { next(); continue; }
    const t = next();
    const line = t.line;
    let ev;
    if (t.value === 'when' && t.type === 'kw') {
      const a = peek();
      if (is('start')) { next(); ev = { type: 'start' }; eventCtx = 'start'; }
      else if (is('button')) {
        next(); const b = peek();
        if (!BUTTONS.includes(b.value)) throw new GloamError(line, `There's no button called ${describe(b)}. Buttons are up, down, left, right, a, b and start.`);
        next(); ev = { type: 'button', button: b.value }; eventCtx = 'button';
      } else if (a.type === 'name') {
        next();
        if (is('touches')) {
          next(); const b = expectName('the name of a kind of thing');
          ev = { type: 'touch', a: a.value, b: b.value }; eventCtx = 'touch';
        } else if (is('leaves')) {
          next(); expect('screen', `Write it like this: when bullet leaves screen.`);
          ev = { type: 'leave', kind: a.value }; eventCtx = 'leave';
        } else {
          throw new GloamError(line, `I don't know that kind of event. Try "when ${a.value} touches ..." or "when ${a.value} leaves screen".`);
        }
      } else {
        throw new GloamError(line, `I don't know that kind of event.${a.type === 'name' ? suggest(a.value, ['start', 'button']) : ''} Events are when start, when button, when ... touches ..., and when ... leaves screen.`);
      }
    } else if (t.value === 'every' && t.type === 'kw') {
      if (is('tick')) { next(); ev = { type: 'every', ticks: 1 }; }
      else {
        const n = peek();
        if (n.type !== 'num' || n.value <= 0) throw new GloamError(line, `Write every like this: every tick, every 10 ticks or every 2 seconds.`);
        next();
        if (is('ticks') || is('tick')) { next(); ev = { type: 'every', ticks: Math.max(1, Math.round(n.value)) }; }
        else if (is('seconds')) { next(); ev = { type: 'every', ticks: Math.max(1, Math.round(n.value * 30)) }; }
        else throw new GloamError(line, `After the number say ticks or seconds, like every 2 seconds.`);
      }
      eventCtx = 'every';
    } else if (t.value === 'to' && t.type === 'kw') {
      const n = expectName('a name for this block');
      if (procs.has(n.value)) throw new GloamError(line, `There are two "to ${n.value}" blocks. Give one a different name.`);
      ev = { type: 'proc', name: n.value }; eventCtx = 'proc';
    } else {
      throw new GloamError(line, `Instructions need to live inside a "when", "every" or "to" block.`);
    }
    endLine();
    const { body, stop } = block(['end', 'when', 'every', 'to']);
    if (stop !== 'end') {
      const opener = ev.type === 'every' ? 'every' : ev.type === 'proc' ? 'to' : 'when';
      const nested = body.some((b) => ['repeat', 'while', 'foreach'].includes(b.k) || (b.k === 'if' && (b.branches.length > 1 || b.branches[0].body.length > 1 || b.elseBody.length)));
      const hint = nested ? ' Each if, repeat and for each inside it needs its own "end" too.' : '';
      throw new GloamError(line, `You started a "${opener}" block but never wrote "end".${hint}`);
    }
    next(); endLine();
    ev.body = body; ev.line = line; ev.id = events.length + procs.size;
    eventCtx = null;
    if (ev.type === 'proc') procs.set(ev.name, ev); else events.push(ev);
  }

  // ---------- checks that need the whole program ----------
  for (const n of procCalls) {
    if (!procs.has(n.value)) throw new GloamError(n.line, `There's no "to ${n.value}" block.${suggest(n.value, procs.keys())}`);
  }
  for (const r of reads) {
    if (!assigned.has(r.value) && !BUILTIN_VARS.has(r.value)) {
      const known = [...assigned, ...BUILTIN_VARS, ...kinds];
      throw new GloamError(r.line, `You used "${r.value}" but never set it.${suggest(r.value, known)}`);
    }
  }
  return { events, procs, kinds, vars: assigned };
}
