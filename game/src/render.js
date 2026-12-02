// Everything the eye sees, drawn on one canvas in the 1280x720 view:
// sky and season light, four wooden beds with tilled plots, each crop drawn
// by hand at its growth stage, the watering can that follows the pointer,
// and the tidy interface around the beds — calendar, coins, seed pouch,
// harvest basket, well and goal. No images: every pixel is canvas code.
import {
  CROP_BY_ID, CROPS, DAYS_PER_SEASON, GOAL_COINS, PLOT_COLS, PLOT_ROWS,
  SEASONS, TOTAL_DAYS, VIEW_HEIGHT, VIEW_WIDTH,
} from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

// Geometry of the garden and the panels around it.
const TOP_BAR_H = 56;
const CALENDAR_H = 36;
const GARDEN = { x: 24, y: 104, width: 968, height: 412 };
const PLOT_GAP_X = 10;
const PLOT_GAP_Y = 12;
const PLOT_W = (GARDEN.width - PLOT_GAP_X * (PLOT_COLS - 1)) / PLOT_COLS;
const PLOT_H = (GARDEN.height - PLOT_GAP_Y * (PLOT_ROWS - 1)) / PLOT_ROWS;
const SIDE = { x: 1008, y: 104, width: 248, height: 412 };
const BOTTOM = { x: 24, y: 528, width: 1232, height: 168 };

/** Plot rectangle (row, col) in view coordinates. */
export function plotRect(row, col) {
  return {
    x: GARDEN.x + col * (PLOT_W + PLOT_GAP_X),
    y: GARDEN.y + row * (PLOT_H + PLOT_GAP_Y),
    width: PLOT_W,
    height: PLOT_H,
  };
}

/** Which plot a view point falls on, or -1. */
export function plotAtPoint(x, y) {
  for (let row = 0; row < PLOT_ROWS; row += 1) {
    for (let col = 0; col < PLOT_COLS; col += 1) {
      const rect = plotRect(row, col);
      if (x >= rect.x && x <= rect.x + rect.width && y >= rect.y && y <= rect.y + rect.height) {
        return row * PLOT_COLS + col;
      }
    }
  }
  return -1;
}

/** Well rectangle (click to refill the can). */
export function wellRect() {
  return { x: SIDE.x + 14, y: SIDE.y + 186, width: SIDE.width - 28, height: 74 };
}

/** End Day button rectangle. */
export function endDayRect() {
  return { x: VIEW_WIDTH - 236, y: 8, width: 132, height: 40 };
}

/** Seed slot rectangle in the bottom bar, by crop index. */
export function seedSlotRect(index) {
  return { x: BOTTOM.x + 14 + index * (96 + 8), y: BOTTOM.y + 32, width: 96, height: 96 };
}

/** Tool row rectangle in the side panel, by tool order (can, seed, hand, shovel). */
export function toolRowRect(index) {
  return { x: SIDE.x + 10, y: SIDE.y + 44 + index * 34, width: SIDE.width - 20, height: 30 };
}

/** True when a point falls inside a rectangle. */
export function inside(point, rect) {
  return point.x >= rect.x && point.x <= rect.x + rect.width && point.y >= rect.y && point.y <= rect.y + rect.height;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function leaf(ctx, x, y, size, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -size / 2, size * 0.32, size / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** One crop plant at a growth stage, drawn around (x, y) at the given size. */
export function drawPlant(ctx, crop, stage, x, y, size, time, withered) {
  const sway = Math.sin(time * 1.6 + x * 0.05) * (stage >= 2 ? 2.5 : 1);
  ctx.save();
  ctx.translate(x + sway, y);
  if (withered) {
    ctx.strokeStyle = '#8a6b3a';
    ctx.lineWidth = 2;
    for (const offset of [-8, 0, 8]) {
      ctx.beginPath();
      ctx.moveTo(offset, 0);
      ctx.quadraticCurveTo(offset + 3, -size * 0.25, offset + 8, -size * 0.12);
      ctx.stroke();
    }
    ctx.fillStyle = '#a0824a';
    ellipse(ctx, 0, -size * 0.1, size * 0.16, size * 0.08);
    ctx.restore();
    return;
  }
  if (stage === 0) {
    ctx.fillStyle = '#6b4a2f';
    ellipse(ctx, 0, 0, size * 0.22, size * 0.07);
    leaf(ctx, -3, -2, size * 0.22, -0.7, crop.sprout);
    leaf(ctx, 3, -2, size * 0.22, 0.7, crop.sprout);
  } else if (stage === 1) {
    leaf(ctx, -5, -4, size * 0.3, -0.9, crop.leaf);
    leaf(ctx, 5, -4, size * 0.3, 0.9, crop.leaf);
    leaf(ctx, 0, -8, size * 0.32, 0, crop.leaf);
  } else if (stage === 2) {
    leaf(ctx, -9, -4, size * 0.36, -1.0, crop.leaf);
    leaf(ctx, 9, -4, size * 0.36, 1.0, crop.leaf);
    leaf(ctx, -4, -12, size * 0.38, -0.4, crop.leaf);
    leaf(ctx, 4, -12, size * 0.38, 0.4, crop.leaf);
    leaf(ctx, 0, -16, size * 0.4, 0, crop.leaf);
    if (crop.id === 'corn' || crop.id === 'sunflower') {
      ctx.strokeStyle = crop.leaf;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -size * 0.42);
      ctx.stroke();
    }
  } else {
    drawRipePlant(ctx, crop, size);
  }
  ctx.restore();
}

/** A mature, harvest-ready plant: each crop recognisable at a glance. */
function drawRipePlant(ctx, crop, size) {
  const s = size;
  if (crop.id === 'radish') {
    leaf(ctx, -6, -14, s * 0.34, -0.8, crop.leaf);
    leaf(ctx, 6, -14, s * 0.34, 0.8, crop.leaf);
    leaf(ctx, 0, -18, s * 0.36, 0, crop.leaf);
    ctx.fillStyle = crop.fruit;
    ellipse(ctx, 0, -2, s * 0.2, s * 0.17);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-s * 0.16, -s * 0.08, s * 0.05, s * 0.03);
  } else if (crop.id === 'lettuce') {
    ctx.fillStyle = crop.leaf;
    ellipse(ctx, -7, -4, s * 0.22, s * 0.16);
    ellipse(ctx, 7, -4, s * 0.22, s * 0.16);
    ctx.fillStyle = crop.fruit;
    ellipse(ctx, 0, -8, s * 0.26, s * 0.2);
    ctx.fillStyle = '#a5dd7a';
    ellipse(ctx, 0, -12, s * 0.16, s * 0.1);
  } else if (crop.id === 'strawberry') {
    leaf(ctx, -10, -4, s * 0.34, -1.0, crop.leaf);
    leaf(ctx, 10, -4, s * 0.34, 1.0, crop.leaf);
    leaf(ctx, 0, -14, s * 0.36, 0, crop.leaf);
    for (const [dx, dy] of [[-8, -2], [6, -6], [0, 2]]) {
      ctx.fillStyle = crop.fruit;
      ellipse(ctx, dx, dy, s * 0.1, s * 0.12);
      ctx.fillStyle = '#ffd9de';
      ctx.fillRect(dx - 1, dy - 2, 2, 2);
    }
  } else if (crop.id === 'tomato') {
    ctx.strokeStyle = '#5a4632';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-4, -s * 0.25, 0, -s * 0.45);
    ctx.stroke();
    leaf(ctx, -8, -14, s * 0.3, -0.9, crop.leaf);
    leaf(ctx, 8, -18, s * 0.3, 0.9, crop.leaf);
    for (const [dx, dy] of [[-9, -8], [8, -12], [0, -24]]) {
      ctx.fillStyle = crop.fruit;
      ellipse(ctx, dx, dy, s * 0.12, s * 0.12);
      ctx.fillStyle = '#ff8a7a';
      ellipse(ctx, dx - 2, dy - 2, s * 0.04, s * 0.04);
    }
  } else if (crop.id === 'corn') {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -s * 0.55);
    ctx.stroke();
    leaf(ctx, -10, -16, s * 0.4, -1.1, crop.leaf);
    leaf(ctx, 10, -20, s * 0.4, 1.1, crop.leaf);
    ctx.fillStyle = crop.fruit;
    roundRect(ctx, -s * 0.1, -s * 0.42, s * 0.2, s * 0.26, s * 0.08);
    ctx.fill();
    ctx.fillStyle = '#d9a400';
    for (let i = 0; i < 3; i += 1) ctx.fillRect(-s * 0.07, -s * 0.38 + i * s * 0.07, s * 0.14, 1.5);
  } else if (crop.id === 'sunflower') {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -s * 0.5);
    ctx.stroke();
    leaf(ctx, -9, -12, s * 0.34, -1.0, crop.leaf);
    const cx = 0;
    const cy = -s * 0.58;
    ctx.fillStyle = crop.fruit;
    for (let i = 0; i < 10; i += 1) {
      const angle = (i / 10) * Math.PI * 2;
      ellipse(ctx, cx + Math.cos(angle) * s * 0.2, cy + Math.sin(angle) * s * 0.2, s * 0.09, s * 0.05);
    }
    ctx.fillStyle = '#6b4a2f';
    ellipse(ctx, cx, cy, s * 0.14, s * 0.14);
  } else if (crop.id === 'pumpkin') {
    leaf(ctx, -14, -4, s * 0.36, -1.0, crop.leaf);
    leaf(ctx, 14, -4, s * 0.36, 1.0, crop.leaf);
    leaf(ctx, 0, -12, s * 0.38, 0, crop.leaf);
    ctx.fillStyle = crop.fruit;
    ellipse(ctx, 0, -2, s * 0.26, s * 0.2);
    ctx.strokeStyle = '#c85f0e';
    ctx.lineWidth = 1.5;
    for (const dx of [-8, 0, 8]) {
      ctx.beginPath();
      ctx.moveTo(dx, -s * 0.2);
      ctx.quadraticCurveTo(dx, -s * 0.02, dx, s * 0.14);
      ctx.stroke();
    }
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.2);
    ctx.quadraticCurveTo(3, -s * 0.3, 8, -s * 0.28);
    ctx.stroke();
  }
  // Ripe sparkle so a ready crop reads instantly.
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillRect(-s * 0.3, -s * 0.62, 2, 2);
  ctx.fillRect(s * 0.24, -s * 0.5, 2, 2);
}

/** A watering can, drawn at the pointer when the can is the active tool. */
function drawWateringCan(ctx, x, y, waterLeft, maxWater, pouring) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#5b8dd9';
  roundRect(ctx, -16, -14, 30, 20, 5);
  ctx.fill();
  ctx.fillStyle = '#4a7cc4';
  ctx.fillRect(-16, -14, 30, 5);
  // Spout and rose.
  ctx.strokeStyle = '#4a7cc4';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(12, -8);
  ctx.lineTo(30, 2);
  ctx.stroke();
  ctx.fillStyle = '#7fb3e8';
  ellipse(ctx, 32, 4, 5, 4);
  // Handle.
  ctx.strokeStyle = '#3d6ca8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(-18, -4, 8, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();
  // Water level window.
  ctx.fillStyle = '#dfeefc';
  ctx.fillRect(-12, -10, 6, 12);
  ctx.fillStyle = '#2f6fb2';
  const level = 12 * (waterLeft / maxWater);
  ctx.fillRect(-12, 2 - level, 6, level);
  if (pouring) {
    ctx.fillStyle = '#7cc4f5';
    for (let i = 0; i < 5; i += 1) {
      const dropY = 10 + ((i * 7) % 26);
      ellipse(ctx, 30 + (i % 2) * 4 - 2, dropY, 2, 3.5);
    }
  }
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function drawSky(season, time, weather) {
    const gradient = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
    gradient.addColorStop(0, season.sky);
    gradient.addColorStop(0.6, '#fdf6e3');
    gradient.addColorStop(1, '#e8dcc0');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    // Sun.
    const sunX = 1160;
    const sunY = 66;
    ctx.fillStyle = '#ffd94d';
    ellipse(ctx, sunX, sunY, 26, 26);
    ctx.fillStyle = '#ffef9e';
    ellipse(ctx, sunX, sunY, 19, 19);
    // Drifting clouds.
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 3; i += 1) {
      const cx = ((time * 6 + i * 420) % 1400) - 60;
      const cy = 30 + i * 18;
      ellipse(ctx, cx, cy, 42, 14);
      ellipse(ctx, cx + 26, cy + 4, 30, 12);
    }
    // Hills behind the garden.
    ctx.fillStyle = season.id === 'winter' ? '#dfe9e4' : '#a8cf8a';
    ctx.beginPath();
    ctx.moveTo(0, 120);
    ctx.quadraticCurveTo(320, 70, 640, 112);
    ctx.quadraticCurveTo(960, 150, 1280, 96);
    ctx.lineTo(1280, 140);
    ctx.lineTo(0, 140);
    ctx.closePath();
    ctx.fill();
    // Rain falls as rain except in Winter, where it falls as snow instead.
    if (weather === 'rainy' && season.id !== 'winter') {
      ctx.strokeStyle = 'rgba(90,140,200,0.5)';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 40; i += 1) {
        const rx = (i * 97 + time * 260) % 1300 - 10;
        const ry = (i * 53 + time * 420) % 560;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 4, ry + 14);
        ctx.stroke();
      }
    }
    if (season.id === 'winter') {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      for (let i = 0; i < 36; i += 1) {
        const fx = (i * 113 + time * 12) % 1300 - 10;
        const fy = (i * 71 + time * 30) % 700;
        ellipse(ctx, fx, fy, 2.5, 2.5);
      }
    }
  }

  function drawTopBar(world, season, screen) {
    const state = world.state;
    ctx.fillStyle = '#fff8e7';
    roundRect(ctx, 0, 0, VIEW_WIDTH, TOP_BAR_H, 0);
    ctx.fill();
    ctx.fillStyle = '#8a6b3a';
    ctx.fillRect(0, TOP_BAR_H - 3, VIEW_WIDTH, 3);
    ctx.fillStyle = '#5a4632';
    ctx.font = 'bold 24px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('🌻 Sunny Hollow', 20, TOP_BAR_H / 2);
    // Coins.
    ctx.fillStyle = '#f6c945';
    ellipse(ctx, 268, TOP_BAR_H / 2, 13, 13);
    ctx.fillStyle = '#b8860b';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('¢', 268, TOP_BAR_H / 2 + 1);
    ctx.fillStyle = '#5a4632';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${state.coins}`, 288, TOP_BAR_H / 2);
    // Season and day, centred.
    ctx.textAlign = 'center';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.fillStyle = season.color;
    ctx.fillText(`${season.name} · Day ${world.dayInSeason()} of ${DAYS_PER_SEASON}`, 640, TOP_BAR_H / 2 - 10);
    ctx.font = '14px Georgia, serif';
    ctx.fillStyle = '#7a6a55';
    const weatherName = state.weather === 'rainy' ? '🌧 Rainy' : state.weather === 'cloudy' ? '☁ Cloudy' : '☀ Sunny';
    ctx.fillText(`${weatherName} · Year day ${state.day} of ${TOTAL_DAYS}`, 640, TOP_BAR_H / 2 + 12);
    // End Day button.
    const button = endDayRect();
    ctx.fillStyle = screen === SCREEN_PLAY ? '#4d9b3a' : '#b9b09a';
    roundRect(ctx, button.x, button.y, button.width, button.height, 10);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 17px Georgia, serif';
    ctx.fillText('🌙 End Day (E)', button.x + button.width / 2, button.y + button.height / 2 + 1);
    // Mute note, to the left of the End Day button so nothing overlaps.
    ctx.fillStyle = '#7a6a55';
    ctx.font = '13px Georgia, serif';
    ctx.textAlign = 'right';
    ctx.fillText('M mute · P pause', endDayRect().x - 12, TOP_BAR_H / 2);
  }

  function drawCalendar(world, season) {
    const y = TOP_BAR_H;
    const cellW = (VIEW_WIDTH - 48) / TOTAL_DAYS;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let day = 1; day <= TOTAL_DAYS; day += 1) {
      const seasonOfDay = SEASONS[Math.floor((day - 1) / DAYS_PER_SEASON)];
      const x = 24 + (day - 1) * cellW;
      ctx.fillStyle = seasonOfDay.light;
      ctx.fillRect(x, y, cellW - 1, CALENDAR_H);
      if (day === world.state.day) {
        ctx.fillStyle = season.color;
        ctx.fillRect(x, y, cellW - 1, CALENDAR_H);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 13px Georgia, serif';
        ctx.fillText(`${day}`, x + cellW / 2, y + CALENDAR_H / 2);
      } else if (day < world.state.day) {
        ctx.fillStyle = '#9a8f7a';
        ctx.font = '12px Georgia, serif';
        ctx.fillText('✓', x + cellW / 2, y + CALENDAR_H / 2);
      }
      if ((day - 1) % DAYS_PER_SEASON === 0) {
        ctx.fillStyle = seasonOfDay.color;
        ctx.font = 'bold 11px Georgia, serif';
        ctx.textAlign = 'left';
        ctx.fillText(seasonOfDay.name, x + 3, y + 9);
        ctx.textAlign = 'center';
      }
    }
    ctx.fillStyle = '#8a6b3a';
    ctx.fillRect(0, y + CALENDAR_H - 2, VIEW_WIDTH, 2);
  }

  function drawBeds(world, time, hoverPlot) {
    const state = world.state;
    const season = world.season();
    for (let row = 0; row < PLOT_ROWS; row += 1) {
      for (let col = 0; col < PLOT_COLS; col += 1) {
        const index = row * PLOT_COLS + col;
        const rect = plotRect(row, col);
        const plot = state.plots[index];
        // Wooden frame.
        ctx.fillStyle = '#a9825a';
        roundRect(ctx, rect.x - 3, rect.y - 3, rect.width + 6, rect.height + 6, 8);
        ctx.fill();
        ctx.fillStyle = '#8a6b3a';
        ctx.fillRect(rect.x - 3, rect.y - 3, rect.width + 6, 4);
        // Soil: darker and richer when wet.
        ctx.fillStyle = plot.water === 2 ? '#5a3d24' : plot.water === 1 ? '#6e4c2e' : '#8a6238';
        roundRect(ctx, rect.x, rect.y, rect.width, rect.height, 6);
        ctx.fill();
        if (season.id === 'winter') {
          ctx.fillStyle = 'rgba(255,255,255,0.75)';
          roundRect(ctx, rect.x, rect.y, rect.width, 14, 6);
          ctx.fill();
        }
        // Furrows.
        ctx.strokeStyle = 'rgba(0,0,0,0.15)';
        ctx.lineWidth = 2;
        for (let i = 1; i < 3; i += 1) {
          ctx.beginPath();
          ctx.moveTo(rect.x + 6, rect.y + (rect.height / 3) * i);
          ctx.lineTo(rect.x + rect.width - 6, rect.y + (rect.height / 3) * i);
          ctx.stroke();
        }
        if (plot.crop) {
          const crop = CROP_BY_ID[plot.crop];
          const stage = world.stageOf(plot);
          drawPlant(ctx, crop, stage, rect.x + rect.width / 2, rect.y + rect.height - 12, 56, time, plot.withered);
          if (world.isRipe(plot)) {
            ctx.fillStyle = '#ffe08a';
            ctx.font = 'bold 12px Georgia, serif';
            ctx.textAlign = 'center';
            ctx.fillText('READY!', rect.x + rect.width / 2, rect.y + 24);
          } else if (plot.withered) {
            ctx.fillStyle = '#7a4a21';
            ctx.font = 'bold 12px Georgia, serif';
            ctx.textAlign = 'center';
            ctx.fillText('WITHERED', rect.x + rect.width / 2, rect.y + 24);
          }
          // Growth progress bar.
          ctx.fillStyle = 'rgba(0,0,0,0.25)';
          ctx.fillRect(rect.x + 10, rect.y + rect.height - 8, rect.width - 20, 4);
          ctx.fillStyle = world.isRipe(plot) ? '#ffd94d' : '#7ec850';
          ctx.fillRect(rect.x + 10, rect.y + rect.height - 8, (rect.width - 20) * plot.progress, 4);
        } else {
          ctx.fillStyle = 'rgba(255,255,255,0.35)';
          ctx.font = '13px Georgia, serif';
          ctx.textAlign = 'center';
          ctx.fillText('tilled soil', rect.x + rect.width / 2, rect.y + rect.height / 2);
        }
        // Water drops show how wet the soil is.
        if (plot.water > 0) {
          ctx.fillStyle = '#7cc4f5';
          for (let i = 0; i < plot.water; i += 1) {
            ellipse(ctx, rect.x + rect.width - 14 - i * 12, rect.y + 12, 3, 4.5);
          }
        }
        if (index === hoverPlot) {
          ctx.strokeStyle = '#ffd94d';
          ctx.lineWidth = 3;
          roundRect(ctx, rect.x - 3, rect.y - 3, rect.width + 6, rect.height + 6, 8);
          ctx.stroke();
        }
      }
    }
  }

  function drawSidePanel(world, mouse) {
    const state = world.state;
    ctx.fillStyle = '#fff8e7';
    roundRect(ctx, SIDE.x, SIDE.y, SIDE.width, SIDE.height, 12);
    ctx.fill();
    ctx.strokeStyle = '#d9c9a8';
    ctx.lineWidth = 2;
    roundRect(ctx, SIDE.x, SIDE.y, SIDE.width, SIDE.height, 12);
    ctx.stroke();
    ctx.fillStyle = '#5a4632';
    ctx.font = 'bold 16px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('🧰 Tools', SIDE.x + 14, SIDE.y + 22);
    // Tool rows: can, seeds (selected), harvest hand, shovel.
    const tools = [
      { id: 'can', label: `Watering can  ${state.canWater}/${10}`, hint: 'Click a plot to water' },
      { id: 'seed', label: `Seeds: ${CROP_BY_ID[state.selectedCrop].name}`, hint: 'Click a plot to plant' },
      { id: 'hand', label: 'Harvest hand', hint: 'Click a ripe crop' },
      { id: 'shovel', label: 'Shovel', hint: 'Clear a withered plant' },
    ];
    tools.forEach((tool, i) => {
      const y = SIDE.y + 44 + i * 34;
      const active = state.selectedTool === tool.id || (tool.id === 'seed' && state.selectedTool.startsWith('seed'));
      ctx.fillStyle = active ? '#e8f5d8' : '#f7efdc';
      roundRect(ctx, SIDE.x + 10, y, SIDE.width - 20, 30, 8);
      ctx.fill();
      if (active) {
        ctx.strokeStyle = '#4d9b3a';
        ctx.lineWidth = 2;
        roundRect(ctx, SIDE.x + 10, y, SIDE.width - 20, 30, 8);
        ctx.stroke();
      }
      ctx.fillStyle = '#5a4632';
      ctx.font = 'bold 13px Georgia, serif';
      ctx.fillText(tool.label, SIDE.x + 20, y + 10);
      ctx.fillStyle = '#8a7a5f';
      ctx.font = '11px Georgia, serif';
      ctx.fillText(tool.hint, SIDE.x + 20, y + 22);
    });
    // Well: click to refill the can.
    const well = wellRect();
    ctx.fillStyle = '#cfe8f7';
    roundRect(ctx, well.x, well.y, well.width, well.height, 10);
    ctx.fill();
    ctx.strokeStyle = '#7fb3d5';
    ctx.lineWidth = 2;
    roundRect(ctx, well.x, well.y, well.width, well.height, 10);
    ctx.stroke();
    ctx.fillStyle = '#2f5d7a';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('💧 Old Well — click to refill', well.x + well.width / 2, well.y + 20);
    ctx.font = '12px Georgia, serif';
    ctx.fillText(`Can holds ${state.canWater} of 10 pours`, well.x + well.width / 2, well.y + 42);
    ctx.fillText(state.canWater === 0 ? 'Empty! Refill at the well.' : 'Rain refills the soil for free.', well.x + well.width / 2, well.y + 58);
    // Goal progress.
    const gy = SIDE.y + 300;
    ctx.fillStyle = '#5a4632';
    ctx.font = 'bold 14px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(`🎯 Year goal: ${GOAL_COINS} coins`, SIDE.x + 14, gy);
    ctx.fillStyle = '#e8dcc0';
    roundRect(ctx, SIDE.x + 14, gy + 12, SIDE.width - 28, 14, 7);
    ctx.fill();
    const ratio = Math.min(1, state.earnedTotal / GOAL_COINS);
    ctx.fillStyle = ratio >= 1 ? '#ffd94d' : '#7ec850';
    roundRect(ctx, SIDE.x + 14, gy + 12, (SIDE.width - 28) * ratio, 14, 7);
    ctx.fill();
    ctx.fillStyle = '#7a6a55';
    ctx.font = '12px Georgia, serif';
    ctx.fillText(`Earned ${state.earnedTotal} · Harvested ${state.harvestedTotal}`, SIDE.x + 14, gy + 44);
    ctx.fillText(`Ripe now: ${world.ripeCount()} crops`, SIDE.x + 14, gy + 62);
    // Latest messages.
    ctx.fillStyle = '#8a7a5f';
    ctx.font = 'italic 12px Georgia, serif';
    state.messages.slice(0, 2).forEach((message, i) => {
      ctx.fillText(message, SIDE.x + 14, gy + 84 + i * 16);
    });
    void mouse;
  }

  function drawBottomBar(world, hoverSeed) {
    const state = world.state;
    ctx.fillStyle = '#fff8e7';
    roundRect(ctx, BOTTOM.x, BOTTOM.y, BOTTOM.width, BOTTOM.height, 12);
    ctx.fill();
    ctx.strokeStyle = '#d9c9a8';
    ctx.lineWidth = 2;
    roundRect(ctx, BOTTOM.x, BOTTOM.y, BOTTOM.width, BOTTOM.height, 12);
    ctx.stroke();
    // Seed pouch.
    ctx.fillStyle = '#5a4632';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('🌱 Seed pouch — click a seed to plant it, click its price to buy more', BOTTOM.x + 14, BOTTOM.y + 18);
    const slotW = 96;
    const slotH = 96;
    CROPS.forEach((crop, i) => {
      const x = BOTTOM.x + 14 + i * (slotW + 8);
      const y = BOTTOM.y + 32;
      const selected = state.selectedTool === `seed:${crop.id}`;
      const count = state.seeds[crop.id] ?? 0;
      ctx.fillStyle = selected ? '#e8f5d8' : count > 0 ? '#f7efdc' : '#efe8d8';
      roundRect(ctx, x, y, slotW, slotH, 10);
      ctx.fill();
      if (selected) {
        ctx.strokeStyle = '#4d9b3a';
        ctx.lineWidth = 2.5;
        roundRect(ctx, x, y, slotW, slotH, 10);
        ctx.stroke();
      }
      if (hoverSeed === crop.id) {
        ctx.strokeStyle = '#ffd94d';
        ctx.lineWidth = 2;
        roundRect(ctx, x, y, slotW, slotH, 10);
        ctx.stroke();
      }
      drawPlant(ctx, crop, 1, x + slotW / 2, y + 34, 34, 0, false);
      ctx.fillStyle = '#5a4632';
      ctx.font = 'bold 13px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(crop.name, x + slotW / 2, y + 58);
      ctx.fillStyle = count > 0 ? '#2f7d32' : '#b0563a';
      ctx.font = 'bold 14px Georgia, serif';
      ctx.fillText(`× ${count}`, x + slotW / 2, y + 76);
      ctx.fillStyle = '#8a7a5f';
      ctx.font = '11px Georgia, serif';
      ctx.fillText(`buy ${crop.seedCost}¢ · key ${crop.key}`, x + slotW / 2, y + 90);
    });
    // Harvest basket.
    const bx = BOTTOM.x + 14 + 7 * (slotW + 8) + 6;
    ctx.fillStyle = '#5a4632';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText('🧺 Harvest basket', bx, BOTTOM.y + 18);
    const basketW = BOTTOM.x + BOTTOM.width - 14 - bx;
    ctx.fillStyle = '#f7efdc';
    roundRect(ctx, bx, BOTTOM.y + 32, basketW, slotH, 10);
    ctx.fill();
    let hx = bx + 12;
    CROPS.forEach((crop) => {
      const count = state.harvest[crop.id] ?? 0;
      if (count === 0) return;
      drawPlant(ctx, crop, 3, hx + 16, BOTTOM.y + 66, 30, 0, false);
      ctx.fillStyle = '#5a4632';
      ctx.font = 'bold 13px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(`×${count}`, hx + 16, BOTTOM.y + 108);
      hx += 52;
    });
    if (state.harvestedTotal === 0) {
      ctx.fillStyle = '#8a7a5f';
      ctx.font = 'italic 13px Georgia, serif';
      ctx.textAlign = 'left';
      ctx.fillText('Nothing harvested yet — ripe crops sell the moment you pick them.', bx + 12, BOTTOM.y + 80);
    }
    ctx.fillStyle = '#7a6a55';
    ctx.font = '12px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText('Click a plot: plant · water · harvest.  Keys: 1–7 seeds · C can · H hand · X shovel · E end day.', BOTTOM.x + 14, BOTTOM.y + BOTTOM.height - 14);
  }

  function drawTitle(world) {
    ctx.fillStyle = 'rgba(40,60,30,0.45)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    ctx.fillStyle = '#fff8e7';
    roundRect(ctx, 290, 130, 700, 400, 18);
    ctx.fill();
    ctx.strokeStyle = '#d9c9a8';
    ctx.lineWidth = 3;
    roundRect(ctx, 290, 130, 700, 400, 18);
    ctx.stroke();
    ctx.fillStyle = '#5a4632';
    ctx.font = 'bold 44px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('🌻 Sunny Hollow', 640, 190);
    ctx.font = 'italic 19px Georgia, serif';
    ctx.fillStyle = '#7a6a55';
    ctx.fillText('A little garden year — four seasons, seven crops, one watering can.', 640, 228);
    ctx.font = '16px Georgia, serif';
    ctx.fillStyle = '#5a4632';
    const lines = [
      'Plant seeds in the tilled beds, water them, and watch them grow.',
      'Crops ripen faster in their favourite season and sell for more.',
      'Rain waters the soil for free — a dry crop withers after two days.',
      'Harvest ripe crops to earn coins. Reach ' + GOAL_COINS + ' coins before Winter ends!',
    ];
    lines.forEach((line, i) => ctx.fillText(line, 640, 272 + i * 28));
    ctx.fillStyle = '#4d9b3a';
    roundRect(ctx, 490, 410, 300, 52, 12);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 21px Georgia, serif';
    ctx.fillText('Click or press Space to begin', 640, 437);
    ctx.fillStyle = '#8a7a5f';
    ctx.font = '13px Georgia, serif';
    ctx.fillText('Mouse + keyboard · 1–7 seeds · C can · H hand · X shovel · E end day · M mute', 640, 500);
    void world;
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(40,60,30,0.5)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    ctx.fillStyle = '#fff8e7';
    roundRect(ctx, 440, 280, 400, 140, 16);
    ctx.fill();
    ctx.fillStyle = '#5a4632';
    ctx.font = 'bold 30px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Paused', 640, 330);
    ctx.font = '16px Georgia, serif';
    ctx.fillStyle = '#7a6a55';
    ctx.fillText('Press P or click to keep gardening.', 640, 368);
  }

  function drawOver(world) {
    const state = world.state;
    ctx.fillStyle = 'rgba(40,60,30,0.55)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    ctx.fillStyle = '#fff8e7';
    roundRect(ctx, 340, 150, 600, 380, 18);
    ctx.fill();
    ctx.strokeStyle = '#d9c9a8';
    ctx.lineWidth = 3;
    roundRect(ctx, 340, 150, 600, 380, 18);
    ctx.stroke();
    ctx.fillStyle = '#5a4632';
    ctx.font = 'bold 36px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('The year is done!', 640, 210);
    ctx.font = 'bold 26px Georgia, serif';
    ctx.fillStyle = '#b8860b';
    ctx.fillText(world.grade(), 640, 256);
    ctx.font = '18px Georgia, serif';
    ctx.fillStyle = '#5a4632';
    ctx.fillText(`Coins earned: ${state.earnedTotal}  (goal ${GOAL_COINS})`, 640, 300);
    ctx.fillText(`Crops harvested: ${state.harvestedTotal}`, 640, 330);
    const best = CROPS.map((crop) => [crop.name, state.harvest[crop.id]]).filter(([, n]) => n > 0)
      .sort((a, b) => b[1] - a[1]).slice(0, 3).map(([name, n]) => `${name} ×${n}`).join(' · ');
    ctx.fillStyle = '#7a6a55';
    ctx.font = '16px Georgia, serif';
    ctx.fillText(best || 'No harvest this year — the soil remembers.', 640, 360);
    ctx.fillText(`Best year so far: ${state.best ?? state.earnedTotal} coins`, 640, 392);
    ctx.fillStyle = '#4d9b3a';
    roundRect(ctx, 490, 430, 300, 52, 12);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 19px Georgia, serif';
    ctx.fillText('Play again (Space)', 640, 457);
  }

  /** Paint one frame: the world, the interface, and the screen overlay. */
  function draw(world, screen, mouse, time, hoverPlot, hoverSeed) {
    const state = world.state;
    const season = world.season();
    ctx.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    drawSky(season, time, state.weather);
    drawTopBar(world, season, screen);
    drawCalendar(world, season);
    drawBeds(world, time, hoverPlot);
    drawSidePanel(world, mouse);
    drawBottomBar(world, hoverSeed);
    if (screen === SCREEN_PLAY && state.selectedTool === 'can') {
      drawWateringCan(ctx, mouse.x, mouse.y, state.canWater, 10, mouse.down);
    }
    if (screen === SCREEN_TITLE) drawTitle(world);
    else if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_OVER) drawOver(world);
    ctx.textBaseline = 'alphabetic';
  }

  return { draw };
}
