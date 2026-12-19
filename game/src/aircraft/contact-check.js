// Ground and runway contact: crash into sea/hills, or a graded touchdown on runway 18 during Crosswind Landing.
import { groundHeight, onRunway } from '../world/terrain-height.js';
import { RUNWAY } from '../data/islands.js';

const GEAR_DROP = 1.56;

export function checkGroundContact(state, canLand) {
  if (state.status !== 'flying') return null;
  const { x, y, z } = state.pos;
  const terrain = groundHeight(x, z);
  const isRunway = onRunway(x, z, -1);
  const surface = isRunway ? RUNWAY.y : terrain;
  const sea = terrain < 0.9 && !isRunway;
  const clearance = y - surface - GEAR_DROP;
  if (clearance > 1.0) return null;

  const vertical = state.verticalSpeed;
  const sink = -vertical;
  const bankDeg = Math.abs(state.bank) * 180 / Math.PI;

  if (!isRunway) {
    let reason = 'Ditched in the sea';
    if (!sea) reason = terrain > 38 ? 'Clipped the island ridge' : 'Hit a palm-covered hillside';
    state.status = 'crashed';
    return { type: 'crash', reason, at: state.pos.clone(), splash: sea };
  }

  // Touchdown on runway 18
  if (!canLand) {
    state.status = 'crashed';
    return { type: 'crash', reason: 'Belly-flopped onto the runway', at: state.pos.clone(), splash: false };
  }
  if (sink > 6.4) {
    state.status = 'crashed';
    return { type: 'crash', reason: 'Hard landing — the gear folded', at: state.pos.clone(), splash: false };
  }
  if (bankDeg > 17) {
    state.status = 'crashed';
    return { type: 'crash', reason: 'Wingtip struck the runway', at: state.pos.clone(), splash: false };
  }
  if (state.pitch < -0.28) {
    state.status = 'crashed';
    return { type: 'crash', reason: 'Nose-dived into the tarmac', at: state.pos.clone(), splash: false };
  }

  const quality = sink <= 1.5 ? 'Butter' : sink <= 2.6 ? 'Smooth' : sink <= 4.2 ? 'Firm' : 'Hard';
  const centerOffset = Math.abs(x - RUNWAY.x);
  // Firm touchdowns cost a little airframe, hard ones a lot; both still end in a rollout.
  const hullCost = quality === 'Hard' ? 18 : quality === 'Firm' ? 6 : 0;
  if (hullCost > 0) state.hull = Math.max(10, state.hull - hullCost);
  state.pos.y = RUNWAY.y + GEAR_DROP;
  state.grounded = true;
  state.bank = 0;
  state.pitch = 0;
  state.pitchVel = 0;
  state.gustY = 0;
  state.touchdown = {
    sink, bankDeg, quality, centerOffset,
    z: z, x: x,
    score: Math.round(
      Math.max(0, 900 - sink * 150)
      + Math.max(0, 380 - centerOffset * 14)
      + Math.max(0, 160 - bankDeg * 8),
    ),
    time: state.elapsed,
  };
  return { type: 'touchdown', touchdown: state.touchdown };
}
