// Small math helpers shared by flight, camera, HUD and missions. Angles in radians unless named Deg.
import * as THREE from 'three';

export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, lambda, dt) => a + (b - a) * (1 - Math.exp(-lambda * dt));
export const smoothstep = (lo, hi, v) => {
  const t = clamp((v - lo) / (hi - lo), 0, 1);
  return t * t * (3 - 2 * t);
};
export const DEG = Math.PI / 180;

export function headingDegFromForward(forward) {
  const d = Math.atan2(forward.x, -forward.z) / DEG;
  return (d + 360) % 360;
}

export function forwardFromHeadingDeg(deg) {
  const r = deg * DEG;
  return new THREE.Vector3(Math.sin(r), 0, -Math.cos(r));
}

export function flatDistance(a, b) {
  const dx = a.x - b.x;
  const dz = a.z - b.z;
  return Math.hypot(dx, dz);
}

export function angleDiffDeg(a, b) {
  let d = (a - b + 540) % 360 - 180;
  return d;
}

export function formatTime(seconds) {
  const s = Math.max(0, seconds);
  const m = Math.floor(s / 60);
  const r = s - m * 60;
  return `${m}:${r < 10 ? '0' : ''}${r.toFixed(1)}`;
}
