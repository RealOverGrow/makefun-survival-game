# makefun-survival-game

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/RealOverGrow/makefun-survival-game/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/RealOverGrow/makefun-survival-game/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

Wildwood Survival is a top-down browser survival game. You are a lone
forager in a forest clearing at dusk: chop trees for wood, gather stone,
pick berries to stay fed, and hold off the wolves that come in waves as
night falls. Hunger drains as you play — eat berries (E) before it hits
zero, or your health starts to slip. Survive as many days as you can;
every kill, every resource, and every dawn adds to your score.

## How to open it

Serve `game/` with any static HTTP server and open `index.html` in
desktop Chrome. No install, no network, no build step:

```sh
node serve.ts
# open http://localhost:8080
```

Move with WASD or the arrow keys. Aim with the mouse and click (or
press Space) to swing your axe — it chops trees and stone and fends off
wolves. Walk over berry bushes to pick them, then press E to eat one.

Wolves arrive in waves and grow bolder after dark; clearing a wave
brings the dawn and the next day. If your hunger reaches zero your
health starts draining, and a full belly slowly mends you. When your
health runs out the run ends — press R to try again.

## What is inside

- `game/index.html` — the page: a canvas, a status line for screen
  readers, and a one-line hint. No images, no network.
- `game/src/main.js` — the session: the loop, input, waves, hunger and
  health, scoring, and the staged states screenshots use.
- `game/src/world.js` — the clearing: the seeded random scatter of
  trees, bushes and stones, and the wolves that hunt the player.
- `game/src/render.js` — the look: dusk forest, day/night light, the
  player and wolves, bars, and the title and game-over screens.
- `game/src/audio.js` — the sound: small WebAudio blips for chops,
  pickups, hits and the dawn, made with oscillators, no files.
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to
  `/output` and writes `/output/dossier.json`.

Screenshots are real renders of the game in a browser: the title
screen, a mid-game fight on day 2, and the game-over screen.
