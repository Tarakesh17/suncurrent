// Shot director: stages a frozen cover/title/win/loss moment from a recipe, seeds wingtip trails
// or tyre smoke where the recipe calls for them, renders two frames and then raises
// window.__shotReady for the screenshot capture tool.
import * as THREE from 'three';
import { placeAircraft, syncForward } from '../aircraft/aircraft-state.js';
import { updateChaseCamera } from '../aircraft/chase-camera.js';
import { syncLaneState } from '../lanes/lane-field.js';
import { liveScore, finalizeRun } from '../missions/mission-score.js';
import { RUNWAY } from '../data/islands.js';
import { mulberry32 } from '../core/rng.js';
import { SHOT_RECIPES } from './shot-scenarios.js';

const LOSS_TIP = 'Drop below each pad\'s gold ring; ride the gold trade lanes to recover fuel.';

// Staged takeoff record for the HUD/debrief: supplied fields come from the recipe's takeoff block.
function takeoffRecord(r, delay = 1.2) {
  const t = r.takeoff || {};
  const liftoffAt = r.time - 61.2;
  return {
    grade: t.grade || 'S',
    liftoffSpeed: t.liftoffSpeed ?? 46,
    rotateSpeed: t.liftoffSpeed ?? 46,
    centerlineMax: t.centerlineMax ?? 1.1,
    positiveRateDelay: delay,
    rollDistance: t.rollDistance ?? 200,
    duration: t.duration ?? 8.8,
    z: t.z ?? -25,
    tailStrike: false,
    liftoffAt,
    positiveRateAt: liftoffAt + delay,
    score: 0,
  };
}

function applyPlane(state, spec) {
  placeAircraft(state, spec, {
    parked: false,
    fuelMax: spec.fuelMax ?? 50,
    fuelStart: spec.fuel ?? spec.fuelMax ?? 50,
    hull: spec.hull ?? 100,
    cargo: spec.cargo ?? 0,
    crosswind: 0,
  });
  state.pitch = spec.pitch ?? 0;
  state.bank = spec.bank ?? 0;
  state.speed = spec.speed ?? 64;
  state.throttle = spec.throttle ?? 0.72;
  state.topSpeed = spec.topSpeed ?? state.speed;
  state.fuel = spec.fuel ?? spec.fuelMax ?? 50;
  state.fuelMax = spec.fuelMax ?? 50;
  state.hull = spec.hull ?? 100;
  state.view = 'chase';
  syncForward(state);
}

function seedTrails(g, time, extent) {
  if (!extent) return;
  const s = g.state;
  const base = s.pos.clone();
  const f = s.forward.clone();
  const samples = 26;
  for (let i = samples; i >= 1; i -= 1) {
    s.pos.copy(base).addScaledVector(f, -(extent * i) / samples);
    g.trails.update(s, time - i * 0.05, true);
  }
  s.pos.copy(base);
  g.trails.update(s, time, true);
}

function stageCover(g, r) {
  g.time = r.time;
  g.startMission(r.mission);
  const { state, run } = g;
  applyPlane(state, r.plane);
  state.elapsed = r.elapsed;
  state.frozen = true;
  syncLaneState(state, g.world.laneField);
  state.prevLaneInside = true;
  state.prevLaneKind = 'gold';
  state.laneHold = 0.35;
  // ring progress: the earlier gates are threaded, the next one is lit
  run.rings.passed = r.passed;
  run.rings.next = r.passed;
  for (let i = 0; i < r.passed; i += 1) g.runner.gates.setPassed(i);
  run.elapsed = r.elapsed;
  run.goldTime = r.goldTime;
  run.liftTime = r.liftTime;
  run.timerRunning = true;
  run.takeoff = takeoffRecord(r);
  g.runner.refresh(run, state);
  run.message = r.message;
  run.messageTone = r.messageTone;
  run.messageUntil = g.time + r.messageFor;
  run.banner = null;
  run.liveScore = liveScore(run, state);
  g.hintTime = 0;
  updateChaseCamera(g.rig, state, 0.016, g.time, { snap: true, ...r.camera });
  seedTrails(g, g.time, r.trailExtent);
  return { showHud: true };
}

function stageTitle(g, r) {
  if (r.best) g.best.setAll(r.best);
  g.showTitle();
  if (r.selected && typeof g.title.setSelected === 'function') g.title.setSelected(r.selected);
  g.time = r.time;
  const { state } = g;
  applyPlane(state, r.plane);
  state.engineOn = true;
  syncLaneState(state, g.world.laneField);
  updateChaseCamera(g.rig, state, 0.016, g.time, { snap: true, ...r.camera });
  seedTrails(g, g.time, r.trailExtent);
  return { showHud: false };
}

function seedTyreSmoke(g) {
  const s = g.state;
  const rng = mulberry32(4242);
  const f = s.forward.clone().setY(0).normalize();
  const right = new THREE.Vector3(-f.z, 0, f.x);
  const groundY = RUNWAY.y + 0.06;
  for (const side of [-1, 1]) {
    for (let i = 0; i < 22; i += 1) {
      const t = i / 21;
      const behind = 0.15 + t * 8.2 + rng() * 0.25;
      const lateral = side * (1.38 + (rng() - 0.4) * (0.15 + t * 1.2));
      const pos = s.pos.clone().addScaledVector(f, -behind).addScaledVector(right, lateral);
      pos.y = groundY + 0.1 + t * 0.6 * (0.25 + rng() * 0.9);
      const dir = new THREE.Vector3()
        .addScaledVector(f, -(0.4 + rng() * 0.4))
        .addScaledVector(right, side * (0.1 + rng() * 0.35))
        .add(new THREE.Vector3(0, 0.25 + rng() * 0.5, 0))
        .normalize();
      g.particles.spawn(pos, {
        dir,
        speed: 0.8 + rng() * 1.2,
        life: 1.1 + rng() * 0.8,
        size: 0.16 + t * 0.3 + rng() * 0.12,
        gravity: 0.3,
        drag: 2.0,
        color: i % 3 === 0 ? 0xf8fbfc : i % 3 === 1 ? 0xeaf0f2 : 0xdde6ea,
      });
    }
  }
  g.particles.update(0.0001);
}

function stageWin(g, r) {
  g.time = r.time;
  g.startMission(r.mission);
  const { state, run } = g;
  applyPlane(state, r.plane);
  state.elapsed = r.elapsed;
  state.frozen = true;
  state.crosswind = 3.2;
  state.grounded = true;
  state.status = 'flying';
  state.landedAt = r.touchdown.time;
  syncLaneState(state, g.world.laneField);
  // the approach corridor is switched off once the wheels are down
  g.runner.approach.setVisible(false);
  run.landing.touch = { ...r.touchdown };
  run.landing.phase = 'rollout';
  run.elapsed = r.elapsed;
  run.goldTime = 0;
  run.liftTime = 0;
  run.takeoff = takeoffRecord(r);
  run.phase = 'won';
  run.outcome = 'won';
  run.finishedAt = r.time;
  run.message = '';
  finalizeRun(run, state);
  run.liveScore = run.score;
  g.best.record(run.id, run.score, run.grade);
  updateChaseCamera(g.rig, state, 0.016, g.time, { snap: true, forceChase: true, ...r.camera });
  seedTyreSmoke(g);
  seedTrails(g, g.time, r.trailExtent);
  g.showDebrief();
  return { showHud: false };
}

function stageLoss(g, r) {
  g.time = r.time;
  g.startMission(r.mission);
  const { state, run } = g;
  applyPlane(state, r.plane);
  state.cargo = 3;
  state.cargoMax = 4;
  state.engineOn = false;
  state.elapsed = r.elapsed;
  state.frozen = true;
  syncLaneState(state, g.world.laneField);
  for (let i = 0; i < r.delivered; i += 1) run.pads.delivered[i] = true;
  run.pads.count = r.delivered;
  run.pads.next = r.delivered < 4 ? r.delivered : -1;
  g.runner.beacons.setModes(run.pads.delivered, run.pads.next);
  g.aircraft.setCargo(state.cargo);
  run.elapsed = r.elapsed;
  run.takeoff = takeoffRecord(r, 2.0);
  g.runner.finishLoss(run, state, g.time, {
    title: 'Tank ran dry',
    cause: 'The engine coughed out over Palmwick with three mail crates still aboard.',
    tip: LOSS_TIP,
  });
  updateChaseCamera(g.rig, state, 0.016, g.time, { snap: true, forceChase: true, ...r.camera });
  seedTrails(g, g.time, r.trailExtent);
  g.showDebrief();
  return { showHud: false };
}

export function runShot(g, mode) {
  const recipe = SHOT_RECIPES[mode];
  if (!recipe) throw new Error(`Unknown shot mode: ${mode}`);
  g.frozen = true;
  // compile every material up front (counts inside page load, before the capture tool's ready wait)
  g.renderer.compile(g.scene, g.camera);
  let opts;
  if (mode === 'cover') opts = stageCover(g, recipe);
  else if (mode === 'title') opts = stageTitle(g, recipe);
  else if (mode === 'win') opts = stageWin(g, recipe);
  else opts = stageLoss(g, recipe);

  const pinned = recipe.time;
  g.time = pinned;
  let frames = 0;
  const tick = () => {
    g.time = pinned;
    g.renderNow(0, pinned, opts);
    frames += 1;
    if (frames >= 2) {
      window.__shotReady = true;
      return;
    }
    requestAnimationFrame(tick);
  };
  g.renderNow(0, pinned, opts);
  requestAnimationFrame(tick);
}
