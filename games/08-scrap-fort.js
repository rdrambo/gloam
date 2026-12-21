// Launch game 8: Scrap fort. Inventories and placing things.
import { sprinkle, small } from './util.js';

export default {
  gloam: 1,
  id: 'fort',
  name: 'Scrap fort',
  about: 'Gather scrap by day. Build walls and turrets round your beacon. Hold out for three nights.',
  controls: 'Arrows walk. A builds a wall (1 scrap). B builds a turret (3 scrap). Bump monsters to shove them away.',
  teaches: 'inventories, placing things',
  tweaks: [
    { text: 'Start with a pile of scrap', find: 'set scrap to 3', from: '3', to: '20' },
    { text: 'Make turrets cheaper', find: 'set turretcost to 3', from: '3', to: '1' },
    { text: 'Make the days longer', find: 'set daylength to 20', from: '20', to: '40' },
  ],
  code: `# SCRAP FORT
# Day: walk over scrap parts to pick them up, then build round your beacon.
# Night: monsters come for the beacon. Walls slow them down. Turrets shoot them.
# A builds a wall (1 scrap). B builds a turret (3 scrap). Walk into monsters to shove them back.
# Keep the beacon going for 3 nights to win.

when start
  # ---- try changing these ----
  set scrap to 3         # scrap you start with
  set wallcost to 1
  set turretcost to 3
  set daylength to 20    # seconds of daylight
  set nightlength to 25  # seconds of night
  set nights to 3        # nights to survive
  # ----------------------------
  set score to 0
  set nightnum to 0
  set night_on to no
  spawn beacon at 80, 48
  set beacon.hp to 10
  spawn hero at 82, 82
  set hero.w to 12
  set hero.h to 12
  do start_day
end

# ---- day and night ----

to start_day
  set night_on to no
  set clock to daylength
  set beacon.glow to 0
  set hero.glow to 0
  for each turret
    set it.glow to 0
  end
  say "day " + (nightnum + 1) + ": get scrap and build!"
  repeat 8 times
    spawn part at random 4 to 176, random 10 to 112
    set last.w to 10
    set last.h to 10
  end
end

to start_night
  set night_on to yes
  change nightnum by 1
  set clock to nightlength
  for each part
    remove it
  end
  # at night only lit things can be seen
  set beacon.glow to 40
  set hero.glow to 18
  for each turret
    set it.glow to 14
  end
  say "night " + nightnum + ": here they come!"
end

every 1 seconds
  change clock by -1
  if clock <= 0
    if not night_on
      do start_night
    else if nightnum >= nights
      change score by beacon.hp * 50   # bonus for every bit of beacon left
      you win
    else
      do start_day
    end
  end
  # at night, monsters come from the edges. More each night.
  if night_on
    repeat nightnum times
      if count monster < 14 then do new_monster
    end
  end
end

to new_monster
  set side to random 1 to 4
  if side is 1 then spawn monster at random 0 to 176, -14
  if side is 2 then spawn monster at random 0 to 176, 126
  if side is 3 then spawn monster at -14, random 8 to 112
  if side is 4 then spawn monster at 190, random 8 to 112
  set last.w to 12
  set last.h to 12
  set last.glow to 3    # just their eyes
end

every tick
  if button left then move hero left 2
  if button right then move hero right 2
  if button up then move hero up 2
  if button down then move hero down 2
  if hero.x < 0 then set hero.x to 0
  if hero.x > 180 then set hero.x to 180
  if hero.y < 8 then set hero.y to 8
  if hero.y > 116 then set hero.y to 116
  for each monster
    move it toward beacon 0.5
  end
  # bolts fly at the oldest monster
  for each bolt
    if count monster > 0
      move it toward monster 3
    else
      remove it
    end
  end
  write "scrap " + scrap at 4, 121 in 21
  write "beacon " + beacon.hp at 76, 121 in 15
  if night_on
    write "dawn " + clock at 150, 121 in 7
  else
    write "dusk " + clock at 150, 121 in 16
  end
end

# ---- building ----

# Works out the grid square under the middle of the hero (gx, gy),
# and whether it's free to build on.
to find_spot
  set gx to hero.x + 6 - ((hero.x + 6) mod 16)
  set gy to hero.y + 6 - ((hero.y + 6) mod 16)
  set free to yes
  if gx is beacon.x and gy is beacon.y then set free to no
  for each wall
    if it.x is gx and it.y is gy then set free to no
  end
  for each turret
    if it.x is gx and it.y is gy then set free to no
  end
end

when button a
  do find_spot
  if free and scrap >= wallcost
    spawn wall at gx, gy
    set last.hp to 3
    change scrap by 0 - wallcost
    play sound "build"
  end
end

when button b
  do find_spot
  if free and scrap >= turretcost
    spawn turret at gx, gy
    set last.hp to 3
    if night_on then set last.glow to 14
    change scrap by 0 - turretcost
    play sound "build"
  end
end

when hero touches part
  remove other
  change scrap by 1
  play sound "pick"
end

# ---- the fight ----

# Every half second at night, each turret fires a bolt.
every 15 ticks
  if night_on and count monster > 0
    for each turret
      spawn bolt at it.x + 6, it.y + 6
      set last.w to 4
      set last.h to 4
    end
  end
end

when bolt touches monster
  remove it
  remove other
  change score by 10
  play sound "zap"
end

# Monsters chew on walls and turrets. Each bite knocks them back.
when monster touches wall
  change other.hp by -1
  move it toward beacon -12
  play sound "clang"
  if other.hp <= 0 then remove other
end

when monster touches turret
  change other.hp by -1
  move it toward beacon -12
  play sound "clang"
  if other.hp <= 0 then remove other
end

when monster touches beacon
  remove it
  change other.hp by -1
  play sound "ouch"
  if other.hp <= 0
    say "the beacon is out..."
    wait 1
    game over
  end
end

# You can shove monsters away.
when hero touches monster
  move other toward beacon -20
  play sound "blip"
end
`,
  sprites: {
    hero: small([
      '...888......',
      '..86668.....',
      '..60606.....',
      '..66666.....',
      '...ggg......',
      '.ggggggg....',
      '.l.ggg.l....',
      '...333......',
      '...3.3......',
      '..kk.kk.....',
    ]),
    beacon: [
      '......8888......',
      '.....8ffff8.....',
      '....8ff66ff8....',
      '....8f6666f8....',
      '....8ff66ff8....',
      '.....8ffff8.....',
      '......8888......',
      '.......77.......',
      '......7887......',
      '......7887......',
      '.....778877.....',
      '.....788887.....',
      '....77888877....',
      '....78888887....',
      '...7777777777...',
      '...8888888888...',
    ],
    wall: [
      '7777777777777777',
      '7888l888887888l8',
      '7888888888788888',
      '7777777777777777',
      '88878888l8888788',
      '8887888888888788',
      '7777777777777777',
      '78888l8888788888',
      '7888888888788888',
      '7777777777777777',
      '888788888888l788',
      '8887888888888788',
      '7777777777777777',
      '7888l88888788888',
      '7888888888788888',
      '7777777777777777',
    ],
    turret: [
      '................',
      '.......66.......',
      '.......66.......',
      '......7667......',
      '....77777777....',
      '...7nnnnnnnn7...',
      '...7n000000n7...',
      '...7n0cc0c0n7...',
      '...7n000000n7...',
      '...7nnnnnnnn7...',
      '....77777777....',
      '....8......8....',
      '...88......88...',
      '..888888888888..',
      '..877777777778..',
      '..888888888888..',
    ],
    part: small(['....7.....', '..7787....', '.77l877...', '..78877...', '...7l7....', '....7.....']),
    monster: small([
      '..iiiiiiii..',
      '.iiiiiiiiii.',
      'iihhiiiihhii',
      'iih6iiiih6ii',
      'iiiiiiiiiiii',
      'ii6i6ii6i6ii',
      '.iiiiiiiiii.',
      '.ii.iiii.ii.',
      '.i...ii...i.',
    ]),
    bolt: small(['.ff.', 'f66f', 'f66f', '.ff.']),
  },
  tiles: {
    g: ['dddddddd', 'ddddeddd', 'dddddddd', 'deddddddd', 'dddddddd', 'dddddded', 'dddddddd', 'dddddddd'],
    r: ['dddddddd', 'ddd88ddd', 'dd8778dd', 'dd8778dd', 'ddd88ddd', 'dddddddd', 'dddddddd', 'dddddddd'],
  },
  map: sprinkle(Array.from({ length: 16 }, () => 'g'.repeat(24)), 'r', 19, 'g'),
  sounds: {
    build: { voice: 'noise', notes: 'C5 C4' },
    clang: { voice: 'square', notes: 'A3' },
    zap: { voice: 'square', notes: 'C6 G5' },
    pick: { voice: 'square', notes: 'A5' },
  },
};
