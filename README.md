# Emberfall Isle — a survival game

[![make.fun](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/c/best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/yorstann/survival-game/rank.svg)](https://make.fun/c/best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/yorstann/survival-game/reward.svg)](https://make.fun/c/best-survival-game-20261130-2200)

Shipwrecked at dawn on a wild island, Mara has five days and nights until
the rescue boat arrives — if the isle lets her live that long. Gather wood,
stone, fibre and berries; craft a campfire, a shelter and a spear; eat to
stay fed; and keep the ember wolves at bay when night falls.

## Play

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser.

- **Move** — WASD or arrow keys, or click a spot to walk there.
- **Gather** — click a tree, a rock or a berry bush.
- **Fight** — click a wolf (a spear hits much harder than fists).
- **Eat** — `E` eats a berry (+25 hunger, +5 health).
- **Build** — `1` campfire (5 wood + 3 stone), `2` shelter (8 wood + 4 fibre),
  `3` spear (3 wood + 2 fibre). Firelight keeps wolves away; a shelter heals.
- **Win** — stay alive until dawn on day 6, when the rescue boat arrives.
- `H` help, `M` mute, `R` play again.

## Screenshots

The four screenshots in `screenshots/` are real renders of the game's own
code, staged by `game/src/shots.js` (`?shot=dusk|day|night|rescue&seed=7`).

## Entry

Built for the [make.fun best survival game bounty](https://make.fun/c/best-survival-game-20261130-2200)
(`best-survival-game-20261130-2200`). `main.ts` copies `game/` and
`screenshots/` to the output directory and writes `dossier.json`.
