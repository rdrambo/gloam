// Launch game 5: Lantern maze. Chasing and a light radius.
import { bigMap } from './util.js';

export default {
  gloam: 1,
  id: 'lantern',
  name: 'Lantern maze',
  about: 'Only your lantern lights the maze. Light all five candles, and keep away from the ghosts: they follow your light.',
  controls: 'Arrows walk.',
  teaches: 'chasing, a light radius',
  tweaks: [
    { text: 'Make your lantern brighter', find: 'set light to 36', from: '36', to: '70' },
    { text: 'Make the ghosts slower', find: 'set ghostspeed to 0.4', from: '0.4', to: '0.15' },
    { text: 'Start with 9 lives', find: 'set lives to 3', from: '3', to: '9' },
  ],
  code: `# LANTERN MAZE
# Only your lantern lights the maze. Find and light all 5 candles.
# The ghosts can float through walls, and they follow your light!
# Arrows walk.

when start
  # ---- try changing these ----
  set lives to 3
  set light to 36        # how far your lantern shines, in pixels
  set ghostspeed to 0.4  # how fast ghosts float toward you
  set walk to 1.5        # how fast you walk
  # ----------------------------
  set score to 0
  set candles_lit to 0
  set background to 0
  # The maze squares are 16 pixels. You and the ghosts are 12, so you fit down the halls.
  spawn hero at 18, 18
  set hero.w to 12
  set hero.h to 12
  set hero.glow to light
  # five candles to light
  spawn candle at 160, 16
  spawn candle at 48, 48
  spawn candle at 96, 64
  spawn candle at 160, 80
  spawn candle at 16, 96
  for each candle
    set it.lit to no
  end
  # three ghosts
  spawn ghost at 146, 50
  spawn ghost at 82, 98
  spawn ghost at 114, 18
  for each ghost
    set it.w to 12
    set it.h to 12
    set it.glow to 5    # a ghost glows just enough to see its eyes in the dark
    set it.homex to it.x  # remember where it started
    set it.homey to it.y
  end
  play music "creep"
end

# Walking. "move" won't let you through the maze walls.
every tick
  if button left then move hero left walk
  if button right then move hero right walk
  if button up then move hero up walk
  if button down then move hero down walk
end

# Ghosts. Inside your light they chase you. Outside it they drift about.
# They change x and y straight away instead of using "move",
# and that's why walls can't stop them.
every tick
  for each ghost
    if distance it to hero < light
      set it.dx to 0
      set it.dy to 0
      if hero.x > it.x then change it.x by ghostspeed
      if hero.x < it.x then change it.x by 0 - ghostspeed
      if hero.y > it.y then change it.y by ghostspeed
      if hero.y < it.y then change it.y by 0 - ghostspeed
    end
    # keep them on the screen
    if it.x < 4 then set it.dx to 0.3
    if it.x > 176 then set it.dx to -0.3
    if it.y < 4 then set it.dy to 0.3
    if it.y > 112 then set it.dy to -0.3
  end
end

# Every 2 seconds the drifting ghosts pick a new way to drift.
every 2 seconds
  for each ghost
    set it.dx to (random -3 to 3) / 10
    set it.dy to (random -3 to 3) / 10
  end
end

when hero touches candle
  if not other.lit
    set other.lit to yes
    set other.look to "candle_lit"
    set other.glow to 22
    change candles_lit by 1
    change score by 100
    play sound "light"
    if candles_lit is 5
      # all the candles are lit: the ghosts fade away
      for each ghost
        remove it
      end
      set hero.glow to 0
      say "the maze is bright!"
      wait 1
      you win
    end
  end
end

when ghost touches hero
  change lives by -1
  play sound "ghost"
  if lives is 0 then game over
  # you go back to the start, the ghosts go home, and you blink for a moment
  move other to 18, 18
  for each ghost
    move it to it.homex, it.homey
  end
  repeat 8 times
    hide hero
    wait 3 ticks
    show hero
    wait 3 ticks
  end
end

# A bonus for every second you're quick.
every 1 seconds
  if score > 0 then change score by -1
end
`,
  sprites: {
    hero: [
      '....ffff........',
      '...f6666f.......',
      '...f6006f.......',
      '...f6666f.......',
      '....aaaa..f.....',
      '..aaaaaaa6f6....',
      '..a.aaaa.ff.....',
      '..l.aaaa........',
      '....aaaa........',
      '....3..3........',
      '....3..3........',
      '...kk..kk.......',
      '................',
      '................',
      '................',
      '................',
    ],
    ghost: [
      '...666666.......',
      '..66666666......',
      '.6660660666.....',
      '.6660660666.....',
      '.66666666666....',
      '.666600666666...',
      '.66666666666....',
      '.6666666666.....',
      '.666666666......',
      '.6.66.66.6......',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
    candle: [
      '................',
      '................',
      '................',
      '.......7........',
      '.......7........',
      '......666.......',
      '......666.......',
      '......666.......',
      '......666.......',
      '......666.......',
      '.....66666......',
      '....7777777.....',
      '...777777777....',
      '................',
      '................',
      '................',
    ],
    candle_lit: [
      '.......f........',
      '......fgf.......',
      '......fhf.......',
      '.......f........',
      '.......7........',
      '......666.......',
      '......666.......',
      '......666.......',
      '......666.......',
      '......666.......',
      '.....66666......',
      '....7777777.....',
      '...777777777....',
      '................',
      '................',
      '................',
    ],
  },
  tiles: {
    w: ['88888887', '87777778', '87888878', '87888878', '87888878', '87888878', '87777778', '78888888'],
    f: ['22222222', '22222222', '22232222', '22222222', '22222222', '22222232', '22222222', '22222222'],
  },
  solid: 'w',
  map: bigMap([
    'wwwwwwwwwwww',
    'wfffffwffffw',
    'wfwwwfwfwwfw',
    'wfwfffffffww',
    'wfwfwwfwwffw',
    'wfffwfffwffw',
    'wfwfffwfffww',
    'wwwwwwwwwwww',
  ]),
  sounds: {
    light: { voice: 'soft', notes: 'G5 B5 D6:2' },
  },
  music: {
    creep: { voice: 'wobble', notes: 'A3:2 - C4 - B3:2 - E3:3 - - A3:2 - C4 - D4:2 - B3:3 - - -' },
  },
};
