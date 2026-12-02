// Mouse and keyboard, translated into game actions. The canvas is scaled to
// the window, so pointer positions are converted back into the 1280x720
// view the renderer draws in. Clicks are queued as actions the main loop
// takes once a frame, so a fast click never lands twice.
import { CROPS, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_END_DAY = 4;
export const ACTION_MUTE = 8;

export function createInput(canvas) {
  let actions = 0;
  let mouse = { x: VIEW_WIDTH / 2, y: VIEW_HEIGHT / 2, down: false, clicked: false };
  let clickQueue = [];

  function toView(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * VIEW_WIDTH,
      y: ((event.clientY - rect.top) / rect.height) * VIEW_HEIGHT,
    };
  }

  canvas.addEventListener('pointermove', (event) => {
    const point = toView(event);
    mouse = { ...mouse, x: point.x, y: point.y };
  });
  canvas.addEventListener('pointerdown', (event) => {
    const point = toView(event);
    mouse = { ...mouse, x: point.x, y: point.y, down: true };
    clickQueue.push(point);
  });
  canvas.addEventListener('pointerup', () => {
    mouse = { ...mouse, down: false };
  });
  canvas.addEventListener('pointerleave', () => {
    mouse = { ...mouse, down: false };
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key === ' ' || key === 'enter') {
      actions |= ACTION_CONFIRM;
      event.preventDefault();
    } else if (key === 'p' || key === 'escape') {
      actions |= ACTION_PAUSE;
    } else if (key === 'e') {
      actions |= ACTION_END_DAY;
    } else if (key === 'm') {
      actions |= ACTION_MUTE;
    } else {
      const crop = CROPS.find((item) => item.key === key);
      if (crop) actions |= 16 << CROPS.indexOf(crop);
    }
  });

  return {
    /** The pointer's current view position, and whether it is held down. */
    mouse() {
      return mouse;
    },
    /** Clicks since the last call, oldest first, then cleared. */
    takeClicks() {
      const clicks = clickQueue;
      clickQueue = [];
      return clicks;
    },
    /** Keyboard actions since the last call, then cleared. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}

/** Which seed key (1..7) an action bitmask carries, or null. */
export function seedKeyFromActions(actions) {
  for (let index = 0; index < CROPS.length; index += 1) {
    if (actions & (16 << index)) return CROPS[index].id;
  }
  return null;
}
