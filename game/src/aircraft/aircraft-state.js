// Mutable flight state for the Kestrel K-7 plus placement helpers used by missions and staged shots.
import * as THREE from 'three';

export function createAircraftState() {
  return {
    pos: new THREE.Vector3(60, 112, 640),
    forward: new THREE.Vector3(0, 0, -1),
    heading: 345,
    pitch: 0,
    pitchVel: 0,
    bank: 0,
    speed: 64,
    throttle: 0.72,
    boost: false,
    gustY: 0,
    verticalSpeed: 0,
    fuel: 50,
    fuelMax: 50,
    hull: 100,
    cargo: 0,
    cargoMax: 0,
    grounded: false,
    engineOn: true,
    stalled: false,
    overspeed: false,
    status: 'flying',
    crashReason: '',
    touchdown: null,
    crosswind: 0,
    topSpeed: 0,
    distanceFlown: 0,
    lane: { kind: 'none', name: '', inside: false, influence: 0, dist: Infinity, laneId: '' },
    prevLaneInside: false,
    prevLaneKind: 'none',
    laneHold: 0,
    elapsed: 0,
    view: 'chase',
    landedAt: 0,
    touchdownScore: 0,
    finishedAt: 0,
  };
}

export function placeAircraft(state, spec, cfg = {}) {
  state.pos.set(spec.x, spec.y, spec.z);
  state.heading = spec.heading ?? 0;
  state.pitch = spec.pitch ?? 0;
  state.pitchVel = 0;
  state.bank = spec.bank ?? 0;
  state.speed = spec.speed ?? 64;
  state.throttle = spec.throttle ?? 0.72;
  state.boost = false;
  state.gustY = spec.gustY ?? 0;
  state.verticalSpeed = 0;
  state.fuelMax = cfg.fuelMax ?? 50;
  state.fuel = cfg.fuelStart ?? state.fuelMax;
  state.hull = cfg.hull ?? 100;
  state.cargo = cfg.cargo ?? 0;
  state.cargoMax = cfg.cargo ?? 0;
  state.grounded = false;
  state.engineOn = true;
  state.stalled = false;
  state.overspeed = false;
  state.status = 'flying';
  state.crashReason = '';
  state.touchdown = null;
  state.crosswind = cfg.crosswind ?? 0;
  state.topSpeed = state.speed;
  state.distanceFlown = 0;
  state.lane = { kind: 'none', name: '', inside: false, influence: 0, dist: Infinity, laneId: '' };
  state.prevLaneInside = false;
  state.prevLaneKind = 'none';
  state.laneHold = 0;
  state.elapsed = 0;
  state.landedAt = 0;
  state.touchdownScore = 0;
  state.finishedAt = 0;
  state.view = 'chase';
  state.forward.set(Math.sin(state.heading * Math.PI / 180), 0, -Math.cos(state.heading * Math.PI / 180));
}

export function aircraftQuaternion(state, out = new THREE.Quaternion()) {
  const h = state.heading * Math.PI / 180;
  const e = new THREE.Euler(state.pitch, -h, -state.bank, 'YXZ');
  return out.setFromEuler(e);
}

export function syncForward(state) {
  const h = state.heading * Math.PI / 180;
  const p = state.pitch;
  state.forward.set(Math.cos(p) * Math.sin(h), Math.sin(p), -Math.cos(p) * Math.cos(h));
  return state.forward;
}
