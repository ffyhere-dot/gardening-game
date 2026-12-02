// The garden itself: plots, crops, water, seasons, days, coins and inventory.
// No drawing here — only rules, so the same world can be played by a person,
// staged for a screenshot, or stepped by the tests in shots.js.
import {
  CAN_MAX, CROP_BY_ID, CROPS, DAYS_PER_SEASON, GOAL_COINS, PLOT_COUNT,
  SEASONS, START_COINS, START_SEEDS, TOTAL_DAYS, WEATHER, WITHER_DRY_DAYS,
} from './config.js';

export const EVENT_NONE = 0;
export const EVENT_HARVEST = 1;
export const EVENT_WILT = 2;
export const EVENT_SEASON = 4;
export const EVENT_YEAR_END = 8;

/** A fresh, empty plot of tilled soil. */
function emptyPlot() {
  return { crop: null, progress: 0, water: 0, dryDays: 0, withered: false };
}

export function createWorld(random) {
  const state = {
    day: 1,
    coins: START_COINS,
    canWater: CAN_MAX,
    weather: 'sunny',
    seeds: { ...START_SEEDS },
    harvest: Object.fromEntries(CROPS.map((crop) => [crop.id, 0])),
    harvestedTotal: 0,
    earnedTotal: 0,
    plots: Array.from({ length: PLOT_COUNT }, emptyPlot),
    messages: [],
    daySummary: '',
    selectedCrop: 'radish',
    selectedTool: 'can',
    over: false,
  };

  function seasonIndex() {
    return Math.min(SEASONS.length - 1, Math.floor((state.day - 1) / DAYS_PER_SEASON));
  }

  function season() {
    return SEASONS[seasonIndex()];
  }

  function dayInSeason() {
    return ((state.day - 1) % DAYS_PER_SEASON) + 1;
  }

  function inSeason(crop) {
    return crop.seasons.includes(season().id);
  }

  /** Coins a ripe crop sells for today (in-season crops pay a quarter more). */
  function sellPrice(crop) {
    return inSeason(crop) ? Math.round(crop.sell * 1.25) : crop.sell;
  }

  /** Growth stage 0..3 of a planted plot, from its progress. */
  function stageOf(plot) {
    if (!plot.crop) return -1;
    if (plot.progress >= 1) return 3;
    return Math.min(2, Math.floor(plot.progress * 3));
  }

  function isRipe(plot) {
    return plot.crop !== null && plot.progress >= 1 && !plot.withered;
  }

  function say(text) {
    state.messages.unshift(text);
    if (state.messages.length > 4) state.messages.length = 4;
  }

  function rollWeather() {
    const roll = random.next();
    if (roll < WEATHER.sunny.chance) return 'sunny';
    if (roll < WEATHER.sunny.chance + WEATHER.cloudy.chance) return 'cloudy';
    return 'rainy';
  }

  /** Plant the selected seed in a plot. Returns true when a seed went in. */
  function plant(index) {
    const plot = state.plots[index];
    if (!plot || plot.crop !== null || plot.withered) return false;
    const crop = CROP_BY_ID[state.selectedCrop];
    if (!crop || (state.seeds[crop.id] ?? 0) <= 0) {
      say(`No ${crop ? crop.name : 'seed'} seeds left — buy more below!`);
      return false;
    }
    state.seeds[crop.id] -= 1;
    state.plots[index] = { crop: crop.id, progress: 0, water: plot.water, dryDays: 0, withered: false };
    return true;
  }

  /** Pour one unit of can water on a plot. Returns true when water landed. */
  function water(index) {
    const plot = state.plots[index];
    if (!plot || state.canWater <= 0) return false;
    if (plot.water >= 2) return false;
    plot.water += 1;
    plot.dryDays = 0;
    state.canWater -= 1;
    return true;
  }

  /** Refill the watering can at the well. */
  function refillCan() {
    if (state.canWater >= CAN_MAX) return false;
    state.canWater = CAN_MAX;
    say('Watering can refilled at the well.');
    return true;
  }

  /** Harvest a ripe crop (or clear a withered one with the shovel). Returns coins earned. */
  function harvest(index) {
    const plot = state.plots[index];
    if (!plot) return 0;
    if (plot.withered) {
      state.plots[index] = emptyPlot();
      say('Cleared a withered plant.');
      return 0;
    }
    if (!isRipe(plot)) return 0;
    const crop = CROP_BY_ID[plot.crop];
    const price = sellPrice(crop);
    state.harvest[crop.id] += 1;
    state.harvestedTotal += 1;
    state.coins += price;
    state.earnedTotal += price;
    state.plots[index] = emptyPlot();
    return price;
  }

  /** Buy one seed of a crop. Returns true when the coins covered it. */
  function buySeed(cropId) {
    const crop = CROP_BY_ID[cropId];
    if (!crop || state.coins < crop.seedCost) return false;
    state.coins -= crop.seedCost;
    state.seeds[cropId] = (state.seeds[cropId] ?? 0) + 1;
    return true;
  }

  /** How many plots hold a ripe crop right now. */
  function ripeCount() {
    return state.plots.filter(isRipe).length;
  }

  /** End the day: crops grow where the soil is wet, dry soil counts toward
   *  withering, rain waters everything, and a new morning rolls its weather. */
  function endDay() {
    if (state.over) return EVENT_NONE;
    let grew = 0;
    let wilted = 0;
    let events = EVENT_NONE;
    // Rain falls during the day that is ending, so it waters before growth.
    const rainyToday = state.weather === 'rainy';
    for (const plot of state.plots) {
      if (!plot.crop) continue;
      if (rainyToday) plot.water = 2;
      if (plot.withered) continue;
      if (plot.water > 0) {
        const crop = CROP_BY_ID[plot.crop];
        const speed = inSeason(crop) ? 1.25 : 1;
        plot.progress = Math.min(1, plot.progress + (speed / crop.growDays));
        plot.water = Math.max(0, plot.water - 1);
        plot.dryDays = 0;
        grew += 1;
      } else {
        plot.dryDays += 1;
        if (plot.dryDays >= WITHER_DRY_DAYS) {
          plot.withered = true;
          wilted += 1;
          events |= EVENT_WILT;
        }
      }
    }
    const seasonBefore = season().id;
    state.day += 1;
    if (state.day > TOTAL_DAYS) {
      state.over = true;
      state.daySummary = `Year complete! ${state.harvestedTotal} crops harvested, ${state.earnedTotal} coins earned.`;
      return events | EVENT_YEAR_END;
    }
    state.weather = rollWeather();
    if (state.weather === 'rainy') {
      for (const plot of state.plots) plot.water = 2;
      state.daySummary = `Rain today waters every bed. ${grew} crops grew overnight${wilted > 0 ? `, ${wilted} withered from thirst` : ''}.`;
    } else {
      state.daySummary = `${grew} crops grew overnight${wilted > 0 ? `, ${wilted} withered from thirst` : ''}.`;
    }
    if (season().id !== seasonBefore) events |= EVENT_SEASON;
    return events;
  }

  function reset() {
    state.day = 1;
    state.coins = START_COINS;
    state.canWater = CAN_MAX;
    state.weather = 'sunny';
    state.seeds = { ...START_SEEDS };
    state.harvest = Object.fromEntries(CROPS.map((crop) => [crop.id, 0]));
    state.harvestedTotal = 0;
    state.earnedTotal = 0;
    state.plots = Array.from({ length: PLOT_COUNT }, emptyPlot);
    state.messages = [];
    state.daySummary = '';
    state.selectedCrop = 'radish';
    state.selectedTool = 'can';
    state.over = false;
  }

  /** A grade for the year, from coins earned against the goal. */
  function grade() {
    const ratio = state.earnedTotal / GOAL_COINS;
    if (ratio >= 1) return 'S — Master Gardener!';
    if (ratio >= 0.75) return 'A — Fine Harvest!';
    if (ratio >= 0.5) return 'B — Growing Strong';
    if (ratio >= 0.25) return 'C — Green Shoots';
    return 'D — Keep Digging';
  }

  return {
    state,
    season,
    seasonIndex,
    dayInSeason,
    inSeason,
    sellPrice,
    stageOf,
    isRipe,
    ripeCount,
    plant,
    water,
    refillCan,
    harvest,
    buySeed,
    endDay,
    reset,
    grade,
    say,
  };
}
