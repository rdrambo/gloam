// Sound effects and note strings.
import { GloamError } from '../lang/errors.js';

export const VOICES = ['square', 'soft', 'noise', 'wobble'];
export const SFX_BEAT_TICKS = 3;
export const MUSIC_BEAT_TICKS = 6;

export const BUILTIN_SOUNDS = {
  blip: { voice: 'square', notes: 'C6' },
  coin: { voice: 'square', notes: 'B5 E6:2' },
  jump: { voice: 'square', notes: 'C5 E5 G5 C6' },
  shoot: { voice: 'square', notes: 'G6 D6 A5 E5' },
  boom: { voice: 'noise', notes: 'C3:2 A2:2 F2:3' },
  ouch: { voice: 'square', notes: 'E4 C4 A3:2' },
  power: { voice: 'soft', notes: 'C5 E5 G5 C6 E6 G6:2' },
  ghost: { voice: 'wobble', notes: 'A4:2 F4:2 D4:3' },
};

const SEMITONES = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };

// "C4 D#4 Bb3:2 -" -> [{ freq, beats }, ...]. freq is null for a rest.
export function parseNotes(text, name = 'this sound') {
  const out = [];
  for (const raw of String(text).trim().split(/\s+/).filter(Boolean)) {
    const rest = raw.match(/^-(?::(\d+))?$/);
    if (rest) { out.push({ freq: null, beats: rest[1] ? +rest[1] : 1 }); continue; }
    const m = raw.match(/^([A-Ga-g])([#b]?)(\d)(?::(\d+))?$/);
    if (!m) throw new GloamError(0, `I can't read the note "${raw}" in ${name}. Notes look like C4, D#4, Bb3 or C4:2.`);
    let semi = SEMITONES[m[1].toLowerCase()] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
    const midi = (+m[3] + 1) * 12 + semi;
    out.push({ freq: 440 * Math.pow(2, (midi - 69) / 12), beats: m[4] ? +m[4] : 1 });
  }
  return out;
}

export function noteTicks(notes, beatTicks) {
  return notes.reduce((n, x) => n + x.beats * beatTicks, 0);
}
