// Staging recipes for the four submission screenshots. The director turns each recipe into a frozen,
// deterministic moment of the real game (same HUD, world and physics data as live play).
// cover = Ring Run mid-sortie over Halcyon Atoll on the gold trade lane; title = low hero chase;
// win = Crosswind Landing complete on runway 18; loss = Courier Run out of fuel over Palmwick.
export const SHOT_SEEDS = { cover: 7, title: 7, win: 7, loss: 7 };
export const SHOT_CLOCK = 96.0;

export const COVER_RECIPE = {
  mission: 'rings',
  time: 96.4,
  plane: {
    x: 680, y: 143, z: 1110, heading: 231.1, pitch: 0.02, bank: 0.12,
    speed: 96, throttle: 0.82, fuel: 20, fuelMax: 28, hull: 90, topSpeed: 118,
  },
  elapsed: 49.4,
  takeoff: { grade: 'S', liftoffSpeed: 46, centerlineMax: 1.1 },
  goldTime: 15.0,
  liftTime: 2.0,
  passed: 7,
  message: 'GOLD TRADE — Halcyon Trade: surge + fuel refill',
  messageTone: 'gold',
  messageFor: 4.5,
  camera: { side: 2.2, back: 18.5, up: 6.4, ahead: 56, lookUp: -9.5 },
  trailExtent: 10,
};

export const TITLE_RECIPE = {
  time: 96.0,
  // A mid-campaign board: five contracts cleared with medals, Island Hop unlocked and selected, Free Flight always open.
  best: {
    rings: { score: 3120, grade: 'S' },
    courier: { score: 2648, grade: 'A' },
    landing: { score: 3271, grade: 'S' },
    'dawn-post': { score: 2510, grade: 'A' },
    'squall-line': { score: 2680, grade: 'S' },
  },
  selected: 'island-hop',
  takeoff: { grade: 'S', liftoffSpeed: 46, centerlineMax: 1.1 },
  plane: {
    x: 360, y: 130, z: 560, heading: 318, pitch: 0.055, bank: 0.3,
    speed: 80, throttle: 0.74, fuel: 40, fuelMax: 50, hull: 100,
  },
  camera: { side: -15, back: 26, up: -9, ahead: 34, lookUp: -3 },
  trailExtent: 0,
};

export const WIN_RECIPE = {
  mission: 'landing',
  time: 118.0,
  plane: {
    x: 40, y: 47.84, z: 205, heading: 180, pitch: 0.03, bank: 0,
    speed: 52, throttle: 0.12, fuel: 32, fuelMax: 50, hull: 100, topSpeed: 104,
  },
  elapsed: 38.4,
  takeoff: { grade: 'S', liftoffSpeed: 46, centerlineMax: 1.1 },
  touchdown: {
    sink: 1.2, bankDeg: 2.2, quality: 'Butter', centerOffset: 2.4,
    z: 188, x: 42.4, score: 1204, time: 36.6,
  },
  camera: { side: 10.5, back: 19.5, up: 4.0, ahead: 32, lookUp: 3.6 },
  trailExtent: 0,
};

export const LOSS_RECIPE = {
  mission: 'courier',
  time: 104.0,
  plane: {
    x: 1620, y: 126, z: 180, heading: 235, pitch: -0.04, bank: 0.22,
    speed: 62, throttle: 0.35, fuel: 0, fuelMax: 56, hull: 82, topSpeed: 109,
  },
  elapsed: 96.4,
  takeoff: { grade: 'A', liftoffSpeed: 47, centerlineMax: 2.4 },
  delivered: 1,
  camera: { side: 11.5, back: 20, up: 4.6, ahead: 36, lookUp: 2.2 },
  trailExtent: 0,
};

export const SHOT_RECIPES = {
  cover: COVER_RECIPE,
  title: TITLE_RECIPE,
  win: WIN_RECIPE,
  loss: LOSS_RECIPE,
};
