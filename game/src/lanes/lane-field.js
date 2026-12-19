// Wind lane physics: nearest-lane lookup and the trade / updraft / headwind forces each lane applies.
import { SETTINGS } from '../core/settings.js';

export function createLaneField(paths) {
  return { paths, nearest: null };
}

export function sampleLaneField(field, pos) {
  let best = null;
  let bestD2 = Infinity;
  let bestIdx = 0;
  let bestF = 0;
  let bestCx = 0;
  let bestCy = 0;
  let bestCz = 0;
  const px = pos.x;
  const py = pos.y;
  const pz = pos.z;
  for (const lane of field.paths) {
    const reach = lane.radius * 2.6 + 260;
    for (let i = 0; i < lane.segs.length; i += 1) {
      const s = lane.segs[i];
      if (Math.abs(px - s.a.x) > reach || Math.abs(pz - s.a.z) > reach) continue;
      const abx = s.bx - s.ax;
      const aby = s.by - s.ay;
      const abz = s.bz - s.az;
      const len2 = abx * abx + aby * aby + abz * abz || 1;
      let t = ((px - s.ax) * abx + (py - s.ay) * aby + (pz - s.az) * abz) / len2;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const cx = s.ax + abx * t;
      const cy = s.ay + aby * t;
      const cz = s.az + abz * t;
      const dx = px - cx;
      const dy = py - cy;
      const dz = pz - cz;
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 < bestD2) {
        bestD2 = d2;
        best = lane;
        bestIdx = i;
        bestF = t;
        bestCx = cx;
        bestCy = cy;
        bestCz = cz;
      }
    }
  }
  if (!best) return { lane: null, kind: 'none', dist: Infinity, inside: false, influence: 0, cx: 0, cy: 0, cz: 0, tangent: null };
  const dist = Math.sqrt(bestD2);
  const inside = dist < best.radius;
  let influence = 0;
  if (inside) {
    const q = 1 - dist / best.radius;
    influence = Math.pow(q, 0.62);
  }
  return {
    lane: best, kind: best.kind, dist, inside, influence,
    cx: bestCx, cy: bestCy, cz: bestCz,
    tangent: best.segs[bestIdx].tangent,
    seg: best.segs[bestIdx], segIndex: bestIdx, segT: bestF,
  };
}

export function laneForces(sample) {
  const out = { forward: 0, gustTarget: 0, fuelRate: 0, kind: 'none', influence: 0 };
  if (!sample || !sample.inside || !sample.lane) return out;
  const lane = sample.lane;
  const s = lane.strength * sample.influence;
  out.kind = lane.kind;
  out.influence = sample.influence;
  const fuel = SETTINGS.fuel;
  if (lane.kind === 'gold') {
    out.forward = s * 0.98;
    out.gustTarget = sample.influence * 1.1;
    out.fuelRate = -fuel.goldRefund * sample.influence;
  } else if (lane.kind === 'lift') {
    out.forward = s * 0.2;
    out.gustTarget = s * 1.12;
  } else if (lane.kind === 'head') {
    out.forward = -s * 0.86;
    out.gustTarget = -sample.influence * 1.8;
    out.fuelRate = fuel.headPenalty * sample.influence;
  }
  return out;
}

export function syncLaneState(state, field) {
  const sample = sampleLaneField(field, state.pos);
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
    cx: sample.cx, cy: sample.cy, cz: sample.cz,
  };
  return sample;
}
