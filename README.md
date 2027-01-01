# makefun-solstice-curling — Solstice Rink

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/iqihbwb/makefun-solstice-curling/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/iqihbwb/makefun-solstice-curling/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

Original HTML5 Canvas curling game built for the [Make the best curling game](https://make.fun/bounty/best-curling-game-20261228-2125) competition on make.fun.

## Features

- **Wide Landscape 16:9 Sheet**: Full curling sheet rotated left-to-right (Hack left, large House right) with Hog Line, Tee Line, Back Line, pebbled ice, and granite stones.
- **Expressive Athletes & Crowd**: On-ice thrower delivery slide, synchronized flank sweepers, animated skip with comic speech bubbles (`HARD! HARD!`, `NICE HIT!!`, `YES! +1`), sideline Captain portrait cards (`MAYA` & `TOREN`), two-tier cheering spectators, festoon lights, dasher-board banners, and live Crowd Energy meter.
- **Curl Physics & Persistent Glaze Trail**: Longitudinal ice friction, angular-velocity-driven curl, 2D elastic collisions, and luminous brushed glaze tracks that lower friction for trailing stones.
- **Tactical AI Skip & Hammer**: 4-end match, 4 stones per team per end, alternating Hammer advantage, and rollout-guided AI Skip choosing Draws, Guards, and Takeouts.
- **Zero-Dependency Static Bundle**: Runs completely offline in desktop Chrome from `game/index.html` with procedural Web Audio sound effects.

## Local Run

```bash
node serve.ts
```

Or build the submission dossier locally:

```bash
mkdir out
$env:MAKEFUN_OUTPUT_DIR="out"; node main.ts
```
