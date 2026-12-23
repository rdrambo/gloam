// Launch game 1: Firefly jar. Moving, touching, score.
import { fenced, sprinkle, small } from './util.js';

export default {
  gloam: 1,
  id: 'firefly',
  name: 'Firefly jar',
  about: 'Catch fireflies in your jar before the sun comes up. Gold ones are worth 5.',
  controls: 'Arrows walk.',
  teaches: 'moving, touching, score',
  tweaks: [
    { text: 'Make the night longer', find: 'set night to 60', from: '60', to: '120' },
    { text: 'Walk faster', find: 'set speed to 2', from: '2', to: '4' },
    { text: 'Fill the field with fireflies', find: 'set flies to 6', from: '6', to: '14' },
  ],
  code: `# FIREFLY JAR
# Catch fireflies in your jar before the sun comes up!
# Arrows walk. A firefly is 1 point. A gold one is 5.

when start
  # ---- try changing these ----
  set night to 60    # seconds until the sun comes up
  set speed to 2     # how fast you walk
  set flies to 6     # how many fireflies fly at once
  # ----------------------------
  set score to 0
  set time to night
  spawn kid at 88, 90
  set kid.glow to 30    # your jar lights up a circle round you
  repeat flies times
    do new_firefly
  end
  play music "crickets"
end

# Makes one firefly somewhere in the field. About one in ten is gold.
to new_firefly
  spawn firefly at random 16 to 168, random 16 to 100
  set last.w to 8       # fireflies are small, so their hit box is too
  set last.h to 8
  set last.glow to 8    # every firefly glows a little
  set last.gold to no
  if random 1 to 10 is 1
    set last.gold to yes
    set last.look to "goldfly"
    set last.glow to 14
  end
end

# Walking. "move" won't walk you through the fence.
every tick
  if button left then move kid left speed
  if button right then move kid right speed
  if button up then move kid up speed
  if button down then move kid down speed
  write "dawn in " + time at 4, 121 in 7
end

# Twice a second, every firefly picks a new way to flutter.
every 15 ticks
  for each firefly
    set it.dx to (random -10 to 10) / 10
    set it.dy to (random -10 to 10) / 10
  end
end

# A firefly that gets near the fence turns back.
every tick
  for each firefly
    if it.x < 12 then set it.dx to 1
    if it.x > 172 then set it.dx to -1
    if it.y < 12 then set it.dy to 1
    if it.y > 108 then set it.dy to -1
  end
end

# Caught one!
when kid touches firefly
  if other.gold
    change score by 5
    play sound "gold"
  else
    change score by 1
    play sound "catch"
  end
  remove other
  do new_firefly
end

# The clock. When it runs out, the sun is up.
every 1 seconds
  change time by -1
  if time is 10
    say "the sky is getting light..."
    set kid.glow to 60
  end
  if time <= 0
    for each firefly
      set it.glow to 0
    end
    set kid.glow to 0
    set background to 4
    you win
  end
end
`,
  sprites: {
    kid: [
      '................',
      '.....kkkkk......',
      '....kkkkkkk.....',
      '....kl0ll0k.....',
      '....kllllll.....',
      '.....llhhl......',
      '......lll.......',
      '....aaaaaaa.....',
      '...aaaaaaaaa.55.',
      '...la.aaaa.al5c5',
      '...l..aaaa..55c5',
      '......aaaa...555',
      '......3333......',
      '......3..3......',
      '......3..3......',
      '.....kk..kk.....',
    ],
    firefly: small([
      '.55..55.',
      '.555555.',
      '..5225..',
      '...22...',
      '..cccc..',
      '..cccc..',
      '...cc...',
      '........',
    ]),
    goldfly: small([
      '.66..66.',
      '.666666.',
      '..6kk6..',
      '...kk...',
      '..ffff..',
      '.ffffff.',
      '..ffff..',
      '...ff...',
    ]),
  },
  tiles: {
    g: ['eeeeeeee', 'eeeeedee', 'eeeeeeee', 'edeeeeee', 'eeeeeeee', 'eeeeeede', 'eeeeeeee', 'eeedeeee'],
    w: ['eeeeeeee', 'eee5eeee', 'ee5f5eee', 'eee5eeee', 'eeedeeee', 'eeedeeee', 'eeeeeeee', 'eeeeeeee'],
    f: ['k..k..k.', 'kllkllkl', 'k..k..k.', 'k..k..k.', 'kllkllkl', 'k..k..k.', 'k..k..k.', 'eeeeeeee'],
  },
  solid: 'f',
  map: sprinkle(fenced('g', 'f'), 'w', 11, 'g'),
  sounds: {
    catch: { voice: 'soft', notes: 'G5 C6' },
    gold: { voice: 'square', notes: 'C6 E6 G6 C6:2' },
  },
  music: {
    crickets: { voice: 'soft', notes: 'E4:2 G4 A4:2 G4 E4:3 - D4:2 E4 G4:3 - - -' },
  },
};
