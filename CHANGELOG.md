# Changelog

## 0.2.0 - phases 1 and 2

- Machine spec and language spec written and frozen (`docs/`).
- Language: tokenizer, parser with friendly errors, and an interpreter with events, things, `wait`, `to` blocks and a stuck-loop guard.
- Machine core: 192 x 128 screen, 24-color palette, sprites, tile map with solid tiles, HUD, game over / you win with saved high score.
- Renderer (works headless for tests), Web Audio sound with 4 voices, keyboard / gamepad / touch input.
- Player page: pick one of 20 example programs, play it, edit the code and run it.
- Test suite: 110 tests covering the language, 30 friendly error messages, every example, and rendering.
