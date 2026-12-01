// Boot and the one loop: input is read every click and keypress, the world
// changes only when the player acts or ends the day, and the renderer paints
// what is there. The game moves between three screens: title, play and the
// season summary. ?seed=N fixes the weeds and pests. ?shot=cover|morning|
// festival|end (with &seed=N) stages that scene instead of running the loop,
// paints it twice and sets window.__shotReady for a screenshot.

import { createRandom } from './random.js';
import { createWorld, EVENT_SEASON_OVER } from './world.js';
import { ACTION_END_DAY, ACTION_RESTART, ACTION_START, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();
// Debug handle for automated play-testing (read-only state inspection).
window.__sunpatch = world;

function announce(message) {
  status.textContent = message;
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, world);
  const state = world.state;

  function startGame() {
    audio.unlock();
    world.reset();
    state.screen = SCREEN_PLAY;
    announce('Playing. Plant seeds, water them, and pick what ripens.');
  }

  function restartGame() {
    audio.unlock();
    world.reset();
    state.screen = SCREEN_PLAY;
    announce('A new season begins. Plant seeds, water them, and pick what ripens.');
  }

  function applyClicks() {
    const clicks = input.takeClicks();
    if (clicks.tool) {
      state.tool = clicks.tool;
      state.message = `${clicks.tool === 'plant' ? 'Pick a seed, then click a bed.' : clicks.tool === 'water' ? 'Watering can in hand — click a bed to water it.' : clicks.tool === 'harvest' ? 'Harvest basket ready — click a ripe crop.' : 'Weed puller ready — click a weed or aphids.'}`;
      return;
    }
    if (clicks.seed) {
      state.selectedSeed = clicks.seed;
      state.tool = 'plant';
      state.message = `${clicks.seed} seeds selected — click an empty bed to plant.`;
      return;
    }
    if (clicks.buy) {
      const result = world.buySeed(clicks.buy);
      if (!result.ok) state.message = result.message;
      if (result.sound) audio.play(result.sound);
      return;
    }
    if (clicks.endDay) {
      endDay();
      return;
    }
    if (clicks.plot >= 0) {
      const result = world.applyTool(clicks.plot);
      if (!result.ok) state.message = result.message;
      if (result.sound) audio.play(result.sound);
    }
  }

  function endDay() {
    const result = world.endDay();
    if (!result.ok) return;
    if (result.sound) audio.play(result.sound);
    if (result.event === EVENT_SEASON_OVER) {
      announce(`Season over. ${state.totalHarvested} crops picked, ${state.totalEarned} coins earned.`);
    } else {
      announce(state.message);
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_START) startGame();
    else if (actions & ACTION_RESTART) restartGame();
    else if (actions & ACTION_END_DAY) endDay();
  }

  function frame() {
    requestAnimationFrame(frame);
    handleActions();
    applyClicks();
    renderer.draw(state, state.screen);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) announce('Paused — the garden waits for you.');
  });

  announce('Sunpatch Allotment. Click or press Space to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
