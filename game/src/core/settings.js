// Tuning constants for the whole game: flight feel, fuel, damage, camera and shot staging.
export const HUD_W = 1280;
export const HUD_H = 720;

export const SETTINGS = {
  defaultSeed: 7,
  fov: 62,
  fogColor: 0xcfeef5,
  fogNear: 1200,
  fogFar: 7600,
  camera: {
    chaseBack: 13.5, chaseUp: 3.6, chaseAhead: 34, lookUp: 2.2, posDamp: 4.6, lookDamp: 6.5,
    chaseRoll: 0.6, cockpitRoll: 0.9, rollDamp: 7.5, rollRelease: 16,
  },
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
    maxBank: 1.08,
    rollIn: 7.5,
    rollOut: 7.0,
    pitchRate: 1.02,
    yawRate: 0.3,
    autoTurn: 3.6,
    pitchDamp: 2.2,
    minSpeed: 18,
    groundClear: 1.75,
    takeoffThrust: 6.4,        // m/s^2 at throttle 1, engine on, ground
    takeoffRollDrag: 0.9,      // constant rolling friction
    takeoffRollSpeedDrag: 0.014, // per m/s
    brakeDecel: 4.2,           // B held, ground
    idleDrag: 1.2,             // (1 - throttle) * idleDrag
    vr: 45,                    // liftoff/rotate speed (HUD kt == world m/s)
    rotatePitch: 0.10,         // rad, liftoff pitch gate
    groundPitchMax: 0.26,      // rad hard clamp on ground
    tailStrikePitch: 0.24,     // rad, hull-cost guard below Vr
    groundPitchRate: 0.42,     // rad/s with W held on ground
    groundSteerRate: 0.55,     // rad/s yaw authority at full speed
    groundCrosswind: 0.12,     // lateral drift factor during takeoff (rollout keeps 0.22)
    liftoffPitch: 0.12,        // rad set at liftoff
    liftoffPitchVel: 0.18,     // rad/s initial pitch rate
    positiveRateVs: 1.5,       // m/s threshold for POSITIVE RATE
    flapStall: [1.0, 0.94, 0.88],      // stall-speed multiplier UP / TO / LAND
    flapDrag: [0, 0.00018, 0.00042],   // quadratic drag coefficient added
    airbrakeFlat: 4.5,         // m/s^2 flat drag while airborne
    airbrakeDrag: 0.0009,      // quadratic drag coefficient added
  },
  fuel: {
    base: 0.238,
    throttle: 0.5,
    boost: 0.78,
    perCrate: 0.032,
    goldRefund: 0.22,
    headPenalty: 0.6,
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
