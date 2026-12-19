// Chase and cockpit cameras: stable smoothed follow, subtle bank roll, side framing for title/debrief shots.
import * as THREE from 'three';
import { clamp, damp } from '../core/math-helpers.js';
import { SETTINGS } from '../core/settings.js';
import { groundHeight } from '../world/terrain-height.js';

const UP = new THREE.Vector3(0, 1, 0);
const CAM = SETTINGS.camera;

export function createCameraRig(camera) {
  return {
    camera,
    pos: new THREE.Vector3(60, 116, 656),
    look: new THREE.Vector3(60, 112, 600),
    roll: 0,
    shake: 0,
    fov: SETTINGS.fov,
    mode: 'chase',
  };
}

export function placeChaseCamera(rig, state, opts = {}) {
  const side = opts.side ?? 0;
  const back = opts.back ?? CAM.chaseBack;
  const upH = opts.up ?? CAM.chaseUp;
  const ahead = opts.ahead ?? CAM.chaseAhead;
  const fwd = state.forward;
  const right = new THREE.Vector3().crossVectors(fwd, UP).normalize();
  rig.pos.copy(state.pos).addScaledVector(fwd, -back).addScaledVector(UP, upH).addScaledVector(right, side);
  rig.look.copy(state.pos).addScaledVector(fwd, ahead).addScaledVector(UP, (opts.lookUp ?? CAM.lookUp)).addScaledVector(right, side);
  rig.shake = 0;
  rig.roll = state.bank * CAM.chaseRoll;
  applyCamera(rig, state, opts);
}

export function updateChaseCamera(rig, state, dt, time, opts = {}) {
  const camera = rig.camera;
  const fwd = state.forward;
  const right = new THREE.Vector3().crossVectors(fwd, UP);
  if (right.lengthSq() < 1e-5) right.set(1, 0, 0);
  right.normalize();
  const side = opts.side ?? 0;
  const back = opts.back ?? CAM.chaseBack;
  const upH = opts.up ?? CAM.chaseUp;
  const ahead = opts.ahead ?? CAM.chaseAhead;

  const cockpit = state.view === 'cockpit' && !opts.forceChase;
  if (cockpit) {
    const wantFov = 72;
    if (rig.fov !== wantFov) { rig.fov = wantFov; camera.fov = wantFov; camera.updateProjectionMatrix(); }
    rig.pos.copy(state.pos).addScaledVector(UP, 0.98).addScaledVector(fwd, 0.25);
    rig.look.copy(state.pos).addScaledVector(fwd, 60).addScaledVector(UP, 1.2);
    const cockpitRollTarget = state.bank * CAM.cockpitRoll;
    const cockpitRollRate = Math.abs(cockpitRollTarget) < Math.abs(rig.roll) ? CAM.rollRelease : CAM.rollDamp;
    rig.roll = damp(rig.roll, cockpitRollTarget, cockpitRollRate, dt);
    applyCamera(rig, state, { ...opts, cockpit: true });
    return;
  }

  if (rig.fov !== SETTINGS.fov) { rig.fov = SETTINGS.fov; camera.fov = SETTINGS.fov; camera.updateProjectionMatrix(); }

  const bob = Math.sin(time * 1.7) * 0.12 * (state.grounded ? 0 : 1);
  const boostShake = state.boost ? 0.09 : 0;
  const wantPos = new THREE.Vector3()
    .copy(state.pos)
    .addScaledVector(fwd, -back)
    .addScaledVector(UP, upH + bob + (Math.sin(time * 31) * boostShake))
    .addScaledVector(right, side);
  const floor = effectiveGround(state.pos.x, state.pos.z) + 2.4;
  if (wantPos.y < floor) wantPos.y = floor;
  const wantLook = new THREE.Vector3()
    .copy(state.pos)
    .addScaledVector(fwd, ahead)
    .addScaledVector(UP, opts.lookUp ?? CAM.lookUp)
    .addScaledVector(right, side);

  const snap = opts.snap;
  if (snap) {
    rig.pos.copy(wantPos);
    rig.look.copy(wantLook);
    if (wantPos.y < floor) rig.pos.y = floor;
  } else {
    const kp = 1 - Math.exp(-CAM.posDamp * dt);
    const kl = 1 - Math.exp(-CAM.lookDamp * dt);
    rig.pos.lerp(wantPos, kp);
    rig.look.lerp(wantLook, kl);
    if (rig.pos.y < floor) rig.pos.y = floor;
  }
  const rollTarget = state.bank * CAM.chaseRoll + (state.boost ? Math.sin(time * 19) * 0.012 : 0);
  const rollRate = Math.abs(rollTarget) < Math.abs(rig.roll) ? CAM.rollRelease : CAM.rollDamp;
  rig.roll = damp(rig.roll, rollTarget, rollRate, dt);
  applyCamera(rig, state, opts);
}

function effectiveGround(x, z) {
  return Math.max(groundHeight(x, z), 0);
}

function applyCamera(rig, state, opts = {}) {
  const camera = rig.camera;
  camera.position.copy(rig.pos);
  camera.up.copy(UP);
  if (Math.abs(rig.roll) > 0.0005) {
    camera.up.applyAxisAngle(state.forward, rig.roll).normalize();
  }
  if (Math.abs(rig.look.x - rig.pos.x) + Math.abs(rig.look.z - rig.pos.z) + Math.abs(rig.look.y - rig.pos.y) > 0.001) {
    camera.lookAt(rig.look);
  }
  camera.updateMatrixWorld();
}

export function cameraSideAmount(rig) {
  return clamp(rig.roll, -1, 1);
}
