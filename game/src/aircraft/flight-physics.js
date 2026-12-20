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

  const flapEdge = !!ctrl.flaps;
  if (flapEdge && !state.flapLatch) {
    state.flaps = (state.flaps + 1) % 3;
    events.push({ type: 'flaps', index: state.flaps, label: ['UP', 'TO', 'LAND'][state.flaps] });
  }
  state.flapLatch = flapEdge;
  state.airbrake = !!ctrl.airbrake && !state.grounded;
  const airbrakeWas = state.airbrakePrev === true;
  if (state.airbrake !== airbrakeWas) events.push({ type: 'airbrake', on: state.airbrake });
  state.airbrakePrev = state.airbrake;
  // wheel-brake state is ground-only (HUD reads it; airborne physics never brakes)
  state.brake = !!ctrl.brake && state.grounded;
  state.boost = !!ctrl.boost && state.fuel > 0 && state.engineOn && !state.grounded && !state.airbrake;

  if (state.grounded) {
    if (state.status === 'parked' || state.status === 'takeoff') stepTakeoff(state, ctrl, dt, ctx, events);
    else stepLandingRollout(state, ctrl, dt, ctx, events);
    return events;
  }

  // --- attitude ---
  const speedAuth = clamp((state.speed - 8) / 62, 0.38, 1.06);
  // damped target-bank law: stick commands a bank angle, release rolls back to level
  state.bank = clamp(damp(state.bank, ctrl.roll * FL.maxBank, ctrl.roll !== 0 ? FL.rollIn : FL.rollOut, dt), -FL.maxBank, FL.maxBank);

  const wantPitchVel = ctrl.pitch * FL.pitchRate * speedAuth - state.pitch * 0.42;
  state.pitchVel = damp(state.pitchVel, wantPitchVel, 6.0, dt);
  state.pitch += state.pitchVel * dt;

  // stall: nose falls when airspeed drops under stallSpeed (flaps lower the stall speed)
  const stall = FL.stallSpeed * FL.flapStall[state.flaps];
  state.stalled = state.speed < stall;
  if (state.stalled) {
    const deficit = clamp((stall - state.speed) / stall, 0, 1);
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
  const drag = FL.drag * state.speed * state.speed + state.cargo * 0.2 + FL.flapDrag[state.flaps] * state.speed * state.speed + (state.airbrake ? FL.airbrakeFlat + FL.airbrakeDrag * state.speed * state.speed : 0);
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
  if (state.takeoff && !state.takeoff.positiveRate && state.verticalSpeed > FL.positiveRateVs
      && state.pos.y > ctx.runwayY + 1.56 + 3) {
    state.takeoff.positiveRate = true;
    state.takeoff.positiveRateAt = state.elapsed;
    events.push({ type: 'positiveRate', speed: state.speed, vs: state.verticalSpeed, at: state.elapsed });
  }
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

function stepTakeoff(state, ctrl, dt, ctx, events) {
  const FL = SETTINGS.flight;
  if (!state.takeoff) state.takeoff = { phase: 'roll', startX: state.pos.x, startZ: state.pos.z,
    rotateCalled: false, tailStrike: false, lastStrikeAt: -99, rollStartedAt: state.elapsed,
    liftoffAt: 0, liftoffSpeed: 0, rollDistance: 0, centerlineMax: 0,
    positiveRate: false, positiveRateAt: 0, graceUntil: 0 };
  state.engineOn = state.fuel > 0;

  // parking brake: press B releases it; otherwise it locks the aircraft at rest
  if (state.parkingBrake && ctrl.brake) state.parkingBrake = false;
  state.brake = !!ctrl.brake;
  if (state.parkingBrake) {
    state.speed = 0;
    if (state.throttle > 0.25 && state.elapsed - (state.parkWarnAt || -9) > 2.5) {
      state.parkWarnAt = state.elapsed;
      events.push({ type: 'parkingBrake' });
    }
    state.pos.y = ctx.runwayY + 1.56;
    state.verticalSpeed = 0;
    state.gustY = 0;
    state.bank = 0;
    state.pitch = 0.02;
    return;
  }

  // ground attitude + steering
  const steer = (ctrl.yaw || 0) + (ctrl.roll || 0) * 0.35;
  const authority = clamp(state.speed / 26, 0.15, 1);
  state.heading = (state.heading + steer * FL.groundSteerRate * authority / DEG * dt + 360) % 360;
  state.bank = damp(state.bank, 0, 8, dt);
  if (ctrl.pitch > 0) state.pitch = Math.min(FL.groundPitchMax, state.pitch + FL.groundPitchRate * dt);
  else state.pitch = damp(state.pitch, 0.02, 3.0, dt);
  state.pitch = clamp(state.pitch, -0.05, FL.groundPitchMax);

  // tail-strike guard (below Vr only; liftoff is checked first below)
  if (state.pitch >= FL.tailStrikePitch && state.speed < FL.vr - 2
      && state.elapsed - state.takeoff.lastStrikeAt > 2.0) {
    state.takeoff.lastStrikeAt = state.elapsed;
    state.takeoff.tailStrike = true;
    state.hull = Math.max(10, state.hull - 15);
    state.pitch = Math.min(state.pitch, 0.22);
    events.push({ type: 'tailStrike', hull: state.hull });
  }

  // accelerate (B cuts thrust: brakes always win on the ground)
  const thrust = state.engineOn && !state.brake ? state.throttle * FL.takeoffThrust : 0;
  const roll = FL.takeoffRollDrag + FL.takeoffRollSpeedDrag * state.speed;
  const brake = state.brake ? FL.brakeDecel : 0;
  const idle = (1 - state.throttle) * FL.idleDrag;
  state.speed = Math.max(0, state.speed + (thrust - roll - brake - idle) * dt);
  if (state.brake && state.speed < 2) state.speed = 0; // brakes hold at rest

  const rad = state.heading * DEG;
  state.forward.set(Math.sin(rad), 0, -Math.cos(rad));
  state.pos.addScaledVector(state.forward, state.speed * dt);
  if (state.crosswind) state.pos.x += state.crosswind * FL.groundCrosswind * dt;
  state.pos.y = ctx.runwayY + 1.56;
  state.verticalSpeed = 0;
  state.topSpeed = Math.max(state.topSpeed, state.speed);
  state.takeoff.centerlineMax = Math.max(state.takeoff.centerlineMax, Math.abs(state.pos.x - ctx.runwayX));

  // parked -> takeoff
  if (state.status === 'parked' && state.speed > 0.5) {
    state.status = 'takeoff';
    state.takeoff.phase = 'roll';
    state.takeoff.startX = ctx.runwayX;
    state.takeoff.startZ = state.pos.z;
    state.takeoff.rollStartedAt = state.elapsed;
    state.takeoff.rotateCalled = false;
    state.takeoff.tailStrike = false;
    state.takeoff.lastStrikeAt = -99;
    state.takeoff.liftoffAt = 0;
    state.takeoff.liftoffSpeed = 0;
    state.takeoff.centerlineMax = Math.abs(state.pos.x - ctx.runwayX);
    state.takeoff.positiveRate = false;
    events.push({ type: 'rollStart' });
  }

  // fuel: taxi/takeoff burn is deliberately cheap (~0.9 l over a 9 s roll)
  const fuelUse = 0.02 * dt + (state.throttle > 0.1 ? state.throttle * 0.07 * dt : 0);
  state.fuel = clamp(state.fuel - fuelUse, 0, state.fuelMax);

  // ROTATE callout
  if (!state.takeoff.rotateCalled && state.speed >= FL.vr) {
    state.takeoff.rotateCalled = true;
    events.push({ type: 'rotate', speed: state.speed });
  }

  // liftoff gate
  if (state.speed >= FL.vr && state.pitch >= FL.rotatePitch) {
    state.grounded = false;
    state.status = 'flying';
    state.pitch = Math.max(state.pitch, FL.liftoffPitch);
    state.pitchVel = FL.liftoffPitchVel;
    state.verticalSpeed = state.speed * Math.sin(state.pitch);
    state.takeoff.phase = 'climb';
    state.takeoff.liftoffAt = state.elapsed;
    state.takeoff.liftoffSpeed = state.speed;
    state.takeoff.rollDistance = Math.abs(state.pos.z - state.takeoff.startZ);
    state.takeoff.graceUntil = state.elapsed + 1.5;
    events.push({ type: 'liftoff', speed: state.speed, x: state.pos.x, z: state.pos.z,
      rollDistance: state.takeoff.rollDistance,
      duration: state.elapsed - state.takeoff.rollStartedAt,
      centerlineMax: state.takeoff.centerlineMax, tailStrike: state.takeoff.tailStrike });
    return;
  }

  // auto-latch parked at rest (emit only on the transition, not every frame)
  if (state.status !== 'parked' && state.speed < 0.5 && state.throttle < 0.05 && !state.brake) {
    const was = state.status;
    state.speed = 0;
    state.status = 'parked';
    state.parkingBrake = true;
    if (was !== 'parked') events.push({ type: 'parked' });
    return;
  }

  // overrun / edge
  if (state.pos.z > ctx.runwayEndZ + 2) {
    state.status = 'crashed';
    events.push({ type: 'crash', reason: 'Runway overrun — no tarmac left', at: state.pos.clone() });
  } else if (state.pos.z < ctx.runwayStartZ - 4) {
    state.status = 'crashed';
    events.push({ type: 'crash', reason: 'Rolled off the runway edge', at: state.pos.clone() });
  } else if (Math.abs(state.pos.x - ctx.runwayX) > ctx.runwayHalfW - 1.4) {
    state.status = 'crashed';
    events.push({ type: 'crash', reason: 'Veered off the runway', at: state.pos.clone() });
  }
}

function stepLandingRollout(state, ctrl, dt, ctx, events) {
  state.throttle = clamp(state.throttle + ((ctrl.throttleUp ? 1 : 0) - (ctrl.throttleDown ? 1 : 0)) * 0.5 * dt, 0, 0.55);
  const steer = ctrl.yaw + (ctrl.roll || 0) * 0.5;
  const authority = clamp(state.speed / 26, 0.18, 1);
  state.heading = (state.heading + steer * 0.62 * authority / DEG * dt + 360) % 360;
  state.bank = damp(state.bank, 0, 8, dt);
  state.pitch = damp(state.pitch, 0.02, 6, dt);
  state.gustY = 0;
  const brake = ctrl.brake ? SETTINGS.flight.brakeDecel : 0;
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
