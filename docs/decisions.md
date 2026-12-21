# Decision log

Every choice the specs didn't settle, and every change after they were frozen, with the reason. Newest last.

## Phase 1 - specs

1. **Events, not a main loop.** A game is `when` / `every` / `to` blocks. A first-time coder already thinks "when this happens, do that".
2. **Case never matters, `#` starts a note.** Fewer ways to be wrong.
3. **Dots for values (`hero.x`).** Short, and it's what every other language uses, so it transfers. `hero's x` gets a friendly error pointing at the dot.
4. **A kind name means the oldest one still around.** `move hero left 2` reads naturally when there's one hero; `for each` handles many.
5. **Acting on a missing thing does nothing; reading from one is an error.** Moving a ghost that's gone is harmless, but reading `ghost.x` when there's no ghost usually means the game is asking the wrong question.
6. **`wait N` means seconds** unless it says `ticks`. Seconds are what a kid thinks in.
7. **`a` and `b` can be variable names.** They only mean buttons right after `button`. Direction words stay reserved so `if left then` gets a helpful error instead of a confusing one.
8. **`score` and `lives` read as 0 before they're set.** Every other variable read before it's set is an error, because that's usually a typo or a missing `when start` line.

## Phase 2 - interpreter and core

9. **`touches` fires once when contact starts**, per pair of things, not every tick they overlap. Otherwise one hit would drain every life at once.
10. **Hidden things don't touch.** Hiding is how a game makes something "not there" without removing it.
11. **`leaves screen` only fires for things that have been on screen.** Spawning a bat just above the top edge shouldn't count as it leaving.
12. **An `every` block that's mid-`wait` doesn't start again** until it finishes, so `every tick` + `wait 1` can't pile up thousands of copies.
13. **Loops stop at 200,000 instructions in one tick** with the "stuck in a loop" message. That's far more than any real game needs.
14. **Random is seeded.** Tests use a fixed seed so runs repeat exactly; the player page uses a fresh seed each play.
15. **On-screen text uses GLOAM's own 3 x 5 pixel font**, upper case only. Fits the 192 x 128 screen and avoids blurry browser fonts.
16. **Things with no sprite draw as a placeholder** (a rounded block in their color, with two eyes), so every example runs before any art exists.
17. **The phase 2 player page uses a plain text box for code.** The real code, sprite, map and sound editors are phase 3.
18. **Touch buttons appear on touch screens now**, basic version. Phase 6 polishes them.

## Phase 3 - editors

19. **One page, six tabs** (Play, Code, Sprites, Map, Sounds, Show me). On a wide screen the game stays beside whichever editor is open; on a phone the editor takes the whole screen and Run jumps back to Play.
20. **The cart being edited autosaves on the device** (the "workbench"). Opening another game asks first if there are unsaved changes. Keeping several carts is the shelf, in phase 5.
21. **Spawn points are just code.** Placing one adds `spawn KIND at X, Y` to the end of `when start` (making that block if needed). The map shows every `spawn` line that uses plain numbers, and dragging one rewrites its numbers. No new cart field, and the kid can see exactly what the map did.
22. **Map tiles are drawn in the sprite editor** (an 8 x 8 mode), and "solid" is a checkbox there. One drawing tool to learn instead of two.
23. **Art, map and sound changes show up in the running game straight away; code changes wait for Run.** Restarting on every pixel would be annoying; running half-typed code would be worse.
24. **Show me cards are code only** (no sprites), so adding one can never clash with the kid's art. "Add to my code" puts the card at the end with a `# from the show me card ...` note and makes the try-this number glow.
25. **49 cards, not 40.** Each verb wanted at least three to show a range. They live in `src/cards/cards.js` so Node tests run every one.
26. **The note keyboard runs C3 to C6** and opens at C4. Low notes are for spooky music; most effects live around C5.
27. **One Undo for the editors** (a whole pen stroke or drag is one step). Typing in the code box uses the browser's own undo, so a sentence isn't 40 separate steps.
28. **Code is checked while you type**, after a short pause, and the error line turns red before you even press Run.

## Open questions for later phases

- **Scrolling.** The map is exactly one screen and there's no camera. Launch game 9 (Deep dive) is a side-scroller. Phase 4 should either add a `camera` (log it here) or rework Deep dive as single-screen.
