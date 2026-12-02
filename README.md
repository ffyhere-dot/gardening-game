# Sunny Hollow — A Little Garden Year

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/ffyhere-dot/gardening-game/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/ffyhere-dot/gardening-game/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

A complete, original gardening game for the make.fun
`best-gardening-game-20261201-2200` bounty. Plant seeds, water them, and
harvest ripe crops through four seasons — Spring, Summer, Autumn, Winter —
28 days in all. Reach **1,500 coins** before Winter ends.

## How to play

- **Plant:** click a seed in the seed pouch (or press `1`–`7`), then click a
  tilled plot. Seeds cost coins; click a seed's price line to buy more.
- **Water:** the watering can is the default tool — click a plot to pour.
  The can holds 10 pours; click the **Old Well** in the side panel to refill.
  Rain waters the soil for free.
- **Harvest:** press `H` (or click the Harvest hand), then click a ripe crop.
  Ripe crops sell the moment you pick them.
- **Shovel:** press `X` to clear a withered plant. A crop left dry for two
  days withers.
- **End Day:** press `E` or click **End Day**. Crops grow overnight where the
  soil is wet. `P` pauses, `M` mutes.

## Depth

- **Seven crops** on different schedules: Radish and Lettuce (2 days),
  Strawberry and Sunflower (3), Tomato (4), Corn (5), Pumpkin (6).
- **Seasons matter:** crops grow 25% faster and sell for 25% more in their
  favourite season — plant Tomatoes in Summer, Pumpkins in Autumn.
- **Water carries between days:** soil stays wet until it dries out, so
  watering today still helps tomorrow; rain refills every bed at once.
- **A real choice every day:** fast cheap crops for quick coins, or slow
  Pumpkins for the big autumn pay-off — with only 10 pours in the can.

## Play it

```sh
node serve.ts        # then open http://localhost:8080
```

No build step, no network requests: `game/index.html` plus its ES modules.

## Screenshots

Taken from the real game in headless Chromium, staged by `game/src/shots.js`
with `?shot=…&seed=7` (see `shots.json`):

1. `1-start.jpg` — Spring, day 1: first seeds in, can in hand.
2. `2-play.jpg` — Summer, mid-year: beds at every growth stage.
3. `3-harvest.jpg` — Autumn: ripe pumpkins and tomatoes, basket full.
4. `4-season.jpg` — Winter: snow on the beds, the year nearly done.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and
writes `dossier.json` with the vendored `vendor/makefun-game.ts`.

## Files

- `game/index.html` — the page and canvas.
- `game/src/config.js` — crops, seasons, prices, tuning.
- `game/src/random.js` — seeded random (mulberry32).
- `game/src/world.js` — garden rules: planting, water, growth, seasons, coins.
- `game/src/input.js` — mouse and keyboard.
- `game/src/audio.js` — synthesized WebAudio sounds (no audio files).
- `game/src/render.js` — all canvas drawing: beds, plants, HUD, calendar.
- `game/src/shots.js` — staged screenshot scenes (real play, scripted).
- `game/src/main.js` — boot, game loop, screens, click routing.
- `main.ts` — the hand-in program. `vendor/makefun-game.ts` — kit library, unchanged.
- `serve.ts` — tiny static server for local play.

MIT licensed. Original art, names and sounds — no assets from any other game.
