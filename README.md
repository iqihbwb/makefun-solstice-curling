# makefun-solstice-curling — Solstice Rink

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/iqihbwb/makefun-solstice-curling/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/iqihbwb/makefun-solstice-curling/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

Original HTML5 Canvas curling game built for the [Make the best curling game](https://make.fun/bounty/best-curling-game-20261228-2125) competition on make.fun.

## Features

- **Wide Landscape 16:9 Sheet**: Full curling sheet rotated left-to-right (Hack left, large House right) with Hog Line, Tee Line, Back Line, pebbled ice, and granite stones.
- **Expressive Athletes & Crowd**: On-ice thrower delivery slide, synchronized flank sweepers, animated skip with comic speech bubbles (`HARD! HARD!`, `NICE HIT!!`, `YES! +1`), sideline Captain portrait cards (`MAYA` & `TOREN`), two-tier cheering spectators, festoon lights, dasher-board banners, and live Crowd Energy meter.
- **Sweep-Ghost Counterfactual & Curl Physics**: Dual-track aim preview compares natural curl (red dashed) against full-sweep trajectory (cyan dashed with live `+X.Xm` distance gain), alongside elastic collisions and persistent brushed glaze tracks.
- **House-Cam Precision Caliper & Shot Calls**: Live distance-to-button caliper overlay in the zoomed House Cam (`CAL 0.21m · 0.48m` / `MEASURE`), plus 4 clickable/hotkey tactical Shot Calls (`[1] DRAW`, `[2] GUARD`, `[3] FREEZE`, `[4] TAKEOUT`).
- **FGZ Rules, 3 AI Skips & Extra End**: Free Guard Zone enforcement on early stones (`FGZ ON`), selectable AI Skip tiers (`CLUB` / `PRO` / `CHAMP`), alternating Hammer advantage, and automatic Extra End tie-breaker.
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
