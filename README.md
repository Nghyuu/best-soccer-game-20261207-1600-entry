# Kampung Cup Final

[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/Nghyuu/best-soccer-game-20261207-1600-entry/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/Nghyuu/best-soccer-game-20261207-1600-entry/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

A 5-a-side top-down soccer game, built for the make.fun "Make the best soccer game" bounty. Garuda (red) take on Komodo (blue) in a 3-minute village cup final on a striped pitch, in front of a bouncing crowd.

## How it plays

- **Move:** WASD or arrow keys. **Sprint:** hold Shift — it drains stamina, which recovers when you ease off.
- **Shoot:** hold Space to charge the shot, release to strike. A full-power shot rises off the ground.
- **Pass:** X passes to the best team-mate in your facing direction; clicking the pitch passes toward the click.
- **Pause:** P. **Restart:** R. **Kick off:** Enter.

The match has a real clock and a scoreboard. Team-mates make support runs, opponents press the ball carrier, keepers track the ball and dive at close shots, and the crowd roars when the ball crosses the line. After every goal there is a celebration and a kickoff; at full time the result screen shows the final score and the goal log.

## How to run it

Open `game/index.html` in desktop Chrome. No build step, no network — all art is drawn in code and all sounds are synthesized with WebAudio.

## Hand-in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` into `$MAKEFUN_OUTPUT_DIR` and writes `/output/dossier.json` with `buildDossier` from `vendor/makefun-game.ts`.

## Layout

- `game/src/config.js` — constants (pitch, teams, speeds, stamina)
- `game/src/input.js` — keyboard and mouse state
- `game/src/physics.js` — ball movement, friction, bounces, goals
- `game/src/world.js` — teams, players and AI (support runs, pressing, keepers)
- `game/src/audio.js` — WebAudio crowd, whistles, kicks, goal cheer
- `game/src/render.js` — pitch, crowd, players, ball, scoreboard, screens
- `game/src/main.js` — the game loop, states, scoring and the clock
