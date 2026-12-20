// Arcade flight model: coordinated turns, stall, throttle/cargo thrust, fuel burn and wind-lane forces.
import { SETTINGS } from '../core/settings.js';
import { clamp, damp, DEG } from '../core/math-helpers.js';
import { sampleLaneField, laneForces } from '../lanes/lane-field.js';

const FL = SETTINGS.flight;
const FU = SETTINGS.fuel;

export function stepFlight(state, ctrl, dt, ctx) {
  const events = [];
  if (state.status === 'crashed' || state.status === 'stopped' || state.status === 'done' || state.frozen) {
    return events;
  }
  state.elapsed += dt;
  const throttleInput = (ctrl.throttleUp ? 1 : 0) - (ctrl.throttleDown ? 1 : 0);
  state.throttle = clamp(state.throttle + throttleInput * 0.62 * dt, 0, 1);
  state.boost = !!ctrl.boost && state.fuel > 0 && state.engineOn && !state.grounded;

  if (state.grounded) {
    stepRollout(state, ctrl, dt, ctx, events);
    return events;
  }

  // --- attitude ---
  const speedAuth = clamp((state.speed - 8) / 62, 0.38, 1.06);
  // damped target-bank law: stick commands a bank angle, release rolls back to level
  state.bank = clamp(damp(state.bank, ctrl.roll * FL.maxBank, ctrl.roll !== 0 ? FL.rollIn : FL.rollOut, dt), -FL.maxBank, FL.maxBank);

  const wantPitchVel = ctrl.pitch * FL.pitchRate * speedAuth - state.pitch * 0.42;
  state.pitchVel = damp(state.pitchVel, wantPitchVel, 6.0, dt);
  state.pitch += state.pitchVel * dt;

  // stall: nose falls when airspeed drops under stallSpeed
  state.stalled = state.speed < FL.stallSpeed;
  if (state.stalled) {
    const deficit = clamp((FL.stallSpeed - state.speed) / FL.stallSpeed, 0, 1);
    state.pitch -= deficit * 0.85 * dt;
  }
  state.pitch = clamp(state.pitch, -0.95, 0.9);

  // --- heading: banked coordinated turn + rudder ---
  const bankClamped = clamp(state.bank, -FL.maxBank, FL.maxBank);
  const turnRate = (Math.tan(bankClamped) * FL.gravity) / Math.max(state.speed, 52) * FL.autoTurn;
  const rudderRate = ctrl.yaw * FL.yawRate * clamp(state.speed / 55, 0.35, 1);
  state.heading = (state.heading + (turnRate + rudderRate) / DEG * dt + 360) % 360;

  // --- lane sampling and forces ---
  const sample = sampleLaneField(ctx.laneField, state.pos);
  const forces = laneForces(sample);
  const windScale = Number.isFinite(ctx && ctx.windScale) ? ctx.windScale : 1;
  if (windScale !== 1) {
    forces.forward *= windScale;
    forces.gustTarget *= windScale;
    forces.fuelRate *= windScale;
  }
  const lane = sample.lane;
  state.lane = {
    kind: lane ? sample.kind : 'none',
    name: lane ? lane.name : '',
    inside: !!sample.inside,
    influence: sample.influence,
    dist: sample.dist,
    laneId: lane ? lane.id : '',
    radius: lane ? lane.radius : 0,
    strength: lane ? lane.strength : 0,
    cx: sample.cx,
    cy: sample.cy,
    cz: sample.cz,
  };
  if (sample.inside && (!state.prevLaneInside || state.prevLaneKind !== sample.kind)) {
    events.push({ type: 'laneEnter', kind: sample.kind, name: lane.name });
  } else if (!sample.inside && state.prevLaneInside && state.laneHold <= 0) {
    events.push({ type: 'laneExit', kind: state.prevLaneKind });
  }
  state.laneHold = sample.inside ? 0.35 : Math.max(0, state.laneHold - dt);
  state.prevLaneInside = !!sample.inside;
  state.prevLaneKind = lane ? sample.kind : 'none';

  // --- forward dynamics ---
  state.forward.set(
    Math.cos(state.pitch) * Math.sin(state.heading * DEG),
    Math.sin(state.pitch),
    -Math.cos(state.pitch) * Math.cos(state.heading * DEG),
  );
  state.gustY = damp(state.gustY, forces.gustTarget, 2.4, dt);

  const cargoFactor = 1 - state.cargo * 0.055;
  state.engineOn = state.fuel > 0;
  const thrust = state.engineOn ? (state.throttle * FL.thrust + (state.boost ? FL.boost : 0)) * cargoFactor : 0;
  const drag = FL.drag * state.speed * state.speed + state.cargo * 0.2;
  const gravityAlong = FL.gravity * Math.sin(state.pitch) * 1.08;
  const accel = thrust - drag - gravityAlong + forces.forward;
  state.speed = clamp(state.speed + accel * dt, 16, FL.maxSpeed);
  if (state.speed > FL.overspeed) {
    const was = state.overspeed;
    state.overspeed = true;
    if (!was) events.push({ type: 'overspeed' });
  } else {
    state.overspeed = false;
  }

  // --- fuel ---
  const burn = FU.base + state.throttle * FU.throttle + (state.boost ? FU.boost : 0) + state.cargo * FU.perCrate;
  const netBurn = burn + forces.fuelRate + (state.overspeed ? 0.22 : 0);
  const before = state.fuel;
  state.fuel = clamp(state.fuel - netBurn * dt, 0, state.fuelMax);
  if (before > 0 && state.fuel <= 0) {
    events.push({ type: 'fuelOut' });
  }
  if (state.fuel > 0 && state.fuel < state.fuelMax * 0.22 && before >= state.fuelMax * 0.22) {
    events.push({ type: 'fuelLow' });
  }

  // --- integrate position ---
  state.pos.addScaledVector(state.forward, state.speed * dt);
  state.pos.y += state.gustY * dt;
  if (state.crosswind) state.pos.x += state.crosswind * dt;
  state.verticalSpeed = state.forward.y * state.speed + state.gustY;
  state.distanceFlown += state.speed * dt;
  if (state.speed > state.topSpeed) state.topSpeed = state.speed;

  // soft world bounds so nobody flies to the edge of the sea plane
  const bound = 3600;
  if (Math.abs(state.pos.x) > bound || Math.abs(state.pos.z) > bound || state.pos.y > 1500) {
    const k = 1 - 0.85 * dt;
    state.pos.x = clamp(state.pos.x, -bound, bound);
    state.pos.z = clamp(state.pos.z, -bound, bound);
    if (state.pos.y > 1500) { state.pos.y = 1500; state.pitch = Math.min(state.pitch, 0); }
    state.speed *= k;
  }
  return events;
}

function stepRollout(state, ctrl, dt, ctx, events) {
  state.throttle = clamp(state.throttle + ((ctrl.throttleUp ? 1 : 0) - (ctrl.throttleDown ? 1 : 0)) * 0.5 * dt, 0, 0.55);
  const steer = ctrl.yaw + (ctrl.roll || 0) * 0.5;
  const authority = clamp(state.speed / 26, 0.18, 1);
  state.heading = (state.heading + steer * 0.62 * authority / DEG * dt + 360) % 360;
  state.bank = damp(state.bank, 0, 8, dt);
  state.pitch = damp(state.pitch, 0.02, 6, dt);
  state.gustY = 0;
  const brake = (!ctrl.pitch || ctrl.pitch < 0) ? 2.6 : 0;
  const decel = 3.4 + state.speed * 0.19 + brake + (1 - state.throttle) * 1.2;
  const accel = state.engineOn ? state.throttle * 5.5 : 0;
  state.speed = Math.max(0, state.speed + (accel - decel) * dt);
  const rad = state.heading * DEG;
  state.forward.set(Math.sin(rad), 0, -Math.cos(rad));
  state.pos.addScaledVector(state.forward, state.speed * dt);
  if (state.crosswind) state.pos.x += state.crosswind * 0.22 * dt;
  state.pos.y = ctx.runwayY + 1.56;
  state.verticalSpeed = 0;
  state.topSpeed = Math.max(state.topSpeed, state.speed);

  const fuelUse = 0.03 * dt + (state.throttle > 0.1 ? state.throttle * 0.08 * dt : 0);
  state.fuel = clamp(state.fuel - fuelUse, 0, state.fuelMax);

  if (state.landedAt === 0) state.landedAt = state.elapsed;
  if (state.speed < 3.2) {
    state.speed = 0;
    state.status = 'stopped';
    events.push({ type: 'stopped' });
    return;
  }
  if (Math.abs(state.pos.x - ctx.runwayX) > ctx.runwayHalfW - 1.4 || state.pos.z < ctx.runwayStartZ - 4 || state.pos.z > ctx.runwayEndZ + 12) {
    state.status = 'crashed';
    events.push({ type: 'crash', reason: 'Rolled off the runway edge', at: state.pos.clone() });
  }
}
