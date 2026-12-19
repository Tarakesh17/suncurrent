// Sample each wind lane into a smooth 3D path with uniform arc spacing and ready-made segments for physics.
import * as THREE from 'three';
import { WIND_LANES } from '../data/wind-lanes.js';

const SAMPLES = 56;

export function buildLanePaths(specs = WIND_LANES) {
  return specs.map((spec) => {
    const ctrl = spec.points.map(([x, z, y]) => new THREE.Vector3(x, y, z));
    const curve = new THREE.CatmullRomCurve3(ctrl, false, 'centripetal', 0.5);
    const points = curve.getSpacedPoints(SAMPLES);
    const cum = [0];
    for (let i = 1; i < points.length; i += 1) {
      cum.push(cum[i - 1] + points[i].distanceTo(points[i - 1]));
    }
    const length = cum[cum.length - 1];
    const segs = [];
    for (let i = 0; i < points.length - 1; i += 1) {
      const a = points[i];
      const b = points[i + 1];
      const tangent = b.clone().sub(a).normalize();
      segs.push({ a, b, tangent, ax: a.x, ay: a.y, az: a.z, bx: b.x, by: b.y, bz: b.z, tx: tangent.x, ty: tangent.y, tz: tangent.z });
    }
    const sampleAt = (t, outPos, outTan) => {
      const u = Math.min(0.9999, Math.max(0, t)) * (points.length - 1);
      const i = Math.floor(u);
      const f = u - i;
      const a = points[i];
      const b = points[Math.min(points.length - 1, i + 1)];
      if (outPos) outPos.set(a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f, a.z + (b.z - a.z) * f);
      if (outTan) outTan.copy(segs[i].tangent);
      return outPos;
    };
    return {
      id: spec.id, kind: spec.kind, name: spec.name, strength: spec.strength, radius: spec.radius,
      points, segs, length, cum, sampleAt,
    };
  });
}
