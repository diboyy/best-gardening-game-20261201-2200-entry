// Sunpatch Allotment — screenshot scenes behind ?shot=cover|morning|festival|end.
// Each scene plays the real rules forward from a fresh world with a fixed seed,
// steered by a steady gardener (buy seeds, fill empty beds, water the thirstiest
// soil, pick what ripens), so every frame is what a short game really looks like
// and the same seed always gives the same frame.

import { CROPS, CROP_ORDER } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY } from './render.js';

/** Water the thirstiest planted beds first, skipping soil that is already wet.
 * `limit` caps how many splashes this pass uses (the can keeps the rest). */
function waterAll(world, limit) {
  const order = world.state.plots
    .map((plot, i) => ({ plot, i }))
    .filter(({ plot }) => plot.crop && plot.moisture < 2)
    .sort((a, b) => a.plot.moisture - b.plot.moisture);
  let used = 0;
  for (const { i } of order) {
    if (limit !== undefined && used >= limit) break;
    if (world.waterPlot(i).ok) used += 1;
  }
}

/** Planting order spread across all four rows, so a fresh garden fills the
 * whole allotment instead of bunching in the top rows. */
const SPREAD_ORDER = Array.from({ length: 24 }, (_, i) => (i * 7) % 24);

/** Plant `cropId` on the first empty beds in spread order, up to `count`. */
function plantSome(world, cropId, count) {
  let left = count;
  for (const i of SPREAD_ORDER) {
    if (left <= 0) break;
    const plot = world.state.plots[i];
    if (!plot.crop && !plot.weed && world.state.seeds[cropId] > 0) {
      world.plantPlot(i, cropId);
      left -= 1;
    }
  }
}

/** Pick ripe crops; with keepRipe, leave pumpkins and two ripe beds standing. */
function harvestRipe(world, keepRipe) {
  let kept = 0;
  for (let i = 0; i < world.state.plots.length; i += 1) {
    const plot = world.state.plots[i];
    if (!plot.crop) continue;
    if (plot.growth < CROPS[plot.crop].days) continue;
    if (keepRipe && plot.crop === 'pumpkin') continue;
    if (keepRipe && kept < 2) {
      kept += 1;
      continue;
    }
    world.harvestPlot(i);
  }
}

function buy(world, cropId, count) {
  for (let i = 0; i < count; i += 1) world.buySeed(cropId);
}

/**
 * One morning's routine: clear weeds and aphids, pick what's ripe (leaving a
 * couple standing when the shot wants them), restock seeds with spare coins,
 * fill empty beds in rotation, and water the thirstiest soil.
 */
function tendGarden(world, keepRipe) {
  for (let i = 0; i < world.state.plots.length; i += 1) {
    if (world.state.plots[i].weed || world.state.plots[i].pest) world.clearPlot(i);
  }
  harvestRipe(world, keepRipe);
  const day = world.state.day;
  // Restock a couple of each seed while keeping a coin reserve.
  for (const cropId of CROP_ORDER) {
    for (let n = 0; n < 2 && world.state.coins > 12; n += 1) {
      const before = world.state.coins;
      world.buySeed(cropId);
      if (world.state.coins === before) break;
    }
  }
  const rotation = day % 2 === 0
    ? ['radish', 'lettuce', 'carrot', 'tomato', 'pumpkin']
    : ['carrot', 'tomato', 'radish', 'pumpkin', 'lettuce'];
  for (const cropId of rotation) plantSome(world, cropId, 5);
  waterAll(world);
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * Cover: day 6, beds at every growth stage, can in hand over a thirsty bed.
 * Morning: day 2, first sprouts. Festival: day 13, pumpkins ripe for the
 * Festival. End: the season summary after day 14.
 */
export function stageShot(name, world) {
  world.reset();
  world.state.screen = SCREEN_PLAY;
  if (name === 'morning') {
    plantSome(world, 'radish', 6);
    plantSome(world, 'lettuce', 4);
    plantSome(world, 'carrot', 3);
    plantSome(world, 'tomato', 2);
    waterAll(world);
    world.endDay();
    waterAll(world);
    world.state.tool = 'plant';
    world.state.selectedSeed = 'carrot';
    world.state.cursor = { x: 700, y: 300 };
    return { screen: SCREEN_PLAY };
  }
  if (name === 'festival') {
    runToDay(world, 13, true);
    buy(world, 'radish', 2);
    world.state.tool = 'harvest';
    world.state.cursor = { x: 900, y: 320 };
    return { screen: SCREEN_PLAY };
  }
  if (name === 'end') {
    runToDay(world, 13, false);
    harvestRipe(world, false);
    world.endDay();
    world.endDay();
    return { screen: SCREEN_OVER };
  }
  // Cover (default): day 6 with a full, varied garden.
  runToDay(world, 6, true);
  buy(world, 'radish', 2);
  buy(world, 'carrot', 1);
  world.state.tool = 'water';
  world.state.cursor = { x: 760, y: 330 };
  return { screen: SCREEN_PLAY };
}

/** Play days 1..(target-1) with the gardener's morning routine. */
function runToDay(world, targetDay, keepRipe) {
  buy(world, 'tomato', 1);
  buy(world, 'pumpkin', 1);
  plantSome(world, 'radish', 6);
  plantSome(world, 'lettuce', 4);
  plantSome(world, 'carrot', 3);
  plantSome(world, 'tomato', 2);
  waterAll(world);
  while (world.state.day < targetDay) {
    tendGarden(world, keepRipe);
    world.endDay();
    // After the last morning's growth, water once more so the shot shows wet
    // soil — but leave splashes in the can.
    if (world.state.day === targetDay) waterAll(world, 6);
  }
}
