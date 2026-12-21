# GLOAM - notes for Claude Code

Read `docs/plan.md` first. It says which phase is next and what "done" means for each.

## Rules

- Vanilla JS (ES modules) and Canvas 2D. No framework, no build step, no npm dependencies.
- `npm test` must pass before any commit. Add tests for anything new; the runtime is headless-testable (`src/machine`, `src/render/raster.js`).
- `docs/machine-spec.md` and `docs/language-spec.md` are frozen. To change either, add a numbered entry to `docs/decisions.md` saying what changed and why, then update the spec.
- Every error a player can see is a plain sentence with a line number, in the voice of `src/lang/errors.js` and `test/errors.test.js`. Never show JS errors to a player.
- Everything is an original design: no names, characters, art, music or level layouts from existing games or consoles.
- The audience is a 12-year-old first-time coder. Prefer fewer words, plainer names, and examples over explanations.
- Keep browser-only code (`src/render/canvas.js`, `src/sound`, `src/input`, `src/ui`, `src/main.js`) thin; logic belongs in modules Node can test (`src/editor`, `src/cards`, `src/player`, `src/carts`, `games`).
- End each phase with a commit and a `CHANGELOG.md` entry.
