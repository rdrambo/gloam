# GLOAM - report

Where things stand after phases 1 to 6.

## What got built

- **A made-up console in a web page.** 192 x 128 screen, 24 colors, 16 x 16 sprites, a one-screen tile map, four sound voices, d-pad plus A, B and START from keyboard, gamepad or touch. No build step, no libraries, no server: it's a static site.
- **A language for 12-year-olds.** Events (`when start`, `every tick`, `when hero touches coin`), plain verbs (`spawn`, `move`, `say`), and errors written as sentences with a line number.
- **Six editors on one page.** Code (colors, live error check), Sprites (and map tiles), Map (with spawn points that write code), Sounds (tap notes on a keyboard), Show me (49 tiny programs to copy), and Carts.
- **Ten launch games**, easiest first: Firefly jar, Pumpkin breaker, Bat swarm, Crate logic, Lantern maze, Junk orbit, Last light, Scrap fort, Deep dive and The manor. Each one is commented in plain words and lists three numbers to try changing, with a "Show me where" button.
- **Attract mode.** An unchanged launch game plays itself behind its title and the top 5 scores until someone presses a button.
- **Sharing.** Link carts (the whole game in a web address) and picture carts (a PNG of a cartridge with the game hidden in its pixels). A My carts shelf on the device.
- **The manual**, `manual.html`: the GLOAM Gazette, an early-80s computer magazine with a welcome, five lessons, three type-in games and ideas for what to make next.
- **Tests: 315, all passing.** Every example, card, launch game, tweak and manual listing runs in Node. A bot plays each launch game and has to win. Links and pictures have to give back exactly the same cart.

## What to try first

1. Open the page. Firefly jar plays itself. Press any button to take over.
2. On the Play tab, under "Try changing", press **Show me where** next to "Walk faster". Change the 2 to a 4. Press **Run**. That's the whole idea in ten seconds.
3. Open **The manor** from the Open menu and press **Peek at the code**. It's one of the two biggest games, and it's still under 400 lines of plain words, with a comment above each part.
4. Open the manual (Play tab, **Read the manual**), pick a type-in, and type it into a **New blank cart** together. Then fiddle with it.
5. Press **Carts**, **Save as a picture**, and drop the PNG back onto the screen.

## Rough edges

- **Nobody under 30 has played it yet.** Each game's difficulty is set so a bot wins comfortably on every seed tested. That's a floor, not a feel. The first real session will find games that are too hard or too easy. Every game's key numbers sit at the top of its code for exactly this.
- **Tested in Chromium only**, including phone and tablet emulation. Not yet checked on real Safari, Firefox, or a real phone's speaker. Sound on iPhones unlocks on the first tap; that's the part most likely to need a fix.
- **Picture carts break if a chat app squashes them.** Many messaging apps turn PNGs into JPEGs, which wipes the hidden game. Sending the file as a file works; links are the safer default.
- **Links for big games are long** (The manor is about 3,900 letters). Fine in browsers and most apps, but some may cut it.
- **Typing code on a phone is slow.** Everything works there, but the phone is for playing and tweaking numbers; writing a game wants a keyboard.
- **High scores belong to a cart's name.** Renaming a game starts a fresh table, and two different games with the same name share one.
- **Attract mode only runs for games you haven't changed**, since the bots were written for the original code.
- **Crate logic's bot pauses for a moment** when it solves each new level in attract mode (under a 10th of a second). Not noticeable when a person plays.
- **No scrolling.** Every game is one screen. Deep dive fakes depth by drifting the world upward.

## Decision log summary

Every choice the plan didn't settle is in `docs/decisions.md` (55 entries). The ones that matter most:

- **Two spec changes, both logged:** things can `glow` (four of the ten games are about light), and each cart keeps a top 5 score table.
- **No camera.** Deep dive became one screen instead of adding words to the language for one game.
- **Spawn points are code** and **rooms are code**: the map editor writes `spawn` lines, and The manor builds each room in a `to room_N` block. The kid can always see what happened.
- **Games and bots are plain ES modules**, shared by the tests and the browser. The bots double as attract mode.
- **Tweaks are data**: line, number, what to try. The tests prove each one still finds its number and changes the game.
- **Links use the browser's own compression; pictures use GLOAM's own PNG code** and hide the cart in the low 2 bits of each color.
- **Every manual listing is tested as printed**, straight from `manual.html`.
- **Phone polish:** quick taps between two ticks still count, the d-pad and buttons move to the sides when a phone is held sideways, and the screen only redraws when the game ticks.

## Ten games to build together in one sitting

Each is sized for a kid and an adult in about an hour, starting from a **New blank cart** and the Show me cards.

1. **Snack attack.** A cat chases mice around the screen. Every mouse caught makes the cat faster. Cards: chase, score.
2. **Hot potato.** A potato bounces round the walls. Touch it and it's yours; hold it for 3 seconds and you lose a life. Cards: bounce, timer.
3. **Paint the floor.** Walk over tiles to color them in while a slime wanders around un-painting them. Win when the floor's done. Cards: walk, spawn, count.
4. **Night garden.** Plant seeds with A; each one grows into a glowing flower after 5 seconds. Moths eat flowers in the dark. Uses `glow`. Cards: spawn, wait.
5. **Rocket pong.** Two paddles, one keyboard: arrows for one player, A and B for the other. First to 5. Cards: bounce, score.
6. **Treasure dig.** Treasure is hidden under one of 20 rocks. Each rock you pick up says "warmer" or "colder". Cards: random, say.
7. **Sheep dog.** Steer five sheep into a pen by walking near them (they move away from you). Cards: move toward (with a minus), touches.
8. **Lava floor.** Tiles turn red one by one, then turn to lava. Keep hopping to safe ones. Cards: every, random, game over.
9. **Robot dance-off.** A robot shows a pattern of arrows; copy it. Each round adds one more. Cards: say, button, variables. Make up the sounds together.
10. **Family portrait chase.** Draw everyone in the family as sprites first. Then pick who's "it". Cards: chase, sprites. The drawing is the best part.
