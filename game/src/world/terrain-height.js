// Analytic island heightfield shared by terrain meshes, groves, huts and the flight collision.
import { clamp } from '../core/math-helpers.js';
import { valueNoise2, fbm2 } from '../core/rng.js';
import { ISLANDS, RUNWAY } from '../data/islands.js';

export function islandRawHeight(isl, x, z) {
  const ex = (x - isl.cx) / isl.rx;
  const ez = (z - isl.cz) / isl.rz;
  const r = Math.sqrt(ex * ex + ez * ez);
  if (r >= 1) return 0;
  const profile = Math.pow(1 - Math.pow(r, 1.65), 1.22);
  const n = fbm2(x * 0.0042, z * 0.0042, isl.seed, 3);
  const ridge = valueNoise2(x * 0.011, z * 0.011, isl.seed + 77);
  let h = isl.h * profile * (0.78 + 0.26 * n + 0.08 * ridge);
  if (isl.spires) {
    h += isl.h * 0.5 * Math.pow(profile, 2.2) * (0.55 + 0.85 * valueNoise2(x * 0.02, z * 0.02, isl.seed + 5));
  }
  return Math.max(0, h);
}

function plateauBlend(isl, x, z, h) {
  const p = isl.plateau;
  if (!p) return h;
  const dx = Math.max(0, Math.abs(x - p.x) - p.w / 2);
  const dz = Math.max(0, Math.abs(z - p.z) - p.l / 2);
  const d = Math.hypot(dx, dz);
  const t = 1 - clamp(d / p.blend, 0, 1);
  const s = t * t * (3 - 2 * t);
  return h * (1 - s) + p.y * s;
}

export function islandHeight(isl, x, z) {
  return plateauBlend(isl, x, z, islandRawHeight(isl, x, z));
}

export function groundHeight(x, z) {
  let best = 0;
  for (const isl of ISLANDS) {
    if (Math.abs(x - isl.cx) > isl.rx + 20 || Math.abs(z - isl.cz) > isl.rz + 20) continue;
    const h = islandHeight(isl, x, z);
    if (h > best) best = h;
  }
  return best;
}

export function islandAt(x, z) {
  let best = null;
  let bestH = 0;
  for (const isl of ISLANDS) {
    const h = islandHeight(isl, x, z);
    if (h > bestH) { bestH = h; best = isl; }
  }
  return best ? { island: best, height: bestH } : { island: null, height: 0 };
}

export function onRunway(x, z, margin = 0) {
  return (
    Math.abs(x - RUNWAY.x) <= RUNWAY.halfW + margin &&
    z >= RUNWAY.startZ - margin && z <= RUNWAY.endZ + margin
  );
}

export function onPlateau(x, z) {
  return Math.abs(x - RUNWAY.x) <= RUNWAY.halfW + 42 && z >= RUNWAY.startZ - 50 && z <= RUNWAY.endZ + 55;
}
