// Launch game 9: Deep dive. Scrolling and a camera (the world moves, not the sub).
import { small } from './util.js';

export default {
  gloam: 1,
  id: 'dive',
  name: 'Deep dive',
  about: 'Steer a little submarine down to the old wreck. Grab air bubbles before your tank runs dry. It gets dark down there.',
  controls: 'Arrows steer. A drops a torpedo to clear jellyfish.',
  teaches: 'scrolling, a camera',
  tweaks: [
    { text: 'Get a bigger air tank', find: 'set airloss to 2', from: '2', to: '1' },
    { text: 'Dive faster', find: 'set sink to 1', from: '1', to: '2' },
    { text: 'Put the wreck deeper', find: 'set goal to 200', from: '200', to: '400' },
  ],
  code: `# DEEP DIVE
# Steer your sub down to the wreck at the bottom of the sea.
# Grab bubbles for air. Dodge rocks and jellyfish. A drops a torpedo.
#
# Here's the trick: the sub never really goes down!
# Everything else moves UP past it, so it looks like you're sinking.
# That's how a game "camera" works: move the world, not the player.

when start
  # ---- try changing these ----
  set lives to 3
  set airloss to 2   # air used each second
  set sink to 1      # how fast you sink (how fast the world goes up)
  set goal to 200    # metres down to the wreck
  # ----------------------------
  set score to 0
  set air to 100
  set depth to 0
  set wreck_coming to no
  set hurt to no
  set background to 10
  spawn sub at 80, 30
  set sub.w to 14
  set sub.h to 10
end

every tick
  if button left then move sub left 1.5
  if button right then move sub right 1.5
  if button up then move sub up 1.5
  if button down then move sub down 1.5
  if sub.x < 0 then set sub.x to 0
  if sub.x > 176 then set sub.x to 176
  if sub.y < 10 then set sub.y to 10
  if sub.y > 90 then set sub.y to 90
  change depth by sink / 10
  # the wreck sits on the sea floor, so it stops rising
  if wreck_coming and wreck.y < 80 then set wreck.dy to 0
  write "air " + air at 4, 121 in 23
  write depth + " m" at 150, 121 in 6
end

# The sea gets darker the deeper you go.
every 1 seconds
  change air by 0 - airloss
  if air <= 0
    say "out of air!"
    wait 1
    game over
  end
  if depth > 60 then set background to 9
  if depth > 110
    set background to 1
    set sub.glow to 44   # switch on the headlight
  end
  if depth > 160 then set background to 0
  if depth >= goal and not wreck_coming
    set wreck_coming to yes
    spawn wreck at 80, 130 going up sink
  end
end

# New things come up from below. "going up sink" makes them rise as fast as you sink.
every 30 ticks
  if not wreck_coming
    spawn rock at random 0 to 176, 130 going up sink
    set last.w to 14
    set last.h to 12
  end
end

every 2 seconds
  if depth > 30 and not wreck_coming
    spawn jelly at random 0 to 176, 130 going up sink
    set last.w to 12
    set last.h to 12
    set last.glow to 10   # jellyfish glow in the deep
    set last.dx to 0.5
  end
  spawn bubble at random 0 to 176, 130 going up sink + 0.5
  set last.w to 10
  set last.h to 10
  set last.glow to 6
end

every 3 seconds
  spawn pearl at random 0 to 176, 130 going up sink
  set last.w to 8
  set last.h to 8
  set last.glow to 8
end

# Jellyfish wiggle from side to side.
every 20 ticks
  for each jelly
    set it.dx to 0 - it.dx
  end
end

# Anything that floats off the top is gone for good.
when rock leaves screen
  remove it
end

when jelly leaves screen
  remove it
end

when bubble leaves screen
  remove it
end

when pearl leaves screen
  remove it
end

when torpedo leaves screen
  remove it
end

when sub touches bubble
  remove other
  change air by 25
  if air > 100 then set air to 100
  play sound "gulp"
end

when sub touches pearl
  remove other
  change score by 50
  play sound "coin"
end

when button a
  if count torpedo < 2
    spawn torpedo at sub.x + 5, sub.y + 10 going down 3
    set last.w to 4
    set last.h to 8
  end
end

when torpedo touches jelly
  remove it
  remove other
  change score by 20
  play sound "boom"
end

when torpedo touches rock
  remove it
end

when sub touches rock
  do bump
end

when sub touches jelly
  do bump
end

# Ouch! Lose a life, and blink for a moment so you can get clear.
# "hurt" stops one bump from costing lots of lives while you're still blinking.
to bump
  if not hurt
    set hurt to yes
    change lives by -1
    play sound "ouch"
    if lives is 0 then game over
    repeat 8 times
      hide sub
      wait 3 ticks
      show sub
      wait 3 ticks
    end
    set hurt to no
  end
end

when sub touches wreck
  change score by air * 5   # leftover air is bonus points
  say "you found the wreck!"
  wait 1
  you win
end
`,
  sprites: {
    sub: small([
      '.....88.......',
      '.....ff.......',
      '..ffffffffff..',
      '.ffnn6fnn6fff.',
      'fffnnffnnffff6',
      'ffffffffffff6.',
      '.ffffffffffff6',
      '..gggggggggg..',
      '..............',
      '..............',
    ]),
    rock: small([
      '....8888......',
      '..88777788....',
      '.8777777778...',
      '877777l77778..',
      '8777777777778.',
      '877l777777778.',
      '.87777777l78..',
      '..888888888...',
    ]),
    jelly: small([
      '...mmmmmm...',
      '..m555555m..',
      '.m55m55m55m.',
      '.mmmmmmmmmm.',
      '..m.m..m.m..',
      '..m.m..m.m..',
      '.m..m..m..m.',
      '.m.m....m.m.',
      '..m......m..',
    ]),
    bubble: small(['..6666....', '.6....6...', '6.66...6..', '6.6....6..', '6......6..', '.6....6...', '..6666....']),
    pearl: small(['..6666..', '.666666.', '66566666', '65666666', '66666666', '.666666.', '..6666..']),
    torpedo: small(['.7.', '777', '777', '777', '777', '.h.', '.f.']),
    wreck: [
      '.........k......',
      '.........k......',
      '........kkk.....',
      '.......k.k.k....',
      '......k..k..k...',
      '.....k...k...k..',
      'kkkkkkkkkkkkkkkk',
      'kllllllllllllllk',
      'kl00ll00ll00lllk',
      'kllllllllllllllk',
      '.kllllllfllllll.',
      '..kllllfffllllk.',
      '...kkkkkkkkkkk..',
      '................',
      '................',
      '................',
    ],
  },
  sounds: {
    gulp: { voice: 'soft', notes: 'C5 G5' },
  },
};
