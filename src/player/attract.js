// Attract mode: while nobody is playing, a launch game plays itself behind its title and high scores.
// Node can run it: it only uses the machine and the raster renderer.
import { Machine } from '../machine/machine.js';
import { render, attract } from '../render/raster.js';
import { readScores } from '../machine/scores.js';

const REST = 90; // ticks to show the end of a run before the bot starts again

// makeBot() -> (machine, tick) => buttons. storage holds the real high scores (the bot's own scores are never saved).
export function createAttract(cart, makeBot, { storage, seed = 1 } = {}) {
  let m, bot, t, endAt, runs = 0, shown = 0;
  function fresh() {
    m = new Machine(cart, { seed: seed + runs++ }); // its own throwaway storage
    bot = makeBot();
    t = 0;
    endAt = null;
  }
  fresh();
  return {
    get machine() { return m; },
    get runs() { return runs; },
    step() {
      shown++;
      if (m.state === 'running') {
        m.setButtons(bot(m, t));
        m.step();
        t++;
        return;
      }
      if (endAt === null) endAt = shown;
      if (shown - endAt > REST) fresh();
    },
    draw(buf) {
      render(m, buf);
      return attract(buf, cart.name, storage ? readScores(storage, cart.name) : [], shown);
    },
  };
}

// True on the tick a button goes down, so a button still held from before doesn't start a game.
export function pressedNow(now, before) {
  return Object.keys(now).some((k) => now[k] && !(before && before[k]));
}
