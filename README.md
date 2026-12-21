# GLOAM

A tiny made-up arcade console that glows at dusk, with its own beginner language. Built so Spencer can play games, open them up, change a number, and see the game change.

```
when start
  set lives to 3
  spawn hero at 88, 100
end

every tick
  if button left then move hero left 2
  if button right then move hero right 2
end
```

## Try it

Once GitHub Pages is on, the player is at the repo's Pages address. Locally:

```
npm run serve
```

Then open http://localhost:8000. (It needs a web server; opening `index.html` as a file won't load the examples.)

Controls: arrows or WASD, Z = A, X = B, Enter = START. On a phone, on-screen buttons appear.

## Run the tests

```
npm test
```

Node 20 or newer. No dependencies.

## What's where

| Path | What |
|---|---|
| `docs/plan.md` | the full build plan, phases 1-6 |
| `docs/machine-spec.md` | the machine: screen, palette, sprites, sound, input, carts |
| `docs/language-spec.md` | the language, every instruction, the friendly errors |
| `docs/decisions.md` | every choice the specs didn't settle |
| `src/lang/` | tokenizer, parser, error messages |
| `src/machine/` | the machine: interpreter, palette, font, sounds |
| `src/render/` | drawing (headless raster + canvas) |
| `src/editor/` | editor logic Node can test: highlighting, pixels, map, notes, carts |
| `src/cards/` | the show me cards |
| `src/ui/` | the browser editors (thin) and the stylesheet |
| `src/sound/`, `src/input/` | Web Audio and controls |
| `games/` | the launch ten, their bots, and map helpers |
| `src/player/` | attract mode (Node can run it) |
| `src/carts/` | link carts, picture carts (own PNG reader and writer), the My carts shelf |
| `manual.html` | the manual, styled as a magazine |
| `examples/` | 20 short example programs |
| `test/` | the test suite |

## Status

Phases 1-5 are done: specs, interpreter, emulator core, 20 examples, editors, show me cards, the launch ten with attract mode, link and picture carts, the manual, tests. Next is phase 6 (polish and report). See `docs/plan.md`.
