// Launch game 7: Last light. Timers and resources.
import { sprinkle, small } from './util.js';

const woods = sprinkle(sprinkle(Array.from({ length: 16 }, () => 'g'.repeat(24)), 't', 23, 'g'), 'p', 17, 'g')
  .map((r, y) => (y >= 5 && y <= 10 ? r.slice(0, 8) + 'gggggggg' + r.slice(16) : r)); // a clearing round the fire

export default {
  gloam: 1,
  id: 'lastlight',
  name: 'Last light',
  about: 'Keep the campfire burning until dawn. Gather sticks in the dark woods. Things creep closer as the fire dims.',
  controls: 'Arrows walk. Walk over sticks to pick them up. A by the fire throws them on.',
  teaches: 'timers, resources',
  tweaks: [
    { text: 'Carry more sticks at once', find: 'set carry to 3', from: '3', to: '6' },
    { text: 'Make the fire burn slower', find: 'set burn to 2', from: '2', to: '1' },
    { text: 'Make the night shorter', find: 'set night to 90', from: '90', to: '30' },
  ],
  code: `# LAST LIGHT
# Keep the campfire burning until the sun comes up.
# Walk into the dark to find sticks. Press A by the fire to throw them on.
# Things live in these woods. They creep up to the edge of the light...

when start
  # ---- try changing these ----
  set night to 90   # seconds until dawn
  set burn to 2     # how much fire burns away each second
  set carry to 3    # how many sticks you can hold
  # ----------------------------
  set score to 0
  set fire to 60        # the fire's fuel, from 0 to 100
  set holding to 0      # sticks in your arms
  set time to night
  spawn campfire at 88, 56
  spawn hero at 88, 80
  set hero.w to 12
  set hero.h to 12
  set hero.glow to 14   # you can just see round your feet
  repeat 6 times
    do new_stick
  end
  play music "night"
end

# A stick somewhere out in the woods: above the clearing or below it.
to new_stick
  if random 1 to 2 is 1
    spawn stick at random 8 to 176, random 10 to 28
  else
    spawn stick at random 8 to 176, random 88 to 110
  end
  set last.w to 10
  set last.h to 6
  set last.glow to 3    # a tiny glint, so you can spot it
end

every tick
  if button left then move hero left 1.5
  if button right then move hero right 1.5
  if button up then move hero up 1.5
  if button down then move hero down 1.5
  # don't walk off the edge of the woods
  if hero.x < 0 then set hero.x to 0
  if hero.x > 180 then set hero.x to 180
  if hero.y < 8 then set hero.y to 8
  if hero.y > 108 then set hero.y to 108
  # the fire's light reaches further the more fuel it has
  set campfire.glow to 16 + fire / 2
  write "sticks " + holding + "/" + carry at 4, 121 in 21
  write "fire " + fire at 80, 121 in 16
  write "dawn " + time at 150, 121 in 7
end

# Every second the fire burns down and the night gets shorter.
every 1 seconds
  change fire by 0 - burn
  change time by -1
  if fire <= 0
    set campfire.glow to 0
    say "the fire went out..."
    wait 1
    game over
  end
  if time <= 0
    for each eyes
      remove it
    end
    set campfire.glow to 0
    set hero.glow to 0
    set background to 3
    change score by fire    # leftover fuel is bonus points
    you win
  end
end

when hero touches stick
  if holding < carry
    remove other
    change holding by 1
    play sound "pick"
  end
end

# Throw your sticks on the fire.
when button a
  if holding > 0 and distance hero to campfire < 30
    change fire by holding * 15
    if fire > 100 then set fire to 100
    change score by holding * 10
    set holding to 0
    play sound "whoosh"
  end
end

# More sticks fall from the trees, and more things wake up as the night goes on.
every 3 seconds
  if count stick < 6 then do new_stick
  if count eyes < 2 + tick / 900
    if random 1 to 2 is 1
      spawn eyes at random 0 to 176, -10
    else
      spawn eyes at -10, random 10 to 110
    end
    set last.w to 12
    set last.h to 8
    set last.glow to 4   # all you see of them is their eyes
  end
end

# The things creep toward the fire, but they hate the light:
# outside it they creep closer, inside it they back away.
every tick
  for each eyes
    if distance it to campfire > campfire.glow + 10
      move it toward campfire 0.4
    else
      move it toward campfire -0.7
    end
  end
end

# Caught in the dark! You drop your sticks and run back to the fire.
when eyes touches hero
  if distance hero to campfire > campfire.glow
    set holding to 0
    play sound "ghost"
    say "eek!"
    move hero to 88, 80
    move it toward campfire -30
  end
end
`,
  sprites: {
    hero: small([
      '...kkkk.',
      '..kllllk',
      '..l0ll0l',
      '..llllll',
      '...dddd.',
      '.dddddddd',
      '.l.dddd.l',
      '...dddd.',
      '...k..k.',
      '...k..k.',
      '..kk..kk',
    ].map((r) => r.slice(0, 12))),
    campfire: [
      '................',
      '.......f........',
      '......fgf.......',
      '.....fggf.......',
      '....fgghgf..f...',
      '...fgghhggf.f...',
      '..fgghhhhgf.....',
      '..fghhffhhgf....',
      '..fghf66fhgf....',
      '..fghf66fhgf....',
      '...fhhffhhf.....',
      '.kk.ffffff.kk...',
      '..kkkllllkkk....',
      '.lkkkllllkkkl...',
      '..88..88..88....',
      '................',
    ],
    stick: small(['.......k.', '..kkkkkl', 'klllkk..', 'kk......']),
    eyes: small(['............', '.hhh....hhh.', 'hh6h...hh6h.', '.hhh....hhh.']),
  },
  tiles: {
    g: ['eeeeeeee', 'eeeeedee', 'eeeeeeee', 'eedeeeee', 'eeeeeeee', 'eeeeeede', 'eeeeeeee', 'eeeeeeee'],
    p: ['eeeeeeee', 'eeekeeee', 'eekkkeee', 'eeekeeee', 'eeeeeeee', 'eeeeeeee', 'eeeeeeee', 'eeeeeeee'],
    t: ['eekkkkee', 'ekkklkke', 'ekklkkke', 'eekkkkee', 'eeekkeee', 'eeekkeee', 'eeekkeee', 'eekkkkee'],
  },
  map: woods,
  sounds: {
    pick: { voice: 'noise', notes: 'G5' },
    whoosh: { voice: 'noise', notes: 'C4 E4 G4 C5' },
  },
  music: {
    night: { voice: 'soft', notes: 'D4:3 - F4 E4:3 - - A3:3 - C4 D4:4 - - - -' },
  },
};
