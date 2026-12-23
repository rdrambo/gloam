// Tapping out notes for the sound editor. A sound is a voice plus a note string like "C5 E5 G5:2".
import { parseNotes, VOICES } from '../machine/sounds.js';

// The keys on the editor's little keyboard, low to high: C4 up to C6.
export const KEYBOARD = (() => {
  const names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const out = [];
  for (let oct = 3; oct <= 5; oct++) for (const n of names) out.push(`${n}${oct}`);
  out.push('C6');
  return out;
})();

const split = (notes) => String(notes || '').trim().split(/\s+/).filter(Boolean);

export const addNote = (notes, note) => [...split(notes), note].join(' ');
export const addRest = (notes) => addNote(notes, '-');
export const undoNote = (notes) => split(notes).slice(0, -1).join(' ');

// Makes the last note one beat longer (C5 -> C5:2 -> C5:3 ...), up to 8 beats.
export function holdLast(notes) {
  const parts = split(notes);
  if (!parts.length) return '';
  const m = parts[parts.length - 1].match(/^(.*?)(?::(\d+))?$/);
  const beats = Math.min(8, (m[2] ? +m[2] : 1) + 1);
  parts[parts.length - 1] = `${m[1]}:${beats}`;
  return parts.join(' ');
}

// A friendly problem with a sound, or '' if it plays.
export function soundProblem(def) {
  if (!def || !VOICES.includes(def.voice)) return `Pick a voice: ${VOICES.join(', ')}.`;
  if (!split(def.notes).length) return 'Tap some notes first.';
  try { parseNotes(def.notes); } catch (e) { return e.friendly || e.message; }
  return '';
}

export { VOICES };
