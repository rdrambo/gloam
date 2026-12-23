// Launch game 10: The manor. The capstone: rooms, keys, a locked door and a boss.

// One room shape for every room: walls all round, a doorway in the middle of each side.
const ROOM = Array.from({ length: 16 }, (_, y) => {
  if (y === 0 || y === 15) return 'w'.repeat(11) + 'ff' + 'w'.repeat(11);
  if (y === 7 || y === 8) return 'f'.repeat(24);
  return 'w' + 'f'.repeat(22) + 'w';
});

export default {
  gloam: 1,
  id: 'manor',
  name: 'The manor',
  about: 'Nine dark rooms. Find the three keys, open the big door, and send the ghost king packing.',
  controls: 'Arrows walk. A throws a spark at the nearest ghost.',
  teaches: 'rooms, keys, a boss, everything together',
  tweaks: [
    { text: 'Carry a brighter lantern', find: 'set lantern to 44', from: '44', to: '80' },
    { text: 'Make the ghost king weaker', find: 'set kinghp to 12', from: '12', to: '3' },
    { text: 'Start with 9 lives', find: 'set lives to 3', from: '3', to: '9' },
  ],
  code: `# THE MANOR
# Nine dark rooms, laid out like this:
#   1 2 3
#   4 5 6
#   7 8 9
# You start in room 8. Three keys are hidden in the corner rooms.
# With all three you can open the big door in room 5 and face the ghost king in room 2.
# Arrows walk. A throws a spark at the nearest ghost.

when start
  # ---- try changing these ----
  set lives to 3
  set lantern to 44   # how far your lantern shines
  set kinghp to 12    # how many sparks the ghost king takes
  set walk to 2       # how fast you walk
  # ----------------------------
  set score to 0
  set keys to 0
  set got1 to no      # one yes-or-no for each key
  set got3 to no
  set got7 to no
  set door_open to no
  set hurt to no
  set background to 0
  spawn hero at 90, 90
  set hero.w to 12
  set hero.h to 12
  set hero.glow to lantern
  set room to 8
  set backx to 90     # where you go back to if a ghost gets you
  set backy to 90
  do enter
  say "find 3 keys"
  play music "halls"
end

# ---------- walking ----------
# Furniture isn't part of the map, so "move" can't stop you.
# Instead: step, and if you bumped into a block, step back.
every tick
  set oldx to hero.x
  if button left then move hero left walk
  if button right then move hero right walk
  for each block
    if hero touches it then set hero.x to oldx
  end
  if hero touches bigdoor then set hero.x to oldx
  set oldy to hero.y
  if button up then move hero up walk
  if button down then move hero down walk
  for each block
    if hero touches it then set hero.y to oldy
  end
  if hero touches bigdoor then set hero.y to oldy
end

# ---------- going through a doorway ----------
# Walk off one side of the screen and you come in the other side of the next room.
every tick
  set moved to no
  if hero.x < 1
    change room by -1
    set hero.x to 176
    set moved to yes
  else if hero.x > 179
    change room by 1
    set hero.x to 4
    set moved to yes
  else if hero.y < 1
    change room by -3
    set hero.y to 112
    set moved to yes
  else if hero.y > 115
    change room by 3
    set hero.y to 4
    set moved to yes
  end
  if moved
    set backx to hero.x
    set backy to hero.y
    do enter
  end
end

# Clear away the last room, then build the new one.
to enter
  for each block
    remove it
  end
  for each ghost
    remove it
  end
  for each key
    remove it
  end
  for each bigdoor
    remove it
  end
  for each king
    remove it
  end
  for each spark
    remove it
  end
  if room is 1 then do room_1
  if room is 2 then do room_2
  if room is 3 then do room_3
  if room is 4 then do room_4
  if room is 5 then do room_5
  if room is 6 then do room_6
  if room is 7 then do room_7
  if room is 8 then do room_8
  if room is 9 then do room_9
end

# ---------- the rooms ----------
# Rooms on the edge of the manor block off their outside doorways with a "wall" block.
to room_1
  do shut_top
  do shut_left
  do shut_right
  spawn block at 40, 32
  spawn block at 40, 80
  spawn block at 128, 56
  if not got1 then spawn key at 24, 104
  spawn ghost at 140, 24
  spawn ghost at 150, 90
end

to room_2
  do shut_top
  do shut_left
  do shut_right
  spawn king at 88, 24
  set last.hp to kinghp
  set last.glow to 30
  set hero.glow to lantern + 20
  play music "boss"
end

to room_3
  do shut_top
  do shut_right
  do shut_left
  spawn block at 136, 32
  spawn block at 136, 80
  spawn block at 56, 56
  if not got3 then spawn key at 160, 104
  spawn ghost at 40, 24
  spawn ghost at 30, 90
end

to room_4
  do shut_left
  spawn block at 56, 32
  spawn block at 120, 32
  spawn block at 56, 88
  spawn block at 120, 88
  spawn ghost at 150, 20
end

to room_5
  spawn block at 40, 40
  spawn block at 136, 40
  spawn block at 40, 80
  spawn block at 136, 80
  if not door_open
    spawn bigdoor at 88, 0
    if keys < 3 then say "the big door is locked"
  end
end

to room_6
  do shut_right
  spawn block at 72, 24
  spawn block at 72, 88
  spawn block at 120, 56
  spawn ghost at 30, 20
  spawn ghost at 150, 100
end

to room_7
  do shut_left
  do shut_bottom
  spawn block at 64, 24
  spawn block at 64, 72
  spawn block at 112, 48
  if not got7 then spawn key at 24, 24
  spawn ghost at 150, 24
end

to room_8
  do shut_bottom
  spawn block at 40, 40
  spawn block at 136, 40
end

to room_9
  do shut_right
  do shut_bottom
  spawn block at 64, 56
  spawn block at 120, 80
  spawn ghost at 150, 24
  spawn ghost at 150, 100
end

to shut_top
  spawn block at 88, 0
  set last.look to "wall"
end

to shut_bottom
  spawn block at 88, 112
  set last.look to "wall"
end

to shut_left
  spawn block at 0, 56
  set last.look to "wall"
end

to shut_right
  spawn block at 176, 56
  set last.look to "wall"
end

# ---------- keys and the big door ----------
when hero touches key
  remove other
  change keys by 1
  change score by 100
  if room is 1 then set got1 to yes
  if room is 3 then set got3 to yes
  if room is 7 then set got7 to yes
  play sound "key"
  say keys + " of 3 keys"
end

every tick
  if count bigdoor > 0 and keys is 3
    if distance bigdoor to hero < 30
      remove bigdoor
      set door_open to yes
      play sound "door"
      say "the big door opens!"
    end
  end
end

# ---------- ghosts ----------
# In your light, ghosts float toward you (through the furniture!). In the dark they wander.
every tick
  for each ghost
    if distance it to hero < lantern
      move it toward hero 0.5
    end
    if it.x < 8 then set it.dx to 0.3
    if it.x > 168 then set it.dx to -0.3
    if it.y < 8 then set it.dy to 0.3
    if it.y > 104 then set it.dy to -0.3
  end
end

every 2 seconds
  for each ghost
    set it.dx to (random -3 to 3) / 10
    set it.dy to (random -3 to 3) / 10
  end
end

when ghost touches hero
  do ouch
end

when king touches hero
  do ouch
end

to ouch
  if not hurt
    set hurt to yes
    change lives by -1
    play sound "ouch"
    if lives is 0 then game over
    move hero to backx, backy
    repeat 8 times
      hide hero
      wait 3 ticks
      show hero
      wait 3 ticks
    end
    set hurt to no
  end
end

# ---------- sparks ----------
# A spark flies to the oldest ghost in the room (or the king) by itself.
when button a
  if count spark is 0
    spawn spark at hero.x + 2, hero.y + 2
    set last.age to 0
    set last.glow to 10
    play sound "zap"
  end
end

every tick
  for each spark
    if count ghost > 0
      move it toward ghost 3
    else if count king > 0
      move it toward king 3
    else
      move it up 3
    end
    change it.age by 1
    if it.age > 40 then remove it
  end
end

when spark touches ghost
  remove it
  remove other
  change score by 10
  play sound "poof"
end

# ---------- the ghost king ----------
every tick
  for each king
    move it toward hero 0.4
  end
end

# He calls up a helper now and then.
every 3 seconds
  if count king > 0 and count ghost < 2
    spawn ghost at king.x, king.y
  end
end

when spark touches king
  remove it
  change other.hp by -1
  play sound "poof"
  if other.hp <= 0
    remove other
    for each ghost
      remove it
    end
    change score by 500 + lives * 100
    stop music
    say "the manor is yours!"
    wait 2
    you win
  end
end
`,
  sprites: {
    hero: [
      '...ffff.........',
      '..f6666f........',
      '..f6006f..f.....',
      '..f6666f.fgf....',
      '...cccc...f.....',
      '.cccccccc.7.....',
      '.c.cccc.cc7.....',
      '.6.cccc.........',
      '...cccc.........',
      '...3..3.........',
      '...3..3.........',
      '..kk..kk........',
      '................',
      '................',
      '................',
      '................',
    ],
    ghost: [
      '...66666........',
      '..6666666.......',
      '.660660666......',
      '.660660666......',
      '.666666666......',
      '.666006666......',
      '.666666666......',
      '.666666666......',
      '.666666666......',
      '.6.66.66.6......',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
    king: [
      '...f.f.f.f......',
      '...fffffff......',
      '..66666666666...',
      '.6666666666666..',
      '6666006666006666',
      '6666006666006666',
      '6666666666666666',
      '6666666666666666',
      '6666600000666666',
      '6666666666666666',
      '6666666666666666',
      '6666666666666666',
      '6666666666666666',
      '6666666666666666',
      '66.666.666.666.6',
      '6...6...6...6...',
    ],
    key: [
      '.ff.....',
      'f..f....',
      'f..ffff.',
      '.ff.f.f.',
      '........',
      '........',
      '........',
      '........',
    ].map((r) => r.padEnd(16, '.')).concat(Array(8).fill('.'.repeat(16))),
    spark: [
      '.g.',
      'ghg',
      '.g.',
    ].map((r) => r.padEnd(16, '.')).concat(Array(13).fill('.'.repeat(16))),
    block: [
      '7777777777777777',
      '7888888888888887',
      '7877777777777787',
      '7878888888888787',
      '7878888888888787',
      '7877777777777787',
      '7888888888888887',
      '7777777777777777',
      '7888888888888887',
      '7877777777777787',
      '7878888888888787',
      '7878888888888787',
      '7877777777777787',
      '7888888888888887',
      '7777777777777777',
      '.77..........77.',
    ],
    wall: [
      '1111111111111111',
      '1222212222122221',
      '1111111111111111',
      '1212222122221221',
      '1111111111111111',
      '1222212222122221',
      '1111111111111111',
      '1212222122221221',
      '1111111111111111',
      '1222212222122221',
      '1111111111111111',
      '1212222122221221',
      '1111111111111111',
      '1222212222122221',
      '1111111111111111',
      '1212222122221221',
    ],
    bigdoor: [
      '8888888888888888',
      '8777777887777778',
      '8788887887888878',
      '8788887887888878',
      '8788887887888878',
      '8788887887888878',
      '8788887887888878',
      '87888878878ff878',
      '87888878878ff878',
      '8788887887888878',
      '8788887887888878',
      '8788887887888878',
      '8788887887888878',
      '8788887887888878',
      '8777777887777778',
      '8888888888888888',
    ],
  },
  tiles: {
    w: ['22222222', '21111121', '21222121', '21222121', '21111121', '22222222', '12222212', '12222212'],
    f: ['33333333', '34333333', '33333343', '33333333', '33433333', '33333333', '33333433', '33333333'],
  },
  solid: 'w',
  map: ROOM,
  sounds: {
    key: { voice: 'soft', notes: 'C6 E6 G6 C7:2' },
    door: { voice: 'square', notes: 'C3:2 G2:2 C2:4' },
    zap: { voice: 'square', notes: 'A6 E6' },
    poof: { voice: 'noise', notes: 'C5 C4' },
    ouch: { voice: 'square', notes: 'E4 C4 A3:2' },
  },
  music: {
    halls: { voice: 'wobble', notes: 'D3:2 - F3 - A3:2 - G#3:3 - - D3:2 - F3 - E3:2 - C#3:3 - - -' },
    boss: { voice: 'square', notes: 'D3 D3 F3 D3 G#3 D3 A3 G3 D3 D3 F3 D3 C#4 D3 C4 A3' },
  },
};
