// The show me cards: tiny working programs, grouped by what they make a thing do.
// {{N}} marks the one number to try changing. demo is the buttons the preview presses,
// like "right*20 a -*10": a button (or - for none), and *N to hold it for N ticks. It loops.

export const VERBS = ['Move', 'Chase', 'Jump', 'Shoot', 'Spawn waves', 'Keep score', 'Pick up', 'Build', 'Bounce', 'Timers', 'Look and sound'];

export const CARDS = [
  // ---------- Move ----------
  {
    id: 'walk', verb: 'Move', title: 'Walk with the arrows',
    try: 'Make it bigger to walk faster.',
    demo: 'right*30 down*20 left*30 up*20',
    code: `when start
  set speed to {{2}}
  spawn hero at 88, 56
end

every tick
  if button left then move hero left speed
  if button right then move hero right speed
  if button up then move hero up speed
  if button down then move hero down speed
end
`,
  },
  {
    id: 'wrap', verb: 'Move', title: 'Come back on the other side',
    try: 'This is where the hero comes back in. Try 100.',
    demo: 'right*80 left*80',
    code: `when start
  spawn hero at 88, 56
end

every tick
  if button left then move hero left 3
  if button right then move hero right 3
  if hero.x > 192 then set hero.x to -16
  if hero.x < -16 then set hero.x to {{192}}
end
`,
  },
  {
    id: 'drift', verb: 'Move', title: 'Drift on its own',
    try: 'dx is how far it drifts each tick. Try 3.',
    demo: '-*30',
    code: `# dx and dy move a thing every tick, with no "move" needed.
when start
  spawn cloud at 0, 30
  set cloud.dx to {{1}}
end

when cloud leaves screen
  set it.x to -16
end
`,
  },
  {
    id: 'slide', verb: 'Move', title: 'Slide like on ice',
    try: 'How fast it slows down. Try 0.99 for more ice.',
    demo: 'right*15 -*40 left*15 -*40',
    code: `when start
  spawn skater at 88, 56
  set push to 0
end

every tick
  if button left then change push by -0.3
  if button right then change push by 0.3
  set push to push * {{0.95}}
  move skater by push, 0
end
`,
  },
  {
    id: 'face', verb: 'Move', title: 'Turn to face the way you walk',
    try: 'Change the color number it turns when walking left (0 to 23).',
    demo: 'right*20 left*20',
    code: `when start
  spawn hero at 88, 56
end

every tick
  if button left
    move hero left 2
    set hero.color to {{17}}
  end
  if button right
    move hero right 2
    set hero.color to 23
  end
end
`,
  },
  // ---------- Chase ----------
  {
    id: 'chase', verb: 'Chase', title: 'Chase the hero',
    try: 'The ghost\'s speed. Try 1.5 for a scary ghost.',
    demo: 'right*40 down*30 left*40 up*30',
    code: `when start
  spawn hero at 20, 56
  spawn ghost at 160, 56
end

every tick
  if button left then move hero left 2
  if button right then move hero right 2
  if button up then move hero up 2
  if button down then move hero down 2
  move ghost toward hero {{0.5}}
end
`,
  },
  {
    id: 'flee', verb: 'Chase', title: 'Run away',
    try: 'How close you get before it runs. Try 80.',
    demo: 'right*60 left*60',
    code: `when start
  spawn hero at 20, 56
  spawn mouse at 120, 56
end

every tick
  if button left then move hero left 2
  if button right then move hero right 2
  if distance hero to mouse < {{40}}
    move mouse toward hero -1.5
  end
end
`,
  },
  {
    id: 'notice', verb: 'Chase', title: 'Only chase when close',
    try: 'How far the ghost can see you. Try 100.',
    demo: 'right*50 -*30 left*50',
    code: `when start
  spawn hero at 20, 56
  spawn ghost at 140, 56
end

every tick
  if button left then move hero left 2
  if button right then move hero right 2
  if distance hero to ghost < {{50}}
    move ghost toward hero 1
    set ghost.color to 17
  else
    set ghost.color to 7
  end
end
`,
  },
  {
    id: 'patrol', verb: 'Chase', title: 'Walk back and forth',
    try: 'Where the guard turns round. Try 100.',
    demo: '-*30',
    code: `when start
  spawn guard at 20, 56
  set guard.dx to 1
end

every tick
  if guard.x > {{160}} then set guard.dx to -1
  if guard.x < 16 then set guard.dx to 1
end
`,
  },
  {
    id: 'swarm', verb: 'Chase', title: 'A whole swarm chases you',
    try: 'How many bats. Try 10.',
    demo: 'up*30 right*30 down*30 left*30',
    code: `when start
  spawn hero at 88, 56
  repeat {{4}} times
    spawn bat at random 0 to 176, random 0 to 112
  end
end

every tick
  if button left then move hero left 2
  if button right then move hero right 2
  if button up then move hero up 2
  if button down then move hero down 2
  for each bat
    move it toward hero 0.7
  end
end
`,
  },
  // ---------- Jump ----------
  {
    id: 'jump', verb: 'Jump', title: 'Jump and fall',
    try: 'How hard the jump is. Try 10.',
    demo: 'a -*30 right*10 a -*30 left*10',
    code: `when start
  spawn hero at 88, 96
  set fall to 0
end

every tick
  if button left then move hero left 2
  if button right then move hero right 2
  change fall by 0.5
  move hero by 0, fall
  if hero.y > 96
    set hero.y to 96
    set fall to 0
  end
end

when button a
  if hero.y is 96 then set fall to 0 - {{7}}
end
`,
  },
  {
    id: 'gravity', verb: 'Jump', title: 'Moon gravity',
    try: 'How strong gravity is. Try 0.1 for the moon.',
    demo: 'a -*50',
    code: `when start
  spawn hero at 88, 96
  set fall to 0
end

every tick
  change fall by {{0.5}}
  move hero by 0, fall
  if hero.y > 96
    set hero.y to 96
    set fall to 0
  end
end

when button a
  if hero.y is 96 then set fall to -6
end
`,
  },
  {
    id: 'platform', verb: 'Jump', title: 'Land on a ledge',
    try: 'How high the ledge is. Try 50.',
    demo: 'right*20 a right*20 -*20 left*40',
    code: `when start
  spawn ledge at 100, {{70}}
  set ledge.w to 48
  spawn hero at 20, 96
  set fall to 0
end

every tick
  if button left then move hero left 2
  if button right then move hero right 2
  change fall by 0.5
  move hero by 0, fall
  set floor to 96
  if hero.x + 16 > ledge.x and hero.x < ledge.x + 48 and hero.y <= ledge.y - 16
    set floor to ledge.y - 16
  end
  if hero.y > floor and fall > 0
    set hero.y to floor
    set fall to 0
  end
end

when button a
  if fall is 0 then set fall to -8
end
`,
  },
  // ---------- Shoot ----------
  {
    id: 'shoot', verb: 'Shoot', title: 'Shoot up',
    try: 'How fast bullets fly. Try 1 for slow ones.',
    demo: 'a -*8 right*10 a -*8 left*10',
    code: `when start
  spawn ship at 88, 108
end

every tick
  if button left then move ship left 3
  if button right then move ship right 3
end

when button a
  spawn bullet at ship.x + 6, ship.y going up {{5}}
  set last.w to 4
  play sound "shoot"
end

when bullet leaves screen
  remove it
end
`,
  },
  {
    id: 'shoothit', verb: 'Shoot', title: 'Hit a target',
    try: 'Points for a hit. Try 100.',
    demo: 'a -*10',
    code: `when start
  spawn ship at 88, 108
  spawn target at 88, 10
  set target.dx to 1
end

every tick
  if target.x > 176 then set target.dx to -1
  if target.x < 0 then set target.dx to 1
end

when button a
  spawn bullet at ship.x + 6, ship.y going up 4
  set last.w to 4
end

when bullet touches target
  remove it
  change score by {{10}}
  play sound "boom"
end
`,
  },
  {
    id: 'facing', verb: 'Shoot', title: 'Shoot the way you face',
    try: 'Bullet speed. Try 8.',
    demo: 'right*10 a -*10 left*10 a -*10',
    code: `when start
  spawn hero at 88, 56
  set facing to 1
end

every tick
  if button left
    move hero left 2
    set facing to -1
  end
  if button right
    move hero right 2
    set facing to 1
  end
end

when button a
  spawn ball at hero.x + 4, hero.y + 4
  set last.w to 8
  set last.h to 8
  set last.dx to facing * {{4}}
end
`,
  },
  {
    id: 'shootback', verb: 'Shoot', title: 'Enemies shoot back',
    try: 'Seconds between enemy shots. Try 0.5.',
    demo: 'left*30 right*30',
    code: `when start
  set lives to 3
  spawn ship at 88, 108
  spawn alien at 88, 8
end

every tick
  if button left then move ship left 2
  if button right then move ship right 2
  move alien toward ship 0.5
  set alien.y to 8
end

every {{1}} seconds
  spawn zap at alien.x + 6, alien.y + 16 going down 3
  set last.w to 4
end

when zap touches ship
  remove it
  change lives by -1
  if lives is 0 then game over
end
`,
  },
  {
    id: 'ammo', verb: 'Shoot', title: 'Only 3 bullets at once',
    try: 'How many bullets can fly at once. Try 1.',
    demo: 'a -*2 a -*2 a -*2 a -*2 a -*20',
    code: `when start
  spawn ship at 88, 108
end

when button a
  if count bullet < {{3}}
    spawn bullet at ship.x + 6, ship.y going up 3
    set last.w to 4
  end
end

when bullet leaves screen
  remove it
end
`,
  },
  // ---------- Spawn waves ----------
  {
    id: 'rain', verb: 'Spawn waves', title: 'One every second',
    try: 'Seconds between drops. Try 0.2.',
    demo: '-*30',
    code: `every {{1}} seconds
  spawn drop at random 0 to 176, -16 going down 2
end

when drop leaves screen
  remove it
end
`,
  },
  {
    id: 'waves', verb: 'Spawn waves', title: 'Bigger waves each time',
    try: 'How many bats the first wave has. Try 5.',
    demo: '-*30',
    code: `when start
  set wave to {{1}}
end

every 3 seconds
  repeat wave times
    spawn bat at random 0 to 176, -16 going down 1
  end
  say "wave " + wave
  change wave by 1
end

when bat leaves screen
  remove it
end
`,
  },
  {
    id: 'sides', verb: 'Spawn waves', title: 'From both sides',
    try: 'How fast they cross. Try 3.',
    demo: '-*30',
    code: `every 1 seconds
  if random 1 to 2 is 1
    spawn fish at -16, random 10 to 110 going right {{1}}
  else
    spawn fish at 192, random 10 to 110 going left 1
  end
end

when fish leaves screen
  remove it
end
`,
  },
  {
    id: 'maxcount', verb: 'Spawn waves', title: 'Never more than 5',
    try: 'The most there can be at once. Try 20.',
    demo: '-*30',
    code: `every 10 ticks
  if count moth < {{5}}
    spawn moth at random 0 to 176, random 0 to 112
  end
end

every tick
  for each moth
    move it by random -1 to 1, random -1 to 1
  end
end
`,
  },
  {
    id: 'faster', verb: 'Spawn waves', title: 'Faster and faster',
    try: 'How fast the first rocks fall. Try 0.5.',
    demo: '-*30',
    code: `when start
  set speed to {{1}}
end

every 10 ticks
  spawn rock at random 0 to 176, -16 going down speed
  change speed by 0.05
end

when rock leaves screen
  remove it
end
`,
  },
  // ---------- Keep score ----------
  {
    id: 'score', verb: 'Keep score', title: 'Score when you grab it',
    try: 'Points for each gem. Try 100.',
    demo: 'right*40 left*40',
    code: `when start
  set score to 0
  spawn hero at 88, 100
end

every tick
  if button left then move hero left 3
  if button right then move hero right 3
end

every 1 seconds
  spawn gem at random 0 to 176, -16 going down 2
end

when hero touches gem
  remove other
  change score by {{10}}
  play sound "coin"
end
`,
  },
  {
    id: 'lives', verb: 'Keep score', title: 'Lives and game over',
    try: 'Lives to start with. Try 9.',
    demo: '-*30',
    code: `when start
  set lives to {{3}}
  spawn hero at 88, 100
end

every 1 seconds
  spawn rock at hero.x, -16 going down 3
end

when rock touches hero
  remove it
  change lives by -1
  play sound "ouch"
  if lives is 0 then game over
end
`,
  },
  {
    id: 'winat', verb: 'Keep score', title: 'Win at 50 points',
    try: 'Points needed to win. Try 20.',
    demo: 'a -*5',
    code: `when start
  set score to 0
end

when button a
  change score by 10
  if score >= {{50}} then you win
end

every tick
  write "press a" at 80, 60
end
`,
  },
  {
    id: 'combo', verb: 'Keep score', title: 'Combo bonus',
    try: 'Ticks you have to keep the combo going. Try 60.',
    demo: 'a -*5 a -*5 a -*40',
    code: `when start
  set score to 0
  set combo to 0
  set timer to 0
end

when button a
  change combo by 1
  change score by combo
  set timer to {{20}}
end

every tick
  change timer by -1
  if timer < 0 then set combo to 0
  write "combo " + combo at 70, 60
end
`,
  },
  {
    id: 'timebonus', verb: 'Keep score', title: 'Bonus for being quick',
    try: 'The most bonus you can get. Try 500.',
    demo: '-*60 a',
    code: `when start
  set score to 0
  set bonus to {{100}}
end

every 10 ticks
  if bonus > 0 then change bonus by -1
end

every tick
  write "bonus " + bonus at 70, 50
  write "press a to finish" at 60, 70
end

when button a
  change score by bonus
  you win
end
`,
  },
  // ---------- Pick up ----------
  {
    id: 'coin', verb: 'Pick up', title: 'A coin that comes back',
    try: 'How far the coin can land from the left. Try 60.',
    demo: 'right*40 down*20 left*40 up*20',
    code: `when start
  set score to 0
  spawn hero at 20, 56
  spawn coin at 120, 56
end

every tick
  if button left then move hero left 2
  if button right then move hero right 2
  if button up then move hero up 2
  if button down then move hero down 2
end

when hero touches coin
  change score by 1
  move other to random 0 to {{176}}, random 10 to 112
  play sound "coin"
end
`,
  },
  {
    id: 'key', verb: 'Pick up', title: 'A key opens the door',
    try: 'Where the key is. Try 40.',
    demo: 'right*60 left*30',
    code: `when start
  set haskey to no
  spawn hero at 10, 56
  spawn key at {{80}}, 56
  spawn door at 170, 56
end

every tick
  if button left then move hero left 2
  if button right then move hero right 2
end

when hero touches key
  remove other
  set haskey to yes
  say "got the key!"
end

when hero touches door
  if haskey then you win
  if not haskey then say "locked"
end
`,
  },
  {
    id: 'powerup', verb: 'Pick up', title: 'Power-up for a while',
    try: 'Seconds the power lasts. Try 10.',
    demo: 'right*40 left*40',
    code: `when start
  set speed to 1
  spawn hero at 10, 56
  spawn star at 60, 56
end

every tick
  if button left then move hero left speed
  if button right then move hero right speed
end

when hero touches star
  remove other
  set speed to 4
  play sound "power"
  wait {{3}}
  set speed to 1
end
`,
  },
  {
    id: 'collectall', verb: 'Pick up', title: 'Grab them all to win',
    try: 'How many apples. Try 10.',
    demo: 'right*40 down*20 left*40 up*20',
    code: `when start
  spawn hero at 88, 56
  repeat {{5}} times
    spawn apple at random 0 to 176, random 10 to 112
  end
end

every tick
  if button left then move hero left 2
  if button right then move hero right 2
  if button up then move hero up 2
  if button down then move hero down 2
end

when hero touches apple
  remove other
  if count apple is 0 then you win
end
`,
  },
  {
    id: 'carry', verb: 'Pick up', title: 'Carry it with you',
    try: 'How far above your head you carry it. Try 30.',
    demo: 'right*30 left*30',
    code: `when start
  set holding to no
  spawn hero at 20, 80
  spawn box at 100, 80
end

every tick
  if button left then move hero left 2
  if button right then move hero right 2
  if holding then move box to hero.x, hero.y - {{14}}
end

when hero touches box
  set holding to yes
end

when button b
  set holding to no
end
`,
  },
  // ---------- Build ----------
  {
    id: 'place', verb: 'Build', title: 'Put a block down',
    try: 'How many blocks you can carry. Try 20.',
    demo: 'right*10 a right*20 a right*20 a',
    code: `when start
  set blocks to {{5}}
  spawn hero at 20, 56
end

every tick
  if button left then move hero left 2
  if button right then move hero right 2
  if button up then move hero up 2
  if button down then move hero down 2
  write "blocks " + blocks at 4, 4
end

when button a
  if blocks > 0
    spawn block at hero.x, hero.y + 16
    change blocks by -1
  end
end
`,
  },
  {
    id: 'grid', verb: 'Build', title: 'Snap to a grid',
    try: 'The size of a grid square. Try 8.',
    demo: 'right*7 a right*7 a down*9 a left*9 a',
    code: `when start
  set size to {{16}}
  spawn hero at 20, 20
end

every tick
  if button left then move hero left 2
  if button right then move hero right 2
  if button up then move hero up 2
  if button down then move hero down 2
end

when button a
  spawn wall at hero.x - (hero.x mod size), hero.y - (hero.y mod size)
end
`,
  },
  {
    id: 'pickaxe', verb: 'Build', title: 'Knock blocks down',
    try: 'How many blocks in the row. Try 5.',
    demo: 'right*20 b left*20 b',
    code: `when start
  spawn hero at 8, 90
  repeat {{10}} times
    spawn block at 16 * count block, 60
  end
end

every tick
  if button left then move hero left 2
  if button right then move hero right 2
end

when button b
  for each block
    if distance it to hero < 34 then remove it
  end
end
`,
  },
  {
    id: 'craft', verb: 'Build', title: 'Trade 3 sticks for a fence',
    try: 'Sticks a fence costs. Try 1.',
    demo: 'right*50 a left*50 a',
    code: `when start
  set sticks to 0
  spawn hero at 88, 80
end

every tick
  if button left then move hero left 2
  if button right then move hero right 2
  write "sticks " + sticks at 4, 4
end

every 1 seconds
  if count stick < 3 then spawn stick at random 0 to 176, 80
end

when hero touches stick
  remove other
  change sticks by 1
end

when button a
  if sticks >= {{3}}
    change sticks by -3
    spawn fence at hero.x, hero.y - 20
  end
end
`,
  },
  // ---------- Bounce ----------
  {
    id: 'bounce', verb: 'Bounce', title: 'Bounce off the walls',
    try: 'How fast the ball starts across. Try 4.',
    demo: '-*30',
    code: `when start
  spawn ball at 20, 20
  set ball.dx to {{2}}
  set ball.dy to 1.5
end

every tick
  if ball.x < 0 or ball.x > 176 then set ball.dx to 0 - ball.dx
  if ball.y < 0 or ball.y > 112 then set ball.dy to 0 - ball.dy
end
`,
  },
  {
    id: 'paddle', verb: 'Bounce', title: 'Hit it with a paddle',
    try: 'How wide the paddle is. Try 64.',
    demo: 'left*20 right*40 left*20',
    code: `when start
  set lives to 3
  spawn paddle at 80, 116
  set paddle.w to {{32}}
  set paddle.h to 4
  spawn ball at 88, 20
  set ball.w to 6
  set ball.h to 6
  set ball.dx to 1.5
  set ball.dy to 2
end

every tick
  if button left then move paddle left 3
  if button right then move paddle right 3
  if ball.x < 0 or ball.x > 186 then set ball.dx to 0 - ball.dx
  if ball.y < 0 then set ball.dy to 2
end

when ball touches paddle
  set ball.dy to -2
  play sound "blip"
end

when ball leaves screen
  change lives by -1
  if lives is 0 then game over
  move it to 88, 20
end
`,
  },
  {
    id: 'breakbox', verb: 'Bounce', title: 'Bounce and break',
    try: 'How many boxes in the row. Try 6.',
    demo: '-*30',
    code: `when start
  repeat {{11}} times
    spawn box at 16 * count box + 4, 10
  end
  spawn ball at 88, 100
  set ball.w to 6
  set ball.h to 6
  set ball.dx to 1
  set ball.dy to -2
end

every tick
  if ball.x < 0 or ball.x > 186 then set ball.dx to 0 - ball.dx
  if ball.y < 0 or ball.y > 122 then set ball.dy to 0 - ball.dy
end

when ball touches box
  remove other
  set it.dy to 0 - it.dy
  play sound "blip"
  if count box is 0 then you win
end
`,
  },
  // ---------- Timers ----------
  {
    id: 'countdown', verb: 'Timers', title: 'Countdown clock',
    try: 'Seconds on the clock. Try 5.',
    demo: '-*30',
    code: `when start
  set time to {{10}}
end

every 1 seconds
  change time by -1
  if time is 0 then game over
end

every tick
  write "time " + time at 80, 60
end
`,
  },
  {
    id: 'later', verb: 'Timers', title: 'Do it a bit later',
    try: 'Seconds to wait. Try 0.5.',
    demo: 'a -*60',
    code: `when button a
  say "ready..."
  wait {{2}}
  say "go!"
  play sound "jump"
end

every tick
  write "press a" at 80, 60
end
`,
  },
  {
    id: 'blink', verb: 'Timers', title: 'Blink on and off',
    try: 'Ticks between blinks. Try 3.',
    demo: '-*30',
    code: `when start
  spawn lamp at 88, 56
end

every {{15}} ticks
  if lamp.visible
    hide lamp
  else
    show lamp
  end
end
`,
  },
  {
    id: 'daynight', verb: 'Timers', title: 'Day and night',
    try: 'Seconds in a day. Try 1.',
    demo: '-*30',
    code: `when start
  set day to yes
  set background to 23
end

every {{3}} seconds
  if day
    set day to no
    set background to 1
  else
    set day to yes
    set background to 23
  end
end
`,
  },
  // ---------- Look and sound ----------
  {
    id: 'say', verb: 'Look and sound', title: 'Say something big',
    try: 'Seconds before it speaks. Try 0.1.',
    demo: '-*30',
    code: `when start
  wait {{1}}
  say "boo!"
  play sound "ghost"
end
`,
  },
  {
    id: 'write', verb: 'Look and sound', title: 'Write small words',
    try: 'The color of the words, 0 to 23. Try 22.',
    demo: '-*30',
    code: `every tick
  write "hello from gloam" at 50, 50 in {{15}}
  write "tick " + tick at 50, 60
end
`,
  },
  {
    id: 'flash', verb: 'Look and sound', title: 'Flash when hit',
    try: 'Color it flashes, 0 to 23. Try 12.',
    demo: 'right*20 left*20',
    code: `when start
  spawn hero at 40, 56
  spawn spike at 100, 56
end

every tick
  if button left then move hero left 2
  if button right then move hero right 2
end

when hero touches spike
  set it.color to {{17}}
  play sound "ouch"
  wait 0.3
  set it.color to 6
end
`,
  },
  {
    id: 'sounds', verb: 'Look and sound', title: 'Every built-in sound',
    try: 'Which sound A plays: change the 1 to a number from 1 to 8.',
    demo: 'a -*20',
    code: `when start
  set pick to {{1}}
end

when button a
  if pick is 1 then play sound "blip"
  if pick is 2 then play sound "coin"
  if pick is 3 then play sound "jump"
  if pick is 4 then play sound "shoot"
  if pick is 5 then play sound "boom"
  if pick is 6 then play sound "ouch"
  if pick is 7 then play sound "power"
  if pick is 8 then play sound "ghost"
end

every tick
  write "press a" at 80, 60
end
`,
  },
  {
    id: 'grow', verb: 'Look and sound', title: 'Grow bigger',
    try: 'How big it can grow. Try 60.',
    demo: '-*30',
    code: `when start
  spawn blob at 80, 50
end

every 5 ticks
  if blob.w < {{40}}
    change blob.w by 1
    change blob.h by 1
  end
end
`,
  },
];

const MARK = /\{\{(-?[0-9.]+)\}\}/;

// The code with the {{ }} marks taken out, ready to run.
export function cardCode(card) {
  return card.code.replace(new RegExp(MARK.source, 'g'), '$1');
}

// Where the try-changing-this number is: { line (1-based), start, end (columns), value }.
export function tryNumber(card) {
  const lines = card.code.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(MARK);
    if (m) {
      const plainBefore = lines[i].slice(0, m.index).replace(new RegExp(MARK.source, 'g'), '$1');
      return { line: i + 1, start: plainBefore.length, end: plainBefore.length + m[1].length, value: m[1] };
    }
  }
  return null;
}

// The card as a cart you can play on its own.
export function cardCart(card) {
  return { gloam: 1, name: `card: ${card.title}`, code: cardCode(card) };
}

// Buttons the preview holds on tick t.
export function demoButtons(demo, t) {
  const steps = [];
  for (const part of String(demo || '-').trim().split(/\s+/)) {
    const [b, n] = part.split('*');
    steps.push({ b: b === '-' ? null : b, n: Math.max(1, +(n || 1)) });
  }
  const total = steps.reduce((s, x) => s + x.n, 0);
  let k = t % total;
  for (const s of steps) {
    if (k < s.n) return s.b ? { [s.b]: true } : {};
    k -= s.n;
  }
  return {};
}

// Adds a card's code to the end of someone's program.
export function insertCard(code, card) {
  const base = String(code || '').replace(/\s+$/, '');
  return (base ? base + '\n\n' : '') + `# from the show me card "${card.title}"\n` + cardCode(card);
}
