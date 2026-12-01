// Sunpatch Allotment — the world: garden state and every rule that changes it.
// Plots hold a crop, its growth, soil moisture that carries between days, and
// weeds or aphids that stall growth until pulled. Days advance only when the
// player ends the day, so watering and planting choices are the whole game.

import {
  BED_COLS, BED_ROWS, CAN_CAPACITY, CROPS, CROP_ORDER, FESTIVAL_BONUS,
  FESTIVAL_DAY, MAX_MOISTURE, SEASON_DAYS, SEASON_STAR_BONUS,
  SEASON_STAR_LATE_DAY, START_COINS, START_SEEDS, TOOLS,
} from './config.js';

export const EVENT_NONE = 0;
export const EVENT_SEASON_OVER = 1;
export const EVENT_HARVEST = 2;

export function plotCount() {
  return BED_COLS * BED_ROWS;
}

export function createWorld(random) {
  const state = freshState();
  return {
    state,
    random,
    reset() {
      const next = freshState();
      for (const key of Object.keys(next)) state[key] = next[key];
    },
    plotAt(col, row) {
      if (col < 0 || col >= BED_COLS || row < 0 || row >= BED_ROWS) return -1;
      return row * BED_COLS + col;
    },
    plantPlot(index, cropId) {
      const plot = state.plots[index];
      if (!plot || plot.crop || plot.weed) return fail('That bed is not empty.');
      if ((state.seeds[cropId] ?? 0) <= 0) return fail(`No ${CROPS[cropId].name} seeds — buy some first.`);
      state.seeds[cropId] -= 1;
      plot.crop = cropId;
      plot.growth = 0;
      state.message = `${CROPS[cropId].name} planted. Keep it watered!`;
      return { ok: true, sound: 'plant' };
    },
    waterPlot(index) {
      const plot = state.plots[index];
      if (!plot) return fail('No bed there.');
      if (state.can < 1) return fail('Can is empty — it refills at dawn.');
      if (plot.moisture >= MAX_MOISTURE) return fail('That soil is soaked already.');
      state.can -= 1;
      plot.moisture = Math.min(MAX_MOISTURE, plot.moisture + 2);
      state.message = 'Splish! Soil watered — moisture carries to tomorrow.';
      return { ok: true, sound: 'water' };
    },
    harvestPlot(index) {
      const plot = state.plots[index];
      if (!plot || !plot.crop) return fail('Nothing to pick there.');
      const crop = CROPS[plot.crop];
      if (plot.growth < crop.days) return fail(`${crop.name} is not ripe yet (${plot.growth}/${crop.days}).`);
      const festival = state.day === FESTIVAL_DAY;
      const star = plot.crop === 'pumpkin' && state.day >= SEASON_STAR_LATE_DAY;
      let value = crop.sell;
      if (festival) value = Math.round(value * (1 + FESTIVAL_BONUS));
      if (star) value += SEASON_STAR_BONUS;
      state.coins += value;
      state.harvest[plot.crop] += 1;
      state.totalHarvested += 1;
      state.totalEarned += value;
      plot.crop = null;
      plot.growth = 0;
      state.message = `${crop.name} picked! +${value} coins${festival ? ' (Festival +25%)' : ''}${star ? ' (Season star +15)' : ''}.`;
      return { ok: true, sound: 'harvest', event: EVENT_HARVEST, value };
    },
    clearPlot(index) {
      const plot = state.plots[index];
      if (!plot) return fail('No bed there.');
      if (plot.weed) {
        plot.weed = false;
        state.message = 'Weed pulled. The bed can breathe again.';
        return { ok: true, sound: 'weed' };
      }
      if (plot.pest) {
        plot.pest = false;
        state.message = 'Aphids shooed off. Growth resumes tomorrow.';
        return { ok: true, sound: 'weed' };
      }
      return fail('Nothing to clear on that bed.');
    },
    buySeed(cropId) {
      const crop = CROPS[cropId];
      if (state.coins < crop.cost) return fail(`Need ${crop.cost} coins for ${crop.name} seeds.`);
      state.coins -= crop.cost;
      state.seeds[cropId] += 1;
      state.message = `Bought 1 ${crop.name} seed for ${crop.cost} coins.`;
      return { ok: true, sound: 'coin' };
    },
    applyTool(index) {
      if (state.tool === 'plant') return this.plantPlot(index, state.selectedSeed);
      if (state.tool === 'water') return this.waterPlot(index);
      if (state.tool === 'harvest') return this.harvestPlot(index);
      return this.clearPlot(index);
    },
    endDay() {
      if (state.screen === 'over') return { ok: false };
      let grew = 0;
      let dried = 0;
      for (const plot of state.plots) {
        if (plot.crop && !plot.weed && !plot.pest && plot.moisture > 0) {
          const crop = CROPS[plot.crop];
          if (plot.growth < crop.days) {
            plot.growth += 1;
            grew += 1;
          }
        }
        if (plot.moisture > 0) {
          plot.moisture -= 1;
          dried += 1;
        }
      }
      state.can = CAN_CAPACITY;
      state.day += 1;
      if (state.day > SEASON_DAYS) {
        state.screen = 'over';
        state.message = `Season over! ${state.totalHarvested} crops picked, ${state.totalEarned} coins earned.`;
        return { ok: true, event: EVENT_SEASON_OVER, sound: 'season' };
      }
      const weeds = spawnWeeds(state, random);
      const pests = spawnPests(state, random);
      const bits = [];
      if (grew > 0) bits.push(`${grew} crop${grew === 1 ? '' : 's'} grew`);
      if (weeds > 0) bits.push(`${weeds} weed${weeds === 1 ? '' : 's'} sprouted`);
      if (pests > 0) bits.push(`aphids on ${pests} bed${pests === 1 ? '' : 's'}`);
      state.message = `Day ${state.day} of ${SEASON_DAYS} — ${bits.join(', ') || 'a quiet morning'}. Can refilled!`;
      return { ok: true, sound: 'dawn' };
    },
  };
}

function freshState() {
  return {
    screen: 'title',
    day: 1,
    coins: START_COINS,
    can: CAN_CAPACITY,
    seeds: { ...START_SEEDS },
    harvest: Object.fromEntries(CROP_ORDER.map((id) => [id, 0])),
    totalHarvested: 0,
    totalEarned: 0,
    tool: 'plant',
    selectedSeed: 'radish',
    message: 'Welcome to Sunpatch Allotment! Pick a seed, plant it, water it.',
    cursor: { x: 640, y: 360 },
    plots: Array.from({ length: plotCount() }, () => ({
      crop: null, growth: 0, moisture: 0, weed: false, pest: false,
    })),
  };
}

function fail(message) {
  return { ok: false, message, sound: 'error' };
}

/** 1–2 fresh weeds each dawn, on any bed, planted or bare. */
function spawnWeeds(state, random) {
  let count = 0;
  const tries = random.int(1, 2);
  for (let i = 0; i < tries; i += 1) {
    const plot = state.plots[random.int(0, state.plots.length - 1)];
    if (plot && !plot.weed) {
      plot.weed = true;
      count += 1;
    }
  }
  return count;
}

/** From day 4, aphids may settle on one planted bed each dawn. */
function spawnPests(state, random) {
  if (state.day < 4 || random.next() > 0.45) return 0;
  const planted = state.plots.filter((p) => p.crop && !p.pest);
  if (planted.length === 0) return 0;
  planted[random.int(0, planted.length - 1)].pest = true;
  return 1;
}

export function cropValue(cropId, day) {
  const crop = CROPS[cropId];
  let value = crop.sell;
  if (day === FESTIVAL_DAY) value = Math.round(value * (1 + FESTIVAL_BONUS));
  if (cropId === 'pumpkin' && day >= SEASON_STAR_LATE_DAY) value += SEASON_STAR_BONUS;
  return value;
}

export function toolName() {
  return TOOLS;
}
