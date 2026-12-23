// Plays GLOAM sounds with Web Audio. Browser only. Four voices: three for effects, one for music.
import { parseNotes, SFX_BEAT_TICKS, MUSIC_BEAT_TICKS } from '../machine/sounds.js';
import { TICKS_PER_SECOND } from '../machine/palette.js';

const TICK = 1 / TICKS_PER_SECOND;

export function createAudio() {
  let ac = null;
  let unlocked = false;
  let noiseBuf = null;
  const effectFree = [0, 0, 0]; // time each effect voice is free again
  let musicTimer = null;
  let musicNodes = [];
  const cache = new Map();

  function ensure() {
    if (ac) return ac;
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AC) return null;
    ac = new AC();
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return ac;
  }

  function notesOf(def) {
    const key = def.voice + '|' + def.notes;
    if (!cache.has(key)) cache.set(key, parseNotes(def.notes));
    return cache.get(key);
  }

  function playNote(voice, freq, start, dur, gainValue, nodes) {
    const g = ac.createGain();
    g.gain.setValueAtTime(0, start);
    g.gain.linearRampToValueAtTime(gainValue, start + 0.005);
    g.gain.setValueAtTime(gainValue, start + dur * 0.7);
    g.gain.linearRampToValueAtTime(0, start + dur);
    g.connect(ac.destination);
    let src;
    if (voice === 'noise') {
      src = ac.createBufferSource();
      src.buffer = noiseBuf;
      src.loop = true;
      const f = ac.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = freq * 2;
      src.connect(f); f.connect(g);
    } else {
      src = ac.createOscillator();
      src.type = voice === 'soft' ? 'triangle' : 'square';
      src.frequency.value = freq;
      if (voice === 'wobble') {
        const lfo = ac.createOscillator();
        const depth = ac.createGain();
        lfo.frequency.value = 6;
        depth.gain.value = freq * 0.03;
        lfo.connect(depth); depth.connect(src.frequency);
        lfo.start(start); lfo.stop(start + dur);
        if (nodes) nodes.push(lfo);
      }
      src.connect(g);
    }
    src.start(start);
    src.stop(start + dur + 0.01);
    if (nodes) nodes.push(src);
  }

  function schedule(def, start, beatTicks, gain, nodes) {
    let t = start;
    for (const n of notesOf(def)) {
      const dur = n.beats * beatTicks * TICK;
      if (n.freq) playNote(def.voice, n.freq, t, dur, def.voice === 'square' ? gain * 0.5 : gain, nodes);
      t += dur;
    }
    return t;
  }

  return {
    // Phones only allow sound after a tap. Call this from any tap or key press.
    unlock() {
      const c = ensure();
      if (!c) return;
      if (c.state === 'suspended') c.resume();
      if (!unlocked) {
        unlocked = true;
        const src = c.createBufferSource(); // a silent blip wakes up older iPhones
        src.buffer = c.createBuffer(1, 1, 22050);
        src.connect(c.destination);
        src.start(0);
      }
    },
    sound(def) {
      if (!ensure()) return;
      const now = ac.currentTime;
      let v = effectFree.findIndex((f) => f <= now);
      if (v < 0) v = effectFree.indexOf(Math.min(...effectFree)); // steal the voice that frees up soonest
      effectFree[v] = schedule(def, now, SFX_BEAT_TICKS, 0.25);
    },
    music(def) {
      this.stopMusic();
      if (!ensure()) return;
      const loop = (start) => {
        const end = schedule(def, start, MUSIC_BEAT_TICKS, 0.15, musicNodes);
        musicTimer = setTimeout(() => loop(end), Math.max(0, (end - ac.currentTime - 0.2) * 1000));
      };
      loop(ac.currentTime + 0.02);
    },
    stopMusic() {
      clearTimeout(musicTimer);
      for (const n of musicNodes) { try { n.stop(); } catch { /* already stopped */ } }
      musicNodes = [];
    },
  };
}
