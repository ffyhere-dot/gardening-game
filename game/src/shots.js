// The screenshot scenes behind ?shot=start|play|harvest|season. Each one plays
// the real rules forward from a fresh world — planting, watering, harvesting
// and ending days with a simple gardener autopilot — so the frame is what a
// real game looks like at that point, and the same seed always stages the
// same frame. The mouse is left hovering a bed with the watering can in
// hand, as a player mid-water would be.
import { CROP_BY_ID, CROPS, PLOT_COUNT } from './config.js';
import { SCREEN_PLAY, plotRect } from './render.js';

/** Crops the gardener prefers this season, best value first. */
function seasonalPicks(world) {
  return [...CROPS]
    .filter((crop) => world.inSeason(crop))
    .sort((a, b) => b.sell / b.growDays - a.sell / a.growDays);
}

/** One day of work: harvest what is ripe, plant in empty beds, water all. */
function workOneDay(world, holdHarvest) {
  const state = world.state;
  world.refillCan();
  if (!holdHarvest) {
    for (let index = 0; index < PLOT_COUNT; index += 1) {
      if (world.isRipe(state.plots[index])) world.harvest(index);
    }
  }
  const picks = seasonalPicks(world);
  for (let index = 0; index < PLOT_COUNT; index += 1) {
    const plot = state.plots[index];
    if (plot.crop !== null || plot.withered) continue;
    let planted = false;
    for (const crop of picks) {
      if ((state.seeds[crop.id] ?? 0) > 0) {
        state.selectedCrop = crop.id;
        planted = world.plant(index);
        break;
      }
    }
    if (!planted) {
      for (const crop of picks) {
        if (world.buySeed(crop.id)) {
          state.selectedCrop = crop.id;
          world.plant(index);
          break;
        }
      }
    }
  }
  for (let index = 0; index < PLOT_COUNT; index += 1) {
    const plot = state.plots[index];
    if (plot.crop === null || plot.withered) continue;
    while (plot.water < 2) {
      if (state.canWater <= 0) world.refillCan();
      if (!world.water(index)) break;
    }
  }
}

/** After a staged run, buy a small display stock of every seed with real
 *  coins, so the pouch reads as a stocked shop rather than an empty one. */
function stockPouch(world) {
  for (const crop of CROPS) {
    for (let i = 0; i < 2; i += 1) {
      if (world.state.coins < 40) return;
      world.buySeed(crop.id);
    }
  }
}

/** Play forward until the world reaches `targetDay`, then stop mid-day. */
function playUntil(world, targetDay, holdLastDays) {
  while (world.state.day < targetDay) {
    const hold = world.state.day >= targetDay - holdLastDays;
    workOneDay(world, hold);
    world.endDay();
  }
  // The morning of the target day: a last round of watering, no harvest, so
  // ripe crops stay on show beside fresh sprouts.
  workOneDay(world, true);
  stockPouch(world);
}

function hoverCan(world, plotIndex) {
  world.state.selectedTool = 'can';
  const rect = plotRect(Math.floor(plotIndex / 6), plotIndex % 6);
  return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2, down: true, clicked: false };
}

/**
 * Set `world` to the named scene and return the screen to draw and the
 * pointer to show. Names: start (Spring day 1), play (Summer, mid-year),
 * harvest (Autumn, baskets full), season (Winter, snow on the beds).
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'play') {
    playUntil(world, 12, 2);
    return { screen: SCREEN_PLAY, mouse: hoverCan(world, 8), best: 0 };
  }
  if (name === 'harvest') {
    playUntil(world, 21, 5);
    return { screen: SCREEN_PLAY, mouse: hoverCan(world, 15), best: 0 };
  }
  if (name === 'season') {
    playUntil(world, 23, 2);
    return { screen: SCREEN_PLAY, mouse: hoverCan(world, 3), best: 0 };
  }
  // start: the first morning — a few seeds in, can in hand, whole year ahead.
  const state = world.state;
  const firstBed = ['radish', 'radish', 'lettuce', 'lettuce', 'sunflower', 'radish'];
  firstBed.forEach((cropId, index) => {
    state.selectedCrop = cropId;
    world.plant(index);
  });
  state.selectedCrop = 'radish';
  for (let index = 0; index < 6; index += 1) world.water(index);
  state.selectedTool = 'can';
  return { screen: SCREEN_PLAY, mouse: hoverCan(world, 2), best: 0 };
}

/** The scenes shots.json asks for, in the order the screenshots are taken. */
export const SHOT_NAMES = ['start', 'play', 'harvest', 'season'];

export function cropName(cropId) {
  return CROP_BY_ID[cropId]?.name ?? cropId;
}
