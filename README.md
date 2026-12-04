# ASTRA DRIFT — Starlight Survey

[![Best Space Exploration Game](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![Rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/Indrawan89/makefun_space_game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![Reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/Indrawan89/makefun_space_game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

A 2D space exploration game for the make.fun bounty
`best-space-exploration-game-20261204-1200`. You fly a survey ship out of
Port Meridian station and chart all 7 planets before the 3-minute clock
runs out. Fuel and time make the route a decision: thrust drinks fuel,
the station and the gas giant Zephra refill it, and every find — mineral,
anomaly, relic — changes the next leg. A relic tops the tanks up; an
anomaly lights a beacon on the farthest uncharted planet.

## How to play

- **WASD / arrow keys** — thrust (the ship drifts with inertia)
- **Space / click** — scan pulse, reveals hidden finds on nearby planets
- **E** — collect a revealed find when close to its planet
- **R** — fly again after the run ends

Open `game/index.html` in a desktop browser — no build step, no network,
no files outside `game/`. Sound is synthesized WebAudio (scan blips,
discovery chimes, low-fuel alarm).

## Structure

- `main.ts` — the hand-in program (Node 22 stdlib): copies `game/` and
  `screenshots/` to the output directory and writes `dossier.json`.
- `game/index.html` + `game/src/*.js` — the game, one file per job:
  `config` (tuning + planets), `random` (seeded PRNG), `world`
  (simulation), `input` (keyboard + mouse), `render` (canvas + HUD +
  log), `audio` (synth), `main` (loop + screens), `shots` (screenshot
  autopilot).
- `screenshots/` — 4 real renders of this game's own code.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.

## Hand in locally

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

Run it twice: both runs write the same bytes.
