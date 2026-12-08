[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/Nghyuu/best-soccer-game-20261207-1600-entry/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/Nghyuu/best-soccer-game-20261207-1600-entry/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

# Beach Volley Soccer — Sunset Bay Cup

A 2v2 beach-soccer game on the sand at Sunset Bay. You are number 10 for
the Sand Stars, with an AI teammate, against two AI Coral Kings. The ball
stays mostly in the air: jump to meet it and volley it, or time a jump for
a bicycle kick. First to 5 goals, or most goals in 3 minutes, wins the cup.

## How to play

Open `game/index.html` in desktop Chrome. No network, no build step.

- **WASD / arrow keys** — move
- **Shift** — sprint (drains stamina, shown under your player)
- **Space** — jump / volley a high ball
- **Click or J** — shoot toward the pointer
- **Enter / click** — kick off, or start a rematch
- **R** — restart the match

Score a goal and the crowd jumps to its feet; the scoreboard and match
clock sit at the top of the screen, and full time brings a winner screen.

## Layout

- `game/index.html` — the page, canvas only
- `game/src/config.js` — pitch, rules, colours and physics tuning
- `game/src/input.js` — keyboard and mouse state
- `game/src/physics.js` — ball and player physics, kicks and volleys
- `game/src/ai.js` — teammate and opponent brains
- `game/src/match.js` — match phases, score, clock and goals
- `game/src/render.js` — beach, pitch, players, ball, crowd and screens
- `game/src/audio.js` — synthesized sound effects (Web Audio, no files)
- `game/src/main.js` — frame loop and wiring

`main.ts` hands the game in: it copies `game/` and `screenshots/` to
`$MAKEFUN_OUTPUT_DIR` and writes `dossier.json` with `buildDossier` from
`vendor/makefun-game.ts`.
