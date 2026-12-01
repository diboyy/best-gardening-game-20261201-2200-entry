// Sunpatch Allotment — input: mouse position and clicks plus keyboard shortcuts,
// translated into the rectangles the renderer draws (plots, seed cards, tools,
// the End Day button). One job: where the pointer is and what was pressed.

import { BEDS, BED_COLS, BED_ROWS, CROP_ORDER, PLOT_GAP, SIDEBAR, TOOLBAR, TOOL_ORDER, TOOLS } from './config.js';

export const ACTION_NONE = 0;
export const ACTION_START = 1;
export const ACTION_END_DAY = 2;
export const ACTION_RESTART = 4;

export function plotRect(index) {
  const col = index % BED_COLS;
  const row = Math.floor(index / BED_COLS);
  const w = (BEDS.w - PLOT_GAP * (BED_COLS - 1)) / BED_COLS;
  const h = (BEDS.h - PLOT_GAP * (BED_ROWS - 1)) / BED_ROWS;
  return {
    x: BEDS.x + col * (w + PLOT_GAP),
    y: BEDS.y + row * (h + PLOT_GAP),
    w,
    h,
  };
}

export function seedCardRect(slot) {
  const w = SIDEBAR.w - 24;
  const h = 54;
  return { x: SIDEBAR.x + 12, y: SIDEBAR.y + 100 + slot * (h + 6), w, h };
}

export function seedBuyRect(slot) {
  const card = seedCardRect(slot);
  return { x: card.x + card.w - 64, y: card.y + card.h - 24, w: 56, h: 18 };
}

export function toolButtonRect(slot) {
  const w = 150;
  const h = 44;
  return { x: 16 + slot * (w + 12), y: TOOLBAR.y + 8, w, h };
}

export function endDayRect() {
  return { x: 1100, y: TOOLBAR.y + 8, w: 164, h: 44 };
}

export function hitPlot(x, y) {
  for (let i = 0; i < BED_COLS * BED_ROWS; i += 1) {
    const r = plotRect(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
  }
  return -1;
}

function inside(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

export function createInput(canvas, world) {
  const state = world.state;
  let actions = ACTION_NONE;
  let clickedPlot = -1;
  let clickedSeed = null;
  let clickedBuy = null;
  let clickedTool = null;
  let clickedEndDay = false;

  function toGameCoords(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  canvas.addEventListener('mousemove', (event) => {
    const p = toGameCoords(event);
    state.cursor.x = p.x;
    state.cursor.y = p.y;
  });

  canvas.addEventListener('click', (event) => {
    const p = toGameCoords(event);
    state.cursor.x = p.x;
    state.cursor.y = p.y;
    if (state.screen === 'title') {
      actions |= ACTION_START;
      return;
    }
    if (state.screen === 'over') {
      actions |= ACTION_RESTART;
      return;
    }
    if (inside(p.x, p.y, endDayRect())) {
      clickedEndDay = true;
      return;
    }
    for (let s = 0; s < TOOL_ORDER.length; s += 1) {
      if (inside(p.x, p.y, toolButtonRect(s))) {
        clickedTool = TOOL_ORDER[s];
        return;
      }
    }
    for (let s = 0; s < CROP_ORDER.length; s += 1) {
      if (inside(p.x, p.y, seedBuyRect(s))) {
        clickedBuy = CROP_ORDER[s];
        return;
      }
      if (inside(p.x, p.y, seedCardRect(s))) {
        clickedSeed = CROP_ORDER[s];
        return;
      }
    }
    clickedPlot = hitPlot(p.x, p.y);
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key === ' ' || key === 'enter') {
      event.preventDefault();
      if (state.screen === 'title') actions |= ACTION_START;
      else if (state.screen === 'over') actions |= ACTION_RESTART;
      else actions |= ACTION_END_DAY;
    } else if (key === 'r' && state.screen === 'over') {
      actions |= ACTION_RESTART;
    } else if (state.screen === 'play') {
      if (key >= '1' && key <= '5') {
        state.selectedSeed = CROP_ORDER[Number(key) - 1];
        state.tool = 'plant';
        state.message = `${state.selectedSeed} seeds selected — click a bed to plant.`;
      } else if (key === 'w') state.tool = 'water';
      else if (key === 'h') state.tool = 'harvest';
      else if (key === 'x') state.tool = 'weed';
      else if (key === 'e') actions |= ACTION_END_DAY;
    }
  });

  return {
    takeClicks() {
      const out = { plot: clickedPlot, seed: clickedSeed, buy: clickedBuy, tool: clickedTool, endDay: clickedEndDay };
      clickedPlot = -1;
      clickedSeed = null;
      clickedBuy = null;
      clickedTool = null;
      clickedEndDay = false;
      return out;
    },
    takeActions() {
      const out = actions;
      actions = ACTION_NONE;
      return out;
    },
  };
}
