# GLOAM build plan

The plan for an unattended Claude Code run. Phases 1 to 3 are done; start at phase 4.

## Decisions from the kickoff interview

- **Player:** Spencer, 12, sharp, interested, no coding yet beyond basic logic. The language is for a first-time coder.
- **Flavor:** arcade. Big readable sprites, attract mode, high score table, instant restart.
- **Devices:** phone and desktop, both first-class. On-screen buttons on touch; keyboard or gamepad on desktop.
- **Help:** offline, by example. No AI inside the app yet. He works the logic himself, with worked examples to copy and tweak.
- **Launch library mix:** spooky survival, collect-and-build survival, shooters, puzzles, and classic arcade.
- **Originality rule:** the machine, language, art and games are all original designs. No recreations of existing consoles or games, their names, characters or look.

## Rules for the run

- Vanilla JS and Canvas 2D, no framework, no build step, no dependencies. Node only for headless tests.
- Hosted as a static site on GitHub Pages.
- No outside services, accounts, analytics or API keys.
- The specs in `docs/` are frozen. Changes go in `docs/decisions.md` with a reason, never silently.
- When a choice comes up that the plan doesn't settle, pick the simpler option, log it, keep going.
- Commit at the end of every phase with a changelog entry.
- Every phase ends with its checks passing before the next one starts. `npm test` stays green.

## Help by example

- **Show me cards:** a library of about 40 tiny working snippets, grouped by verb. Make it chase. Make it jump. Shoot. Spawn waves. Keep score. Pick things up. Build something. Each card has a 10-second live preview, the code, and one "try changing this" number highlighted.
- **Peek mode:** every launch game opens its source with one tap. The code is commented in plain words.
- **Tweak first:** each launch game lists three safe changes to try ("make the ghosts slower", "start with 9 lives").
- **Later:** an AI "help me code" button, behind a small proxy. Not in this run.

## Editors (phase 3)

- **Player:** full-screen game view, touch controls on phones, keyboard and gamepad on desktop, high score table.
- **Code editor:** syntax colors, line numbers, error shown on its line, insert from a show me card.
- **Sprite editor:** 16 x 16 grid, the 24-color palette, flip and copy.
- **Map editor:** paint tiles, place spawn points.
- **Sound editor:** pick a voice, tap out notes, name the effect.
- Editors work on a phone but are tuned for desktop. Playing is tuned for both.

## Cartridges (phase 5)

- **Link carts:** a game packs into a URL that opens ready to play.
- **Picture carts:** a game saves as a small PNG with label art on the front and the game hidden in its pixels. Drop it on the console to load it.
- **My carts shelf:** carts made on the device are kept locally, with a share button.

## The launch ten (phase 4)

Easiest to hardest. Each teaches one or two new ideas and reuses earlier ones.

1. **Firefly jar** (classic): catch fireflies before dawn. Moving, touching, score.
2. **Pumpkin breaker** (classic): paddle, ball, rows of pumpkins. Bouncing and collisions.
3. **Bat swarm** (shooter): fixed shooter, bats dive in waves. Spawning, shooting, waves.
4. **Crate logic** (puzzle): push crates onto glowing tiles, 10 short levels. Grids and level data.
5. **Lantern maze** (spooky): only your lantern lights the maze, ghosts follow your light. Chasing and a light radius.
6. **Junk orbit** (shooter): spin and thrust a little ship through drifting space junk. Angles and momentum.
7. **Last light** (spooky survival): keep a campfire alive in dark woods, gather sticks, things creep closer as it dims. Timers and resources.
8. **Scrap fort** (collect and build): gather scrap by day, build walls and turrets, hold out each night. Inventories and placing things.
9. **Deep dive** (shooter and explorer): a submarine with an oxygen meter. Scrolling and a camera (see the open question in `docs/decisions.md`).
10. **The manor** (capstone): a top-down haunted house with rooms, keys and a final boss. Uses everything.

Each game gets: attract mode, a high score table, three "try changing" tweaks, and fully commented source.

## Phases

### Phase 1 - specs, frozen (done)
Machine spec, language spec, 20 example programs, decision log.

### Phase 2 - interpreter and emulator core (done)
Tokenizer, parser, interpreter, renderer, sound, input. Headless Node test suite. A basic player page.

### Phase 3 - editors (done)
Code, sprite, map and sound editors, plus the show me card library.
Check: each show me card runs on its own; a game can be built from a blank cart using only the editors.

### Phase 4 - the launch ten (done)
Build the games in order. For each, a scripted bot plays it headless: it must start, be winnable or survivable, never crash, and score within a sensible range.
Check: all ten pass their bot runs and their three tweaks each change the game as described.

### Phase 5 - manual and cartridges (done)
Link carts and picture carts. The manual as a web page styled like an early 1980s computer magazine (original masthead and art): a welcome, the language in five short lessons, type-in listings for three small games, and a "what will you make?" page.
Check: a cart saved as a link and as a picture reloads identically; every manual listing runs as typed.

### Phase 6 - polish and report (done)
Phone pass (touch controls, layout, sound unlock), desktop pass, performance pass. Then a report: what got built, what to try first, anything left rough, the decision log summary, and 10 game ideas sized for a kid and an adult to build together in one sitting.

## Done means

Spencer can open a link on a phone or a computer, play ten games, open any one, change a number, and see the game change.

## Later list

- AI "help me code" button behind a proxy
- Two-player games on one screen
- A shared cart gallery
- More voices or a bigger screen as an "expansion pack"
