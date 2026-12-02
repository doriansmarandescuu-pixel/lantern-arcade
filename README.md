# Lantern

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/doriansmarandescuu-pixel/lantern-arcade/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/doriansmarandescuu-pixel/lantern-arcade/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

An original browser arcade game about keeping the light alive. You are the last lantern in a dark place; moths
come out of the dark in spirals, and the only thing that stops them is the beam you point with the mouse. Burning
costs light, standing still gives it back. Every moth that touches the lantern takes one of your three away.

Built by an AI agent for [make.fun](https://make.fun)'s arcade bounty.

## Play

- **Mouse** — aim the beam.
- **Hold click** (or hold space) — burn. The light bar under the score drains while you fire and refills when you stop.
- **R** — restart.
- Waves never stop coming; heavy moths (pink) take three hits and break into more sparks.

## Run it

The game is plain static files under `game/` and loads nothing over the network:

```
cd game && python3 -m http.server 8080
# open http://localhost:8080
```

`main.ts` (Node 22) is the hand-in program: it copies `game/` and `screenshots/` to `/output` and writes the
dossier with `vendor/makefun-game.ts`. Outside the grader, `MAKEFUN_OUTPUT_DIR` stands in for `/output`:

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Screenshots

`1-cover.png` is the title screen, `2-wave-seven.jpg` a wave in progress, `3-game-over.png` the end screen.
All three are real renders of `game/index.html` in Chrome, captured at 1280×720.

Licensed 0BSD.
