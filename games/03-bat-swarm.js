// Launch game 3: Bat swarm. Spawning, shooting, waves.

export default {
  gloam: 1,
  id: 'bats',
  name: 'Bat swarm',
  about: 'Bats hang in a swarm over the old tower and dive at you. Clear five waves.',
  controls: 'Left and right move. A shoots. Diving bats are worth more.',
  teaches: 'spawning, shooting, waves',
  tweaks: [
    { text: 'Let more shots fly at once', find: 'set maxshots to 2', from: '2', to: '6' },
    { text: 'Make the bats dive more often', find: 'set divegap to 2', from: '2', to: '0.5' },
    { text: 'Play just one wave', find: 'set waves to 5', from: '5', to: '1' },
  ],
  code: `# BAT SWARM
# Bats hang over the old tower and swoop down at you.
# Left and right move, A shoots. Clear 5 waves to win.

when start
  # ---- try changing these ----
  set lives to 3
  set shipspeed to 3   # how fast you slide
  set maxshots to 2    # how many shots can fly at once
  set divegap to 2     # seconds between bat dives
  set waves to 5       # waves to clear before you win
  # ----------------------------
  set score to 0
  set wave to 0
  set sway to 0
  set swaydir to 0.5
  set divetimer to 60
  set background to 1
  spawn ship at 88, 108
  do next_wave
end

# A new wave: each one has 2 more bats than the last, in rows of 6.
to next_wave
  change wave by 1
  if wave > waves then you win
  say "wave " + wave
  set n to 0
  repeat 4 + wave * 2 times
    set row to (n - (n mod 6)) / 6
    spawn bat at 20 + (n mod 6) * 26, 0 - 16 - row * 14
    set last.homex to 20 + (n mod 6) * 26
    set last.homey to 12 + row * 14
    set last.diving to no
    change n by 1
  end
end

every tick
  if button left then move ship left shipspeed
  if button right then move ship right shipspeed
  if ship.x < 0 then set ship.x to 0
  if ship.x > 176 then set ship.x to 176
  # the swarm sways from side to side
  change sway by swaydir
  if sway > 12 then set swaydir to -0.5
  if sway < -12 then set swaydir to 0.5
  for each bat
    if it.diving
      # aim at the ship, then drop
      if it.y < 70
        move it toward ship 2
      else
        move it down 3
      end
    else
      # fly back to its place in the swarm
      set it.x to it.homex + sway
      if it.y < it.homey then change it.y by 2
    end
  end
end

# Every so often, one bat picked at random dives.
every tick
  change divetimer by -1
  if divetimer <= 0 and count bat > 0
    set divetimer to divegap * 30 - wave * 5   # later waves dive more often
    if divetimer < 10 then set divetimer to 10
    set pick to random 1 to count bat
    set k to 0
    for each bat
      change k by 1
      if k is pick
        set it.diving to yes
        play sound "screech"
      end
    end
  end
end

# A bat that dives off the bottom comes back in from the top.
when bat leaves screen
  if it.diving
    set it.diving to no
    set it.y to -16
  end
end

when button a
  if count shot < maxshots
    spawn shot at ship.x + 6, ship.y going up 5
    set last.w to 4
    play sound "shoot"
  end
end

when shot leaves screen
  remove it
end

when shot touches bat
  remove it
  if other.diving
    change score by 30
  else
    change score by 10
  end
  remove other
  play sound "boom"
  if count bat is 0 then do next_wave
end

# A bat got you! Blink for a second: hidden things can't be touched.
when bat touches ship
  remove it
  change lives by -1
  play sound "ouch"
  if lives is 0 then game over
  if count bat is 0 then do next_wave
  repeat 5 times
    hide ship
    wait 3 ticks
    show ship
    wait 3 ticks
  end
end
`,
  sprites: {
    ship: [
      '.......66.......',
      '.......66.......',
      '......6nn6......',
      '......6nn6......',
      '.....66nn66.....',
      '.....6n66n6.....',
      '....66n66n66....',
      '...666666666 6..'.replace(' ', '6'),
      '..66n666666n66..',
      '.66nn666666nn66.',
      '666n66666666n666',
      '66.....hh.....66',
      '.......ff.......',
      '................',
      '................',
      '................',
    ],
    bat: [
      '................',
      '................',
      '.4............4.',
      '.44..4....4..44.',
      '.444.44..44.444.',
      '.44444444444444.',
      '4444444444444444',
      '444.44h44h44.444',
      '44..44444444..44',
      '4....464464....4',
      '......4444......',
      '.......44.......',
      '................',
      '................',
      '................',
      '................',
    ],
    shot: ['.ff.', 'f66f', 'f66f', '.ff.', '.ff.', '..f.', ...Array(10).fill('')].map((r) => r.padEnd(16, '.')),
  },
  tiles: {
    s: ['11111111', '11111111', '11161111', '11111111', '11111111', '11111115', '11111111', '11111111'],
    t: ['88888888', '87888878', '88888888', '88878888', '88888888', '78888788', '88888888', '88888888'],
    w: ['88888888', '88800888', '88800888', '88888888', '88888888', '88888888', '88888888', '88888888'],
  },
  map: [
    ...Array(13).fill('').map((_, y) => [...'ssssssssssssssssssssssss'].map((c, x) => ((x * 5 + y * 3) % 17 === 0 ? 's' : '.')).join('')),
    '.....tt.........tt......',
    '....tttt.......tttt.....',
    'tttttwttttttttttwttttttt',
  ],
  sounds: {
    screech: { voice: 'wobble', notes: 'A6 E6' },
  },
};
