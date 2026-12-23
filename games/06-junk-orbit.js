// Launch game 6: Junk orbit. Angles and momentum.
import { turn } from '../src/editor/pixels.js';

const pad = (rows) => Array.from({ length: 16 }, (_, y) => String(rows[y] || '').padEnd(16, '.'));
// Two drawings of the ship: nose up, and nose up-and-right. Turning them gives all 8 ways.
const UP = [
  '.....66.....',
  '.....66.....',
  '....6nn6....',
  '....6nn6....',
  '...66nn66...',
  '...666666...',
  '..66666666..',
  '..6n6666n6..',
  '.66n6666n66.',
  '.66..hh..66.',
  '.6...ff...6.',
  '............',
];
const UPRIGHT = [
  '............',
  '.........666',
  '.......66nn6',
  '.....666nn6.',
  '...6666nn6..',
  '..66666666..',
  '.hf66666....',
  '..hf6666....',
  '...66.66....',
  '...6..66....',
  '..6...6.....',
  '............',
];
const ships = {};
let a = UP, b = UPRIGHT;
for (let d = 0; d < 8; d += 2) {
  ships[`ship${d}`] = pad(a);
  ships[`ship${d + 1}`] = pad(b);
  a = turn(a);
  b = turn(b);
}

export default {
  gloam: 1,
  id: 'junk',
  name: 'Junk orbit',
  about: 'Spin and thrust your little ship through drifting space junk. Big junk breaks into bits. Clear three waves.',
  controls: 'Left and right spin. Up thrusts. A shoots.',
  teaches: 'angles, momentum',
  tweaks: [
    { text: 'Make the engine stronger', find: 'set thrust to 0.08', from: '0.08', to: '0.2' },
    { text: 'Spin faster', find: 'set turnspeed to 5', from: '5', to: '2' },
    { text: 'Start with more junk', find: 'set junkcount to 3', from: '3', to: '6' },
  ],
  code: `# JUNK ORBIT
# Clean up the space junk! Big junk breaks into bits when you hit it.
# Left and right spin the ship. Up fires the engine. A shoots.
# There's no air in space, so once you're moving you keep drifting.

when start
  # ---- try changing these ----
  set lives to 3
  set thrust to 0.08   # how hard the engine pushes
  set turnspeed to 5   # ticks between turns when you hold left or right
  set junkcount to 3   # big junk in the first wave
  # ----------------------------
  set score to 0
  set wave to 0
  set dir to 0         # which way the nose points: 0 is up, then round clockwise to 7
  set turntimer to 0
  spawn ship at 90, 58
  set ship.w to 12
  set ship.h to 12
  do aim
  do next_wave
end

# Turns "dir" into ax, ay: how much a push that way moves you across and down.
# Straight ways are 1. Slanted ways are 0.7 across and 0.7 down, so they're not faster.
to aim
  if dir is 0
    set ax to 0
    set ay to -1
  end
  if dir is 1
    set ax to 0.7
    set ay to -0.7
  end
  if dir is 2
    set ax to 1
    set ay to 0
  end
  if dir is 3
    set ax to 0.7
    set ay to 0.7
  end
  if dir is 4
    set ax to 0
    set ay to 1
  end
  if dir is 5
    set ax to -0.7
    set ay to 0.7
  end
  if dir is 6
    set ax to -1
    set ay to 0
  end
  if dir is 7
    set ax to -0.7
    set ay to -0.7
  end
  set ship.look to "ship" + dir   # there's a picture for each way: ship0 to ship7
end

# Each wave has one more big junk than the last. It drifts in from the edges.
to next_wave
  change wave by 1
  if wave > 3 then you win
  say "wave " + wave
  repeat junkcount + wave - 1 times
    spawn junk at random 0 to 176, -14
    set last.dx to (random -10 to 10) / 10
    set last.dy to (random 3 to 10) / 10
    if random 1 to 2 is 1 then set last.dy to 0 - last.dy
    set last.big to yes
  end
end

every tick
  # spin
  change turntimer by -1
  if button right and turntimer <= 0
    set dir to (dir + 1) mod 8
    set turntimer to turnspeed
    do aim
  end
  if button left and turntimer <= 0
    set dir to (dir + 7) mod 8
    set turntimer to turnspeed
    do aim
  end
  # the engine pushes the way the nose points
  if button up
    change ship.dx by ax * thrust
    change ship.dy by ay * thrust
  end
  # a little drag, so you don't zoom off forever
  set ship.dx to ship.dx * 0.97
  set ship.dy to ship.dy * 0.97
  # go off one side, come back on the other
  if ship.x < -12 then set ship.x to 191
  if ship.x > 192 then set ship.x to -11
  if ship.y < -12 then set ship.y to 127
  if ship.y > 128 then set ship.y to -11
  for each junk
    if it.x < -16 then set it.x to 191
    if it.x > 192 then set it.x to -15
    if it.y < -16 then set it.y to 127
    if it.y > 128 then set it.y to -15
  end
end

when button a
  if count bolt < 4
    spawn bolt at ship.x + 4 + ax * 8, ship.y + 4 + ay * 8
    set last.w to 4
    set last.h to 4
    set last.dx to ax * 4 + ship.dx
    set last.dy to ay * 4 + ship.dy
    play sound "pew"
  end
end

when bolt leaves screen
  remove it
end

# A hit! Big junk breaks into two bits that fly apart.
when bolt touches junk
  remove it
  if other.big
    change score by 20
    repeat 2 times
      spawn junk at other.x + 4, other.y + 4
      set last.w to 8
      set last.h to 8
      set last.look to "bit"
      set last.big to no
      set last.dx to (random 3 to 15) / 10
      set last.dy to (random 3 to 15) / 10
      if random 1 to 2 is 1 then set last.dx to 0 - last.dx
      if random 1 to 2 is 1 then set last.dy to 0 - last.dy
    end
  else
    change score by 50
  end
  remove other
  play sound "boom"
  if count junk is 0 then do next_wave
end

# Crash! Back to the middle, and blink: hidden things can't be hit.
when ship touches junk
  change lives by -1
  play sound "ouch"
  if lives is 0 then game over
  move ship to 90, 58
  set ship.dx to 0
  set ship.dy to 0
  repeat 10 times
    hide ship
    wait 3 ticks
    show ship
    wait 3 ticks
  end
end
`,
  sprites: {
    ...ships,
    junk: [
      '.....8888.......',
      '...88777788.....',
      '..8777777778....',
      '.877l77777778...',
      '.87lll7777778.6.',
      '877777777777786.',
      '87777777k777788.',
      '8777777kkk77778.',
      '87777777k7777778',
      '.87777777777778.',
      '.877777l777778..',
      '..87777ll77778..',
      '...8877777788...',
      '.....888888.....',
      '................',
      '................',
    ],
    bit: pad(['..88....', '.8778...', '87l778..', '877778..', '.8778...', '..88....']),
    bolt: pad(['.cc.', 'cccc', 'cccc', '.cc.']),
  },
  tiles: {
    s: ['11111111', '11111111', '11111111', '11161111', '11111111', '11111111', '11111111', '11111111'],
    t: ['11111111', '11111111', '11111111', '11111111', '11111111', '11111111', '11114111', '11111111'],
  },
  map: Array.from({ length: 16 }, (_, y) => Array.from({ length: 24 }, (_, x) => ((x * 7 + y * 11) % 13 === 0 ? 's' : (x * 3 + y * 5) % 17 === 0 ? 't' : '.')).join('')),
  sounds: {
    pew: { voice: 'square', notes: 'E6 B5' },
  },
};
