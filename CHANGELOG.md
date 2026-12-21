# Changelog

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
