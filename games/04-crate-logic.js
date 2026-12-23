// Launch game 4: Crate logic. Grids and level data.
import { fenced } from './util.js';

export default {
  gloam: 1,
  id: 'crates',
  name: 'Crate logic',
  about: 'Push every crate onto a glowing tile. Ten short levels, each a little puzzle.',
  controls: 'Arrows step. B starts the level again.',
  teaches: 'grids, level data',
  tweaks: [
    { text: 'Skip ahead to level 5', find: 'set level to 1', from: '1', to: '5' },
    { text: 'Get more points for each level', find: 'set bonus to 100', from: '100', to: '500' },
    { text: 'Win after only 3 levels', find: 'set lastlevel to 10', from: '10', to: '3' },
  ],
  code: `# CRATE LOGIC
# Push every crate onto a glowing tile. There are 10 levels.
# Arrows take one step. You can push a crate, but you can't pull one,
# and you can't push two at once. B starts the level again.
# Each square on this grid is 16 pixels.

when start
  # ---- try changing these ----
  set level to 1       # the level to start on, 1 to 10
  set bonus to 100     # points for a level, minus 1 for each step you take
  set lastlevel to 10  # finish this level to win
  # ----------------------------
  set score to 0
  set background to 9
  do load_level
end

# Clears away the old level, then builds the level called "level".
to load_level
  for each goal
    remove it
  end
  for each wall
    remove it
  end
  for each crate
    remove it
  end
  for each hero
    remove it
  end
  set steps to 0
  set done to no
  say "level " + level
  if level is 1 then do level_1
  if level is 2 then do level_2
  if level is 3 then do level_3
  if level is 4 then do level_4
  if level is 5 then do level_5
  if level is 6 then do level_6
  if level is 7 then do level_7
  if level is 8 then do level_8
  if level is 9 then do level_9
  if level is 10 then do level_10
end

# Each arrow sets which way to step (mx, my), then does "step".
when button left
  set mx to -16
  set my to 0
  do step
end

when button right
  set mx to 16
  set my to 0
  do step
end

when button up
  set mx to 0
  set my to -16
  do step
end

when button down
  set mx to 0
  set my to 16
  do step
end

when button b
  do load_level
end

# One step. nx, ny is the square we want to step onto.
# px, py is the square past it, where a crate would get pushed to.
to step
  if not done
    set nx to hero.x + mx
    set ny to hero.y + my
    set px to nx + mx
    set py to ny + my
    set wall_there to no
    set crate_there to no
    set past_free to yes
    # the edge of the room counts as a wall
    if nx < 16 or nx > 160 or ny < 16 or ny > 96 then set wall_there to yes
    if px < 16 or px > 160 or py < 16 or py > 96 then set past_free to no
    for each wall
      if it.x is nx and it.y is ny then set wall_there to yes
      if it.x is px and it.y is py then set past_free to no
    end
    for each crate
      if it.x is nx and it.y is ny then set crate_there to yes
      if it.x is px and it.y is py then set past_free to no
    end
    if not wall_there
      if not crate_there
        move hero to nx, ny
        change steps by 1
        play sound "step"
      else if past_free
        for each crate
          if it.x is nx and it.y is ny then move it to px, py
        end
        move hero to nx, ny
        change steps by 1
        play sound "push"
      end
    end
    do check_win
  end
end

# Counts the crates sitting on glowing tiles. Lights them up. All of them? Level done!
to check_win
  set on to 0
  for each crate
    set cx to it.x
    set cy to it.y
    set lit to no
    for each goal
      if it.x is cx and it.y is cy then set lit to yes
    end
    if lit
      change on by 1
      set it.look to "crate_lit"
    else
      set it.look to "crate"
    end
  end
  if on is count crate
    set done to yes
    play sound "solved"
    if steps < bonus - 10
      change score by bonus - steps
    else
      change score by 10
    end
    wait 1
    if level >= lastlevel
      you win
    else
      change level by 1
      do load_level
    end
  end
end

# ---- the levels: glowing tiles first, so crates draw on top of them ----

to level_1
  spawn goal at 144, 48
  spawn crate at 80, 48
  spawn hero at 32, 48
end

to level_2
  spawn goal at 48, 48
  spawn goal at 128, 48
  spawn wall at 32, 32
  spawn wall at 48, 32
  spawn wall at 64, 32
  spawn wall at 112, 32
  spawn wall at 128, 32
  spawn wall at 144, 32
  spawn wall at 32, 48
  spawn wall at 144, 48
  spawn wall at 32, 64
  spawn wall at 48, 64
  spawn wall at 64, 64
  spawn wall at 112, 64
  spawn wall at 128, 64
  spawn wall at 144, 64
  spawn crate at 64, 48
  spawn crate at 112, 48
  spawn hero at 96, 48
end

to level_3
  spawn goal at 128, 32
  spawn wall at 80, 16
  spawn wall at 80, 32
  spawn wall at 80, 64
  spawn wall at 80, 80
  spawn crate at 48, 48
  spawn hero at 32, 32
end

to level_4
  spawn goal at 128, 48
  spawn wall at 64, 16
  spawn wall at 80, 16
  spawn wall at 96, 16
  spawn wall at 112, 16
  spawn wall at 128, 16
  spawn wall at 64, 32
  spawn wall at 128, 32
  spawn wall at 64, 64
  spawn wall at 128, 64
  spawn wall at 64, 80
  spawn wall at 80, 80
  spawn wall at 112, 80
  spawn wall at 128, 80
  spawn crate at 32, 48
  spawn hero at 32, 32
end

to level_5
  spawn goal at 80, 32
  spawn goal at 48, 64
  spawn wall at 32, 16
  spawn wall at 48, 16
  spawn wall at 64, 16
  spawn wall at 80, 16
  spawn wall at 96, 16
  spawn wall at 112, 16
  spawn wall at 32, 32
  spawn wall at 112, 32
  spawn wall at 32, 48
  spawn wall at 112, 48
  spawn wall at 32, 64
  spawn wall at 112, 64
  spawn wall at 32, 80
  spawn wall at 48, 80
  spawn wall at 64, 80
  spawn wall at 80, 80
  spawn wall at 96, 80
  spawn wall at 112, 80
  spawn crate at 64, 48
  spawn crate at 80, 48
  spawn hero at 64, 64
end

to level_6
  spawn goal at 48, 32
  spawn goal at 128, 32
  spawn crate at 48, 64
  spawn crate at 128, 64
  spawn hero at 80, 80
end

to level_7
  spawn goal at 32, 32
  spawn goal at 32, 48
  spawn wall at 16, 16
  spawn wall at 32, 16
  spawn wall at 48, 16
  spawn wall at 64, 16
  spawn wall at 80, 16
  spawn wall at 16, 32
  spawn wall at 80, 32
  spawn wall at 16, 48
  spawn wall at 80, 48
  spawn wall at 96, 48
  spawn wall at 112, 48
  spawn wall at 16, 64
  spawn wall at 112, 64
  spawn wall at 16, 80
  spawn wall at 112, 80
  spawn wall at 16, 96
  spawn wall at 32, 96
  spawn wall at 48, 96
  spawn wall at 64, 96
  spawn wall at 80, 96
  spawn wall at 96, 96
  spawn wall at 112, 96
  spawn crate at 48, 48
  spawn crate at 64, 64
  spawn hero at 64, 80
end

to level_8
  spawn goal at 64, 32
  spawn goal at 64, 64
  spawn wall at 48, 16
  spawn wall at 64, 16
  spawn wall at 80, 16
  spawn wall at 96, 16
  spawn wall at 48, 32
  spawn wall at 96, 32
  spawn wall at 48, 48
  spawn wall at 96, 48
  spawn wall at 112, 48
  spawn wall at 128, 48
  spawn wall at 48, 64
  spawn wall at 128, 64
  spawn wall at 48, 80
  spawn wall at 128, 80
  spawn wall at 48, 96
  spawn wall at 96, 96
  spawn wall at 112, 96
  spawn wall at 128, 96
  spawn crate at 64, 64
  spawn crate at 96, 80
  spawn hero at 80, 64
end

to level_9
  spawn goal at 80, 32
  spawn goal at 96, 32
  spawn wall at 16, 16
  spawn wall at 32, 16
  spawn wall at 144, 16
  spawn wall at 160, 16
  spawn wall at 16, 32
  spawn wall at 160, 32
  spawn wall at 64, 48
  spawn wall at 112, 48
  spawn wall at 16, 96
  spawn wall at 32, 96
  spawn wall at 144, 96
  spawn wall at 160, 96
  spawn crate at 48, 64
  spawn crate at 128, 64
  spawn hero at 80, 64
end

to level_10
  spawn goal at 32, 32
  spawn goal at 144, 32
  spawn goal at 128, 80
  spawn wall at 16, 16
  spawn wall at 32, 16
  spawn wall at 48, 16
  spawn wall at 64, 16
  spawn wall at 80, 16
  spawn wall at 96, 16
  spawn wall at 112, 16
  spawn wall at 128, 16
  spawn wall at 144, 16
  spawn wall at 160, 16
  spawn wall at 16, 32
  spawn wall at 80, 32
  spawn wall at 160, 32
  spawn wall at 16, 48
  spawn wall at 160, 48
  spawn wall at 16, 64
  spawn wall at 32, 64
  spawn wall at 64, 64
  spawn wall at 112, 64
  spawn wall at 144, 64
  spawn wall at 160, 64
  spawn wall at 16, 80
  spawn wall at 160, 80
  spawn wall at 16, 96
  spawn wall at 32, 96
  spawn wall at 48, 96
  spawn wall at 64, 96
  spawn wall at 80, 96
  spawn wall at 96, 96
  spawn wall at 112, 96
  spawn wall at 128, 96
  spawn wall at 144, 96
  spawn wall at 160, 96
  spawn crate at 64, 48
  spawn crate at 112, 48
  spawn crate at 80, 80
  spawn hero at 96, 64
end
`,
  sprites: {
    hero: [
      '................',
      '.....ffff.......',
      '....f6666f......',
      '...f66ff66f.....',
      '...f6f00f6f.....',
      '....ffffff......',
      '.....kkkk.......',
      '...3333333......',
      '..33333333 3....'.replace(' ', '3'),
      '..3.33333.3.....',
      '..l.33333.l.....',
      '....33333.......',
      '....3...3.......',
      '....3...3.......',
      '...kk...kk......',
      '................',
    ].map((r) => r.slice(0, 16).padEnd(16, '.')),
    crate: [
      'kkkkkkkkkkkkkkkk',
      'kllllllllllllllk',
      'kl kkkkkkkkkk lk'.replace(/ /g, 'l'),
      'klkkllllllllkklk',
      'klklkllllllklklk',
      'klkllkllllkllklk',
      'klklllkllklllklk',
      'klkllllkkllllklk',
      'klkllllkkllllklk',
      'klklllkllklllklk',
      'klkllkllllkllklk',
      'klklkllllllklklk',
      'klkkllllllllkklk',
      'kllkkkkkkkkkkllk',
      'kllllllllllllllk',
      'kkkkkkkkkkkkkkkk',
    ],
    crate_lit: [
      'cccccccccccccccc',
      'cllllllllllllllc',
      'clkkkkkkkkkkkklc',
      'clkkllllllllkklc',
      'clklkllllllklklc',
      'clkllkllllkllklc',
      'clklllkllklllklc',
      'clkllllkkllllklc',
      'clkllllkkllllklc',
      'clklllkllklllklc',
      'clkllkllllkllklc',
      'clklkllllllklklc',
      'clkkllllllllkklc',
      'cllkkkkkkkkkkllc',
      'cllllllllllllllc',
      'cccccccccccccccc',
    ],
    goal: [
      '................',
      '................',
      '..cccccccccccc..',
      '..c..........c..',
      '..c.cccccccc.c..',
      '..c.c......c.c..',
      '..c.c.cccc.c.c..',
      '..c.c.c..c.c.c..',
      '..c.c.c..c.c.c..',
      '..c.c.cccc.c.c..',
      '..c.c......c.c..',
      '..c.cccccccc.c..',
      '..c..........c..',
      '..cccccccccccc..',
      '................',
      '................',
    ],
    wall: [
      '2222222222222223',
      '2333333323333323',
      '2333333323333323',
      '2222222222222222',
      '3332333333332333',
      '3332333333332333',
      '2222222222222222',
      '2333333323333323',
      '2333333323333323',
      '2222222222222222',
      '3332333333332333',
      '3332333333332333',
      '2222222222222222',
      '2333333323333323',
      '2333333323333323',
      '2222222222222222',
    ],
  },
  tiles: {
    b: ['22222223', '23333323', '23333323', '22222222', '33232222', '33233332', '33233332', '22222222'],
    f: ['99999999', '99999999', '99a99999', '99999999', '99999999', '999999a9', '99999999', '99999999'],
  },
  solid: 'b',
  map: fenced('f', 'b').map((r, y) => (y === 1 || y === 14 ? 'b'.repeat(24) : 'b' + r.slice(1, 23).replace(/^./, 'b').replace(/.$/, 'b') + 'b')),
  sounds: {
    step: { voice: 'noise', notes: 'C6' },
    push: { voice: 'noise', notes: 'C4 C4' },
    solved: { voice: 'soft', notes: 'C5 E5 G5 C6:3' },
  },
};
