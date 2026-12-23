# Changelog

## 0.6.0 - phase 6, polish and report

- Phones: quick taps always register, the touch pad sits beside the screen when the phone is sideways, a tighter header on narrow screens, the START button label fits, and sound unlocks more reliably.
- Speed: the screen only redraws when the game ticks.
- `docs/report.md`: what got built, what to try first, rough edges, the decision log in short, and ten games to build together in one sitting.

## 0.5.0 - phase 5, manual and cartridges

- Link carts: Carts > Copy a link packs the whole game into a web address. Opening it loads the game, ready to play.
- Picture carts: Carts > Save as a picture makes a PNG of a cartridge with the game's name and a frame on the label, and the game hidden in its pixels. Drop it on the screen, or use Open a picture, to load it.
- My carts: save carts on the device, then open, share or remove them.
- The manual: `manual.html`, the GLOAM Gazette. A welcome, five lessons, three type-in games with Play it now links, and ideas for what to make next.
- Tests: every launch game and example comes back from a link and from a picture exactly the same; every manual listing runs as printed.

## 0.4.0 - phase 4, the launch ten

- Ten launch games, easiest first: Firefly jar, Pumpkin breaker, Bat swarm, Crate logic, Lantern maze, Junk orbit, Last light, Scrap fort, Deep dive and The manor. Each is commented in plain words and lists three numbers to try changing.
- Things can glow: `glow` lights a circle round a thing and leaves the rest of the screen dark.
- High scores: the top 5 for each cart, shown on the Play tab and in attract mode.
- Attract mode: an unchanged launch game plays itself behind its title and high scores until someone presses a button.
- Play tab: about, controls, high scores, and a "Try changing" list with "Show me where" buttons.
- Tests: a bot plays every game on three seeds and must win within a sensible score; every game survives button mashing and nobody playing; every tweak changes its game.

## 0.3.0 - phase 3, editors

- New app page with tabs: Play, Code, Sprites, Map, Sounds and Show me. The cart you're working on saves itself.
- Code editor: syntax colors, line numbers, live error checking with the bad line marked, auto-indent, Tab, Ctrl+Enter to run.
- Sprite editor: 16 x 16 sprites and 8 x 8 map tiles, the 24 colors plus see-through, pen, fill, flip, turn, nudge, copy, solid tiles.
- Map editor: paint, fill, wall round the edge, and spawn points that write `spawn` lines into `when start` (drag to move, right-click or long press to remove).
- Sound editor: four voices, a C3-C6 keyboard to tap notes, rest, longer, take back, sound effects and music.
- Show me: 49 tiny working programs in 11 groups, each with a live 10-second preview and one glowing number to try changing.
- Tests: every card runs on its own; a game is built from a blank cart using only editor steps.

## 0.2.0 - phases 1 and 2

- Machine spec and language spec written and frozen (`docs/`).
- Language: tokenizer, parser with friendly errors, and an interpreter with events, things, `wait`, `to` blocks and a stuck-loop guard.
- Machine core: 192 x 128 screen, 24-color palette, sprites, tile map with solid tiles, HUD, game over / you win with saved high score.
- Renderer (works headless for tests), Web Audio sound with 4 voices, keyboard / gamepad / touch input.
- Player page: pick one of 20 example programs, play it, edit the code and run it.
- Test suite: 110 tests covering the language, 30 friendly error messages, every example, and rendering.
