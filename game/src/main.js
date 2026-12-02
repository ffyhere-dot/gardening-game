// Boot and the one loop: input is read every frame, the renderer paints what
// is there, and the game moves between four screens — title, play, paused
// and year over. Clicks land on plots, the well, the seed pouch, the tool
// list or the End Day button, each doing the one thing it says it does.
//
// ?seed=N fixes the weather pattern. ?shot=start|play|harvest|season (with
// &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.
import { BEST_KEY, CROPS, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_SEASON, EVENT_YEAR_END } from './world.js';
import { ACTION_CONFIRM, ACTION_END_DAY, ACTION_MUTE, ACTION_PAUSE, createInput, seedKeyFromActions } from './input.js';
import {
  SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, createRenderer,
  endDayRect, inside, plotAtPoint, seedSlotRect, toolRowRect, wellRect,
} from './render.js';
import { stageShot } from './shots.js';
import { createAudio } from './audio.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();
const input = createInput(canvas);

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW_WIDTH, window.innerHeight / VIEW_HEIGHT);
  canvas.style.width = `${Math.floor(VIEW_WIDTH * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_HEIGHT * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  world.state.best = 0;
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen, scene.mouse, 4, -1, null);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let screen = SCREEN_TITLE;
  let best = readBest();
  world.state.best = best;

  // Screen readers (and anyone watching the page's text) hear screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    world.state.best = best;
    screen = SCREEN_PLAY;
    announce('Playing. Plant seeds, water them, harvest when ripe.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.earnedTotal > best) {
      best = world.state.earnedTotal;
      saveBest(best);
    }
    world.state.best = best;
    announce(`Year over. Earned ${world.state.earnedTotal} coins. ${world.grade()}`);
  }

  function finishDay() {
    const events = world.endDay();
    audio.dayEnd();
    if (events & EVENT_SEASON) {
      audio.season();
      world.say(`${world.season().name} has arrived!`);
    }
    if (events & EVENT_YEAR_END) endGame();
    else announce(world.state.daySummary);
  }

  function selectSeed(cropId) {
    world.state.selectedCrop = cropId;
    world.state.selectedTool = `seed:${cropId}`;
  }

  function applyToolToPlot(index) {
    const state = world.state;
    const plot = state.plots[index];
    if (state.selectedTool === 'can') {
      if (world.water(index)) audio.water();
      else {
        audio.error();
        if (state.canWater <= 0) world.say('The can is empty — refill at the well!');
        else world.say('That soil is soaked already.');
      }
    } else if (state.selectedTool.startsWith('seed:')) {
      if (world.plant(index)) audio.plant();
      else {
        audio.error();
        if (plot.crop !== null) world.say('Something already grows there.');
      }
    } else if (state.selectedTool === 'hand') {
      const earned = world.harvest(index);
      if (earned > 0) {
        audio.harvest();
        audio.coin();
        world.say(`Harvested! +${earned} coins.`);
      } else if (plot.withered) {
        audio.plant();
      } else {
        audio.error();
        world.say(plot.crop ? 'Not ripe yet — give it water and time.' : 'Nothing to pick there.');
      }
    } else if (state.selectedTool === 'shovel') {
      if (plot.withered) {
        world.harvest(index);
        audio.plant();
      } else {
        audio.error();
        world.say('The shovel is only for withered plants.');
      }
    }
  }

  function handleClick(point) {
    audio.unlock();
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
      startGame();
      return;
    }
    if (screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
      return;
    }
    if (inside(point, endDayRect())) {
      finishDay();
      return;
    }
    if (inside(point, wellRect())) {
      if (world.refillCan()) audio.water();
      return;
    }
    for (let i = 0; i < CROPS.length; i += 1) {
      const rect = seedSlotRect(i);
      if (inside(point, rect)) {
        const crop = CROPS[i];
        // The price line at the slot's foot buys; the rest of the slot selects.
        if (point.y > rect.y + rect.height - 18) {
          if (world.buySeed(crop.id)) {
            audio.coin();
            world.say(`Bought a ${crop.name} seed.`);
          } else {
            audio.error();
            world.say(`Not enough coins for a ${crop.name} seed.`);
          }
        } else {
          selectSeed(crop.id);
        }
        return;
      }
    }
    const tools = ['can', 'seed', 'hand', 'shovel'];
    for (let i = 0; i < tools.length; i += 1) {
      if (inside(point, toolRowRect(i))) {
        if (tools[i] === 'seed') selectSeed(world.state.selectedCrop);
        else world.state.selectedTool = tools[i];
        return;
      }
    }
    const plotIndex = plotAtPoint(point.x, point.y);
    if (plotIndex >= 0) applyToolToPlot(plotIndex);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      world.say(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & ACTION_PAUSE && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
    if (actions & ACTION_END_DAY && screen === SCREEN_PLAY) finishDay();
    const seedId = seedKeyFromActions(actions);
    if (seedId && screen === SCREEN_PLAY) selectSeed(seedId);
    if (actions & ACTION_CONFIRM) {
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) startGame();
      else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
    }
  }

  function hoverSeed(point) {
    for (let i = 0; i < CROPS.length; i += 1) {
      if (inside(point, seedSlotRect(i))) return CROPS[i].id;
    }
    return null;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const time = now / 1000;
    handleActions();
    for (const click of input.takeClicks()) handleClick(click);
    const mouse = input.mouse();
    const hoverPlot = screen === SCREEN_PLAY ? plotAtPoint(mouse.x, mouse.y) : -1;
    renderer.draw(world, screen, mouse, time, hoverPlot, hoverSeed(mouse));
  }

  // Leaving the tab pauses a running game rather than letting a day end unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Sunny Hollow. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
