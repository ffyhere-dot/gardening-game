// Sunny Hollow: every number that tunes the garden. One place, so the balance
// (costs, grow times, sell prices, season bonuses) can be read at a glance.
export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;

export const PLOT_COLS = 6;
export const PLOT_ROWS = 4;
export const PLOT_COUNT = PLOT_COLS * PLOT_ROWS;

export const DAYS_PER_SEASON = 7;
export const SEASONS = [
  { id: 'spring', name: 'Spring', color: '#7ec850', light: '#bfe8a0', sky: '#aee3f5' },
  { id: 'summer', name: 'Summer', color: '#f2b705', light: '#ffe08a', sky: '#8fd4ff' },
  { id: 'autumn', name: 'Autumn', color: '#e07b39', light: '#f7b267', sky: '#f2c98a' },
  { id: 'winter', name: 'Winter', color: '#7fb3d5', light: '#cfe8f7', sky: '#c8d8e8' },
];
export const TOTAL_DAYS = DAYS_PER_SEASON * SEASONS.length;

export const START_COINS = 60;
export const GOAL_COINS = 1500;
export const CAN_MAX = 10;
export const WITHER_DRY_DAYS = 2;

// A crop: what it costs, how long it takes (watered days), what it sells for,
// which seasons love it (in-season crops grow faster and sell for more),
// and the palette its drawing uses at each stage.
export const CROPS = [
  {
    id: 'radish', name: 'Radish', key: '1', seedCost: 4, growDays: 2, sell: 7,
    seasons: ['spring', 'autumn'], sprout: '#8fce62', leaf: '#4d9b3a', fruit: '#e14b5a',
    blurb: 'Quick and cheerful. Ready in 2 watered days.',
  },
  {
    id: 'lettuce', name: 'Lettuce', key: '2', seedCost: 5, growDays: 2, sell: 9,
    seasons: ['spring'], sprout: '#a5dd7a', leaf: '#5fae4e', fruit: '#7cc24f',
    blurb: 'Crisp spring leaves. Ready in 2 watered days.',
  },
  {
    id: 'strawberry', name: 'Strawberry', key: '3', seedCost: 8, growDays: 3, sell: 14,
    seasons: ['spring', 'summer'], sprout: '#8fce62', leaf: '#3f8f3a', fruit: '#e8354f',
    blurb: 'Sweet red berries. Ready in 3 watered days.',
  },
  {
    id: 'tomato', name: 'Tomato', key: '4', seedCost: 10, growDays: 4, sell: 20,
    seasons: ['summer'], sprout: '#8fce62', leaf: '#3e7d32', fruit: '#e23b2e',
    blurb: 'Summer gold on the vine. Ready in 4 watered days.',
  },
  {
    id: 'corn', name: 'Corn', key: '5', seedCost: 12, growDays: 5, sell: 25,
    seasons: ['summer'], sprout: '#9ed06a', leaf: '#4d8f3a', fruit: '#f6c945',
    blurb: 'Tall and sunny. Ready in 5 watered days.',
  },
  {
    id: 'sunflower', name: 'Sunflower', key: '6', seedCost: 9, growDays: 3, sell: 15,
    seasons: ['summer', 'autumn'], sprout: '#8fce62', leaf: '#4d9b3a', fruit: '#f2b705',
    blurb: 'Turns to face the sun. Ready in 3 watered days.',
  },
  {
    id: 'pumpkin', name: 'Pumpkin', key: '7', seedCost: 15, growDays: 6, sell: 38,
    seasons: ['autumn'], sprout: '#8fce62', leaf: '#2f7d32', fruit: '#ef7d1a',
    blurb: 'The autumn showpiece. Slow, but worth a fortune.',
  },
];

export const CROP_BY_ID = Object.fromEntries(CROPS.map((crop) => [crop.id, crop]));

// Starting seed pouch: enough to fill the first bed and learn the loop.
export const START_SEEDS = { radish: 5, lettuce: 4, strawberry: 3, tomato: 2, corn: 0, sunflower: 3, pumpkin: 0 };

export const WEATHER = {
  sunny: { name: 'Sunny', rain: false, chance: 0.55 },
  cloudy: { name: 'Cloudy', rain: false, chance: 0.25 },
  rainy: { name: 'Rainy', rain: true, chance: 0.20 },
};

export const BEST_KEY = 'sunny-hollow-best';
