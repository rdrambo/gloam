# GLOAM machine spec

Status: **frozen** (phase 1). Changes after this point go in `docs/decisions.md` with a reason.

GLOAM is a made-up arcade machine that glows at dusk. Everything here is an original design.

## At a glance

| Part | Spec |
|---|---|
| Screen | 192 x 128 pixels, 3:2, scaled up with crisp pixels |
| Palette | 24 fixed colors, index `0`-`9` then `a`-`n` |
| Speed | 30 ticks a second, fixed |
| Sprites | 16 x 16, up to 64 things on screen, up to 128 sprite designs per cart |
| Tiles | 8 x 8, one tile map of 24 x 16 tiles (exactly one screen) |
| Sound | 4 voices: square, soft, noise, wobble |
| Input | d-pad (up, down, left, right), A, B, START |
| Cart limits | 2,000 lines of code, 128 sprites, 32 sounds, 8 tunes |

## Screen

- 192 pixels wide, 128 tall. Origin `0, 0` is the top left. `x` grows to the right, `y` grows downward.
- Drawn in this order every tick: background color, tile map, things (oldest first), `write` text, the HUD, messages.
- The HUD is one 8 pixel strip at the top. It appears only when the game sets `score` or `lives`.

## Palette

Each color has one character so sprites can be written as text.

| Index | Hex | Name |
|---|---|---|
| 0 | `#0b0a14` | void |
| 1 | `#1b1a33` | night |
| 2 | `#2c2a5a` | indigo |
| 3 | `#4a3f8c` | dusk |
| 4 | `#7a62c9` | lavender |
| 5 | `#b9a7f0` | lilac |
| 6 | `#f2efe6` | bone |
| 7 | `#8f8aa3` | fog |
| 8 | `#4e4a63` | slate |
| 9 | `#1f3b4d` | deep teal |
| a | `#2f6f7a` | teal |
| b | `#4fb3a6` | sea glass |
| c | `#a8f06c` | ghost green |
| d | `#3e8e3a` | moss |
| e | `#1d4d2b` | forest |
| f | `#ffd36b` | lantern |
| g | `#ff9f43` | pumpkin |
| h | `#e8553f` | ember |
| i | `#9c2c3f` | plum |
| j | `#5a1e2e` | dried rose |
| k | `#6b4226` | bark |
| l | `#c08552` | copper |
| m | `#ff6fb5` | neon pink |
| n | `#59c8ff` | arcade blue |

`.` in a sprite means see-through. The default background is `1` (night). In code, colors are numbers 0-23 (`a` is 10, `n` is 23).

## Things

Everything that moves is a **thing**. A thing has a **kind** (its name, like `hero` or `ghost`) and these built-in values:

| Value | Meaning | Default |
|---|---|---|
| `x`, `y` | top left corner, in pixels | where it spawned |
| `w`, `h` | size of its hit box | 16, 16 |
| `dx`, `dy` | drift per tick, added automatically | 0, 0 |
| `look` | which sprite it shows | its kind name |
| `color` | color used when it has no sprite | picked from its kind name |
| `visible` | shown or hidden | yes |
| `glow` | light radius in pixels; if any thing glows, everything outside the light is dark | 0 |

A game can add any other value to a thing (`set it.speed to 3`).

- At most 64 things exist at once. Spawning a 65th quietly does nothing and the editor shows a warning.
- A thing that drifts more than 64 pixels past any edge is removed automatically, right after its `leaves screen` event.
- A thing with no matching sprite is drawn as a placeholder: a rounded block in its color with two eyes. So games work before any art is drawn.

## Sprites

A sprite is 16 rows of 16 characters, one palette character or `.` per pixel.

## Tile map

- Tiles are 8 x 8, written like sprites (8 rows of 8 characters).
- A cart can have one map: 16 rows of 24 tile characters. Each tile character names a tile in the cart. `.` is empty.
- The map is drawn behind things. Tiles listed in the cart as `solid` block movement made with `move`.

## Sound

Four voices, each playing one note at a time:

| Voice | Sound |
|---|---|
| `square` | bright arcade beep |
| `soft` | rounded, flute-like |
| `noise` | hiss, crash, footsteps |
| `wobble` | square with a vibrato, for spooky things |

A sound is a voice plus a note string. Notes are written `C4`, `D#4`, `Bb3`; `-` is a rest; `:2` holds a note for two beats. One beat is 3 ticks for sound effects and 6 ticks for music.

Example: `square` `"C5 E5 G5:2"` is a little rising coin chime.

Built-in sounds, usable in any cart: `blip`, `coin`, `jump`, `shoot`, `boom`, `ouch`, `power`, `ghost`.

Music plays on voice 4 and loops until `stop music`. Effects take the first free voice of the 3 others.

## Input

| Button | Keyboard | Gamepad | Touch |
|---|---|---|---|
| up, down, left, right | arrow keys or WASD | d-pad or left stick | on-screen d-pad |
| A | Z, J or Space | bottom face button | on-screen A |
| B | X or K | right face button | on-screen B |
| START | Enter | start | on-screen START |

## Game states

- **running** - events fire, things move.
- **game over** / **you win** - everything freezes, a banner shows the final score, START restarts the cart. The top 5 scores for each cart are kept on the device, and the banner says when you made the table.
- **error** - the game stops and shows a friendly message pointing at the line.

## Carts

A cart is one JSON object:

```json
{
  "gloam": 1,
  "name": "Firefly jar",
  "code": "when start\n  spawn hero at 88, 100\nend\n",
  "sprites": { "hero": ["................", "... 16 rows ..."] },
  "tiles": { "w": ["8 rows of 8"] },
  "solid": "w",
  "map": ["24 tile characters", "... 16 rows ..."],
  "sounds": { "zap": { "voice": "square", "notes": "C6 G5 C5" } },
  "music": { "theme": { "voice": "wobble", "notes": "A3 C4 E4 C4" } }
}
```

Only `gloam`, `name` and `code` are required. Launch games also carry `id`, `about`, `controls`, `teaches` and `tweaks`, which the player uses and the machine ignores.

**Link carts.** The cart's JSON, squashed with deflate and written in URL-safe base64, after `#cart=` at the end of the page's address. Opening the link loads the game.

**Picture carts.** A 224 x 240 PNG that looks like a cartridge, with the cart's name and a frame of the game on the label. The cart is hidden in the lowest 2 bits of every red, green and blue value: the letters `GLOAM1`, the length as 4 bytes, then the deflated JSON. About 40 KB fits, far more than any launch game needs. Resizing or re-saving the picture as a JPEG breaks it.
