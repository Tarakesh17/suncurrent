// Tuning constants for the whole game: flight feel, fuel, damage, camera and shot staging.
export const HUD_W = 1280;
export const HUD_H = 720;

export const SETTINGS = {
  defaultSeed: 7,
  fov: 62,
  fogColor: 0xcfeef5,
  fogNear: 1200,
  fogFar: 7600,
  camera: { chaseBack: 13.5, chaseUp: 3.6, chaseAhead: 34, lookUp: 2.2, posDamp: 4.6, lookDamp: 6.5 },
  flight: {
    maxThrottle: 1,
    thrust: 18.5,
    boost: 10.5,
    drag: 0.00162,
    gravity: 9.81,
    stallSpeed: 34,
    softStallSpeed: 46,
    maxSpeed: 146,
    overspeed: 136,
    rollRate: 2.35,
    pitchRate: 1.02,
    yawRate: 0.52,
    autoTurn: 1.18,
    rollDamp: 2.6,
    pitchDamp: 2.2,
    yawDamp: 2.4,
    minSpeed: 18,
    groundClear: 1.75,
  },
  fuel: {
    base: 0.238,
    throttle: 0.5,
    boost: 0.78,
    perCrate: 0.032,
    goldRefund: 0.22,
    headPenalty: 0.6,
  },
  hull: {
    landingHard: 5.2,
    landingFatal: 9.6,
    scrape: 9,
    overspeed: 0.11,
    reef: 26,
  },
  cameraViews: ['chase', 'cockpit'],
};

export const MISSION_KEYS = ['rings', 'courier', 'landing'];
export const SHOT_IDS = ['cover', 'title', 'win', 'loss'];

// URL options: ?seed=N picks the procedural world dressing, ?shot=cover|title|win|loss stages a shot.
export function readQuery(search = window.location.search) {
  let p;
  try { p = new URLSearchParams(search); } catch { p = new URLSearchParams(''); }
  const sRaw = p.get('seed');
  const sNum = sRaw !== null && sRaw.trim() !== '' ? Number(sRaw) : NaN;
  const seed = Number.isFinite(sNum) ? ((Math.floor(sNum) % 100000) + 100000) % 100000 : SETTINGS.defaultSeed;
  const shotRaw = p.get('shot');
  const shot = SHOT_IDS.includes(shotRaw) ? shotRaw : null;
  return { seed, shot };
}
export const FIT_W = 1280;
export const FIT_H = 720;
