# Spot-Kick Duel — Garuda FC vs Komodo United

[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/Nghyuu/best-soccer-game-20261207-1600-entry/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/Nghyuu/best-soccer-game-20261207-1600-entry/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

A 1v1 penalty-shootout duel for the browser. You alternate as shooter and
goalkeeper across five rounds, then sudden death if the scores are level.

## How it plays

- **Shoot:** move the mouse to aim at a corner of the goal, click (or press
  Space) to strike, then lock the power meter — the green band is the sweet
  spot. Too soft and the keeper swallows it; too hot and your aim wobbles.
- **Keep:** guard the line with the mouse (or arrow keys). When Komodo
  strikes, your dive goes exactly where your pointer is — read the shooter,
  pick a corner, and get a strong hand to it.
- **Beat the clock:** every kick has a 10-second shot clock. Let it run out
  and the kick is scuffed wide, or your keeper freezes on his line.

The crowd jumps and cheers when a goal goes in, the scoreboard tracks every
kick with green and red dots, and the match ends with a winner's screen
after five rounds — or sudden death, where the next goal wins the duel.

## Controls

- Mouse: aim / move the keeper, click to shoot or lock power
- Arrow keys: aim / move the keeper
- Space: shoot / lock power
- Enter: kick off
- R: restart the match

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no libraries, no network requests — every asset is a file
under `game/`. The entry point is `game/index.html`.

## Layout

- `main.ts` — copies `game/` and `screenshots/` to the output directory and
  writes `dossier.json` with the kit's `buildDossier`
- `game/index.html` — the page, canvas 1280×720
- `game/src/config.js` — tuning constants, geometry, team kits
- `game/src/rng.js` — seeded randomness
- `game/src/sound.js` — synthesized kick, cheer and whistle sounds
- `game/src/input.js` — mouse and keyboard
- `game/src/state.js` — the match state machine (rounds, sudden death)
- `game/src/physics.js` — ball flight, keeper dives, goal/save/miss
- `game/src/render.js` — pitch, goal, players, ball, scoreboard, clock, crowd
- `game/src/shots.js` — deterministic `?shot=` scenes for screenshots
- `game/src/main.js` — the game loop and wiring
- `screenshots/` — four real renders of the game in a browser
- `shots.json` — the staged screenshot scenes and their URLs

## Screenshots

`?shot=aim`, `?shot=flight`, `?shot=save`, `?shot=goal` (with `&seed=1`)
jump straight to a frozen frame of the game — the same scenes captured in
`screenshots/`.
