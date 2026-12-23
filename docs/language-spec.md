# GLOAM language spec

Status: **frozen** (phase 1). Changes after this point go in `docs/decisions.md` with a reason.

The GLOAM language is for someone who has never coded. It reads like instructions. A game is a set of **events**: when this happens, do that.

```
when start
  set lives to 3
  spawn hero at 88, 100
end

every tick
  if button left then move hero left 2
  if button right then move hero right 2
end

when hero touches ghost
  change lives by -1
  play sound "ouch"
  if lives is 0 then game over
end
```

## Ground rules

- **Upper or lower case doesn't matter.** `Move Hero Left 2` works.
- **One instruction per line.** Indent however you like; indenting is just for people.
- **Every block ends with `end`.**
- **Notes:** anything after `#` on a line is ignored.
- **Text** goes in double quotes: `"hello"`.
- **Numbers** can be whole or decimal: `3`, `0.5`, `-2`.

## Events

Every instruction lives inside an event block. These are the only things allowed at the top of a program.

| Event | Runs |
|---|---|
| `when start` | once, when the game starts |
| `every tick` | 30 times a second |
| `every 10 ticks` | every 10th tick |
| `every 2 seconds` | every 60 ticks |
| `when button a` | once each time A is pressed (also `b`, `start`, `up`, `down`, `left`, `right`) |
| `when hero touches ghost` | once each time a hero and a ghost start touching |
| `when bullet leaves screen` | once when a bullet goes fully off screen |
| `to explode` | only when something says `do explode` |

Inside `when A touches B`, `it` is the A thing and `other` is the B thing. Inside `when A leaves screen`, `it` is the thing that left.

If an `every` block is still in the middle of a `wait`, it doesn't start again until it finishes.

## Things

`spawn` makes a thing. Its kind is any name you choose.

```
spawn ghost at 20, 30
spawn bullet at hero.x, hero.y going up 4
```

How to point at a thing:

| Write | Means |
|---|---|
| `hero` | the oldest hero still around |
| `it` | the thing this event or `for each` is about |
| `other` | the second thing in a `touches` event |
| `last` | the thing spawned most recently |

Read or change a thing's values with a dot: `hero.x`, `set it.dy to -3`. Built-in values are `x`, `y`, `w`, `h`, `dx`, `dy`, `look`, `color`, `visible`, `glow` (see the machine spec). Any other name makes a new value on that thing.

If an instruction tries to move or remove a thing that isn't there (all the ghosts are gone), it quietly does nothing. Reading a value from a thing that isn't there is an error, because the game is probably asking the wrong question.

## Instructions

| Instruction | Example |
|---|---|
| `set NAME to VALUE` | `set score to 0`, `set it.speed to 2`, `set background to 9` |
| `change NAME by VALUE` | `change score by 10` |
| `if CHECK then INSTRUCTION` | `if score > 99 then you win` |
| `if CHECK` ... `else if CHECK` ... `else` ... `end` | see below |
| `repeat N times` ... `end` | `repeat 5 times` |
| `repeat while CHECK` ... `end` | `repeat while count ghost < 3` |
| `for each KIND` ... `end` | `for each ghost` (inside, `it` is each ghost in turn) |
| `spawn KIND at X, Y` | add `going up 4` to set its drift |
| `move THING DIRECTION N` | `move hero left 2` (up, down, left, right) |
| `move THING toward THING N` | `move it toward hero 1` |
| `move THING by DX, DY` | `move hero by 1, -1` |
| `move THING to X, Y` | `move hero to 88, 100` |
| `remove THING` | `remove other` |
| `show THING` / `hide THING` | `hide hero` |
| `say TEXT` | big message in the middle for 2 seconds |
| `write VALUE at X, Y` | small text this tick only; add `in COLOR` |
| `play sound "NAME"` | `play sound "coin"` |
| `play music "NAME"` / `stop music` | music loops until stopped |
| `wait N` | wait N seconds; `wait 10 ticks` for ticks |
| `do NAME` | run a `to NAME` block |
| `game over` | end the game (lost) |
| `you win` | end the game (won) |

Block `if`:

```
if lives is 0
  game over
else if lives is 1
  say "last life!"
else
  play sound "ouch"
end
```

`move` won't push a thing into a solid map tile. `move ... to` jumps there regardless.

## Values

- **Variables** are made by `set`. Any name that isn't a word GLOAM already uses. There's only one of each, shared by the whole game.
- **`score` and `lives`** are ordinary variables, but if the game sets them they show in the HUD at the top. The best `score` is saved as the high score.
- **`background`** is the background color (0-23).
- **`tick`** counts ticks since the game started.

## Checks and math

| Write | Means |
|---|---|
| `a + b`, `a - b`, `a * b`, `a / b`, `a mod b` | math (`+` joins text too: `"score: " + score`) |
| `a is b`, `a = b` | equal |
| `a is not b` | not equal |
| `a < b`, `a > b`, `a <= b`, `a >= b` | compare |
| `check and check`, `check or check`, `not check` | combine checks |
| `hero touches ghost` | true if they're touching right now |
| `button left` | true while left is held |
| `random 1 to 6` | a whole number from 1 to 6 |
| `count ghost` | how many ghosts there are |
| `distance hero to ghost` | pixels between their centers |
| `abs n` | n without its minus sign |
| `yes`, `no` | true and false |

## Words GLOAM uses

`when start every tick ticks seconds button touches leaves screen to do set change by if then else end repeat times while for each spawn at going move toward remove show hide say write in play sound music stop wait game over you win is not and or random count distance abs it other last yes no mod tick background score lives up down left right`

`a` and `b` mean buttons only right after `button`, so they can also be variable names.

## Friendly errors

Errors are plain sentences with the line number. Examples of the voice:

- `Line 4: I don't know what "jmup" means. Did you mean "jump"?`
- `Line 2: You started a "when" block but never wrote "end".`
- `Line 7: You used "lifes" before setting it. Did you mean "lives"?`
- `Line 9: There's no hero right now, so I can't read hero.x.`
- `Line 12: Your game got stuck going round and round in a loop. Is there a "repeat while" that never stops?`
- `Line 1: Instructions need to live inside a "when", "every" or "to" block.`

## Order of things in a tick

1. Read buttons.
2. `when start` (first tick only), then `when button` events.
3. `every` events.
4. Anything waiting whose time is up carries on.
5. Every thing drifts by its `dx`, `dy`.
6. New `touches` events fire.
7. `leaves screen` events fire; far-away things are removed.
8. Draw.

## Example programs

The 20 example programs in `examples/` are written against this spec only, and the test suite runs every one of them.
