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

## Phase 4 - the launch ten

29. **Things can glow (spec change).** A new built-in value, `glow`, default 0. If any thing on screen has `glow` above 0, the screen goes dark except within `glow` pixels of each glowing thing, with a dim band at the edge. Four of the ten games are about light (fireflies, a lantern, a campfire, a sub going deep), and faking that with big black sprites would have been far harder for a kid to change. Added to the machine spec's thing table and the language spec's list of built-in values. `glow` is not a new word: it's a value name like `look`.
30. **Top 5 scores for each cart (spec change).** The machine already kept the best score; now it keeps a table of the top 5 on the device, and the end banner says "NUMBER 3 ON THE TABLE!" when you get on it. Attract mode shows the table. No initials: typing three letters with a d-pad is fiddly, and a family shares one device anyway. The machine spec's game states line now says "top 5".
31. **No scrolling.** Closes the phase 3 open question. Deep dive is one screen: the world drifts up past the sub, and the depth meter counts down to the wreck. A camera would have added words to the language for one game.
32. **The launch games are ES modules** (`games/*.js`), each exporting one cart. Node tests and the browser import the same file, with no build step. The art is written as rows of palette characters right in the file.
33. **Bots are plain JS**, one per game in `games/bots.js`. A bot reads the machine like a player reads the screen and returns buttons. The tests use them to prove each game is winnable, and attract mode uses them to play.
34. **Each game has three tweaks** stored with the cart: which line, which number, what to try. The Play tab lists them with a "Show me where" button that jumps to the number in the code. Tests check each tweak still finds its number and changes the game.
35. **Attract mode only runs for launch games you haven't changed.** A bot written for the original code may walk into walls in a remixed one. The bot's own scores never go on the table.
36. **A finished launch game goes back to attract mode after 5 quiet seconds**, like an arcade cabinet. Any fresh button press starts a game.
37. **Small hit boxes sit in the top-left of the sprite.** The hit box is anchored at x, y like the sprite, so a 12 x 12 hero is drawn in the top-left 12 x 12 of its 16 x 16 sprite. All ten games follow this.
38. **Last light has no lives.** Getting caught by the eyes drops your sticks and sends you back to the fire. The danger is the fire going out, and two ways to lose felt like too much for game 7.
39. **The manor's rooms are code, not maps.** Every room shares one map (walls and four doorways); `to room_1` ... `to room_9` spawn that room's furniture, keys and ghosts, and edge rooms block their outside doorways with wall blocks. Furniture stops you by stepping you back when you bump it, which the code shows in four lines. Changing the map from code would have needed new words.
40. **The manor's sparks aim themselves** at the oldest ghost (or the king). Aiming with a d-pad while dodging is hard for a first game, and `move it toward ghost 3` is one line to read.
41. **Game difficulty is set so the bot wins every seed tested**, then checked by hand for feel. The bots are decent, not perfect, so a game the bot wins comfortably is fair for a kid.

## Phase 5 - manual and cartridges

42. **Links use the browser's own deflate** (CompressionStream), so there's no compression code to ship. The cart goes after `#`, which never reaches a server. The biggest launch game makes a link about 3,900 letters long; that works in every current browser and chat app we know of, but some old ones cut long links. Picture carts are the fallback.
43. **After opening a link, the address is tidied** (the `#cart=` part removed), so refreshing the page keeps your edits instead of reloading the original.
44. **Picture carts hide data in the low 2 bits of red, green and blue.** The label still looks right (colors move by 3 at most out of 255) and there's room for about 40 KB of squashed cart. A cart too big for a picture says to share it as a link instead.
45. **GLOAM writes and reads its own PNGs** (about 100 lines), with no image library. The reader handles every PNG filter so a picture that went through another program still loads if its pixels weren't changed.
46. **The label shows the game 1.5 seconds in, with nobody pressing anything.** It's always the same picture for the same cart, and most games have something on screen by then.
47. **My carts is a shelf of up to 50 carts on the device**, saved by name: saving again with the same name replaces it. It lives on a new seventh tab, Carts, with save, link, picture and open picture.
48. **The manual is its own page**, `manual.html`, styled like an early-80s home computer magazine (the GLOAM Gazette). It's static HTML, so it prints. Its art is drawn from the launch games' own sprites.
49. **Every program in the manual is tested as printed.** The tests read `manual.html`, pull out every listing, and run it with nobody playing and with buttons mashed.
50. **Type-in listings use no art**, so they're short enough to type. Things with no sprite show as colored blobs with eyes, which is exactly what a kid typing in a listing will see.

## Phase 6 - polish

51. **A quick tap counts even if it starts and ends between two ticks.** The machine reads buttons 30 times a second, and a fast tap on a phone (or a quick key press) was being missed, so pressing A didn't start a game from attract mode.
52. **Phones held sideways get the d-pad on the left and A, B and START on the right**, with a shorter header, so the screen and buttons fit with no scrolling. Only on touch screens under 520 pixels tall.
53. **The screen only redraws when the game ticks**, not on every display refresh. On a 120 Hz phone that halves the drawing work.
54. **Every tap and key press tries to unlock sound**, and the first one plays a silent blip. Some phones ignore the very first touch.
55. **The report lives in `docs/report.md`**, with the ten one-sitting game ideas at the end.

## Open questions for later phases

- None right now.
