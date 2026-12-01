// Sunpatch Allotment — configuration: canvas size, layout, crops, season.
// One job: every number the game tunes lives here, nowhere else.

export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;

export const SEASON_NAME = 'Spring';
export const SEASON_DAYS = 14;
export const FESTIVAL_DAY = 14;
export const FESTIVAL_BONUS = 0.25;
export const SEASON_STAR_BONUS = 15;
export const SEASON_STAR_LATE_DAY = 12;

export const CAN_CAPACITY = 10;
export const START_COINS = 40;
export const MAX_MOISTURE = 3;

// Layout: header, season calendar strip, sidebar, beds, tool bar.
export const HEADER = { x: 0, y: 0, w: 1280, h: 56 };
export const CALENDAR = { x: 0, y: 56, w: 1280, h: 40 };
export const SIDEBAR = { x: 0, y: 96, w: 236, h: 564 };
export const BEDS = { x: 248, y: 104, w: 1020, h: 540 };
export const TOOLBAR = { x: 0, y: 660, w: 1280, h: 60 };
export const BED_COLS = 6;
export const BED_ROWS = 4;
export const PLOT_GAP = 10;

// Crops: cheap/fast vs slow/valuable vs the late-season star. days is how many
// watered mornings a seed needs before it is ready to pick.
export const CROPS = {
  radish: {
    id: 'radish', name: 'Ruby Radish', emoji: '🌱', ripeEmoji: '🔴',
    cost: 2, days: 2, sell: 6, blurb: 'Fast & cheap',
    leaf: '#3f9e4d', ripe: '#d9393e', soil: '#7a4a2b',
  },
  lettuce: {
    id: 'lettuce', name: 'Butter Lettuce', emoji: '🥬', ripeEmoji: '🥬',
    cost: 3, days: 3, sell: 10, blurb: 'Steady green',
    leaf: '#57b25e', ripe: '#8ed081', soil: '#7a4a2b',
  },
  carrot: {
    id: 'carrot', name: 'Sun Carrot', emoji: '🥕', ripeEmoji: '🥕',
    cost: 4, days: 4, sell: 16, blurb: 'Sweet & deep',
    leaf: '#2f8f3a', ripe: '#f07f13', soil: '#7a4a2b',
  },
  tomato: {
    id: 'tomato', name: 'Lantern Tomato', emoji: '🍅', ripeEmoji: '🍅',
    cost: 6, days: 6, sell: 30, blurb: 'Slow, rich vine',
    leaf: '#2e7d32', ripe: '#e23b2e', soil: '#7a4a2b',
  },
  pumpkin: {
    id: 'pumpkin', name: 'Moon Pumpkin', emoji: '🎃', ripeEmoji: '🎃',
    cost: 8, days: 8, sell: 55, blurb: 'Season star: +15 late',
    leaf: '#1f7a2e', ripe: '#f08c0a', soil: '#7a4a2b',
  },
};

export const CROP_ORDER = ['radish', 'lettuce', 'carrot', 'tomato', 'pumpkin'];

export const TOOLS = {
  plant: { id: 'plant', name: 'Plant', emoji: '🌱', key: '1' },
  water: { id: 'water', name: 'Water can', emoji: '💧', key: '2' },
  harvest: { id: 'harvest', name: 'Harvest', emoji: '🧺', key: '3' },
  weed: { id: 'weed', name: 'Weed & pests', emoji: '🌿', key: '4' },
};

export const TOOL_ORDER = ['plant', 'water', 'harvest', 'weed'];

export const START_SEEDS = { radish: 3, lettuce: 2, carrot: 1, tomato: 0, pumpkin: 0 };

export const PALETTE = {
  sky: '#bfe3c0',
  grass: '#8fbf6f',
  grassDark: '#7cab5e',
  header: '#fff8e7',
  headerLine: '#e0cfa8',
  ink: '#2c3a24',
  inkSoft: '#5a6b4d',
  soilDry: '#b98a5a',
  soilWet: '#7a4a2b',
  soilEdge: '#6b4423',
  bedWood: '#a9713f',
  card: '#fffdf4',
  cardLine: '#d8c9a3',
  accent: '#e07b39',
  accentDark: '#b85c22',
  gold: '#f2b705',
  water: '#3fa7d6',
  danger: '#c0392b',
};
