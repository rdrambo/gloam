// Launch game 2: Pumpkin breaker. Bouncing and collisions.

export default {
  gloam: 1,
  id: 'pumpkin',
  name: 'Pumpkin breaker',
  about: 'Bounce the ball off your paddle and smash every pumpkin in the patch.',
  controls: 'Left and right move the paddle. Hit the ball near the ends to send it sideways.',
  teaches: 'bouncing, collisions',
  tweaks: [
    { text: 'Make the paddle faster', find: 'set paddlespeed to 3', from: '3', to: '6' },
    { text: 'Start with 9 lives', find: 'set lives to 3', from: '3', to: '9' },
    { text: 'Plant only one row of pumpkins', find: 'set rows to 3', from: '3', to: '1' },
  ],
  code: `# PUMPKIN BREAKER
# Bounce the ball off your paddle and smash every pumpkin.
# Left and right move. Hit the ball with the ends of the paddle to aim it.

when start
  # ---- try changing these ----
  set lives to 3
  set paddlespeed to 3   # how fast the paddle slides
  set ballspeed to 2     # how fast the ball goes up and down
  set rows to 3          # rows of pumpkins
  # ----------------------------
  set score to 0
  set background to 14
  spawn paddle at 80, 114
  set paddle.w to 32      # the paddle is two pictures wide...
  set paddle.h to 6
  spawn paddle_end at 96, 114   # ...so this thing just draws its right half
  # plant the pumpkin patch: rows of 10
  set row to 0
  repeat rows times
    set col to 0
    repeat 10 times
      spawn pumpkin at 16 + col * 16, 14 + row * 12
      set last.h to 12
      if row is 0 then set last.look to "jack"
      change col by 1
    end
    change row by 1
  end
  do new_ball
end

# Puts a fresh ball just above the paddle.
to new_ball
  spawn ball at paddle.x + 13, 100
  set ball.w to 6
  set ball.h to 6
  set ball.dx to 1
  set ball.dy to 0 - ballspeed
end

every tick
  # slide the paddle, but not off the screen
  if button left then move paddle left paddlespeed
  if button right then move paddle right paddlespeed
  if paddle.x < 0 then set paddle.x to 0
  if paddle.x > 160 then set paddle.x to 160
  move paddle_end to paddle.x + 16, paddle.y
  # bounce off the sides and the top
  if ball.x < 0 then set ball.dx to abs ball.dx
  if ball.x > 186 then set ball.dx to 0 - abs ball.dx
  if ball.y < 9 then set ball.dy to abs ball.dy
end

# The ball hits the paddle: send it back up.
# Where it lands on the paddle decides the angle: the middle goes straight up, the ends go sideways.
when ball touches paddle
  set it.dy to 0 - abs it.dy
  set it.dx to (it.x + 3 - (other.x + 16)) / 6
  play sound "bonk"
end

# The ball hits a pumpkin: smash it and bounce away from it.
when ball touches pumpkin
  if it.y + 3 > other.y + 6
    set it.dy to abs it.dy
  else
    set it.dy to 0 - abs it.dy
  end
  remove other
  change score by 10
  play sound "splat"
  if count pumpkin is 0 then you win
end

# Missed it! Lose a life and serve a new ball.
when ball leaves screen
  remove it
  change lives by -1
  play sound "ouch"
  if lives is 0 then game over
  do new_ball
end
`,
  sprites: {
    paddle: [
      '.lllllllllllllll', 'lffffffffffffff6', 'lkkkkkkkkkkkkkkk', '.kkkkkkkkkkkkkkk', ...Array(12).fill('................'),
    ],
    paddle_end: [
      'llllllllllllll..', '6ffffffffffffffl', 'kkkkkkkkkkkkkkkl', 'kkkkkkkkkkkkkkk.', ...Array(12).fill('................'),
    ],
    ball: ['.66...', '666f..', '66ff..', '.ff...', ...Array(12).fill('')].map((r) => r.padEnd(16, '.')),
    pumpkin: [
      '.......dd.......',
      '......dd........',
      '...gggglgggg....',
      '..gggflgggllg...',
      '.ggfgglggglggg..',
      '.ggggglggglggg..',
      '.gggglgggglggg..',
      '.gggglgggglggg..',
      '..ggglggggglg...',
      '...lllllllll....',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
    jack: [
      '.......dd.......',
      '......dd........',
      '...gggglgggg....',
      '..gggggggggggg..',
      '.ggfgggggggggg..',
      '.gg0ff0gg0ff0g..',
      '.ggg00gggg00gg..',
      '.gggggg00ggggg..',
      '..g0fff0fff0g...',
      '...lll000lll....',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  sounds: {
    bonk: { voice: 'square', notes: 'G4' },
    splat: { voice: 'noise', notes: 'C5 G4' },
  },
};
