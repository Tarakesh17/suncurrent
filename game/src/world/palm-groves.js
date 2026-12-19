// Instanced palm groves: trunk, two-tone frond crowns, scattered on every island above the beach.
import * as THREE from 'three';
import { ISLANDS } from '../data/islands.js';
import { islandHeight, onPlateau } from './terrain-height.js';
import { mulberry32, randRange } from '../core/rng.js';

function pickSpots(isl, rng, count) {
  const spots = [];
  let guard = 0;
  while (spots.length < count && guard < count * 14) {
    guard += 1;
    const theta = rng() * Math.PI * 2;
    const rf = Math.sqrt(rng()) * 0.84 + 0.05;
    const x = isl.cx + Math.cos(theta) * isl.rx * rf;
    const z = isl.cz + Math.sin(theta) * isl.rz * rf;
    const h = islandHeight(isl, x, z);
    if (h < 4.2 || h > isl.h * 0.56 || onPlateau(x, z)) continue;
    if (spots.some((s) => Math.hypot(s.x - x, s.z - z) < 14)) continue;
    spots.push({ x, z, y: h - 0.4, scale: randRange(rng, 0.8, 1.35), rot: rng() * 6.28 });
  }
  return spots;
}

export function buildPalmGroves(scene, seed = 1) {
  const rng = mulberry32(seed * 977 + 13);
  const spots = [];
  for (const isl of ISLANDS) {
    const count = isl.id === 'beacon' ? 12 : isl.id === 'kestrel' ? 54 : isl.id === 'halcyon' ? 48 : 42;
    spots.push(...pickSpots(isl, rng, count).map((s) => ({ ...s, tint: rng() })));
  }
  const n = spots.length;
  const trunkGeo = new THREE.CylinderGeometry(0.42, 0.95, 8, 6);
  trunkGeo.translate(0, 4, 0);
  const crownLo = new THREE.ConeGeometry(5.1, 5.6, 7);
  crownLo.translate(0, 10.2, 0);
  const crownHi = new THREE.ConeGeometry(3.6, 5.2, 6);
  crownHi.translate(0, 12.4, 0);

  const trunkMat = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
  const crownMat = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, n);
  const crowns1 = new THREE.InstancedMesh(crownLo, crownMat, n);
  const crowns2 = new THREE.InstancedMesh(crownHi, crownMat, n);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const pos = new THREE.Vector3();
  const scl = new THREE.Vector3();
  const col = new THREE.Color();
  for (let i = 0; i < n; i += 1) {
    const s = spots[i];
    pos.set(s.x, s.y, s.z);
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), s.rot);
    scl.set(s.scale, s.scale * (0.9 + s.tint * 0.25), s.scale);
    m.compose(pos, q, scl);
    trunks.setMatrixAt(i, m);
    crowns1.setMatrixAt(i, m);
    crowns2.setMatrixAt(i, m);
    col.setHex(0x9a6a3e).multiplyScalar(0.85 + s.tint * 0.25);
    trunks.setColorAt(i, col);
    col.setHSL(0.29 + s.tint * 0.05, 0.55, 0.34 + s.tint * 0.1);
    crowns1.setColorAt(i, col);
    col.setHSL(0.26 + s.tint * 0.06, 0.6, 0.42 + s.tint * 0.08);
    crowns2.setColorAt(i, col);
  }
  trunks.instanceMatrix.needsUpdate = true;
  crowns1.instanceMatrix.needsUpdate = true;
  crowns2.instanceMatrix.needsUpdate = true;
  if (trunks.instanceColor) trunks.instanceColor.needsUpdate = true;
  if (crowns1.instanceColor) crowns1.instanceColor.needsUpdate = true;
  if (crowns2.instanceColor) crowns2.instanceColor.needsUpdate = true;

  const group = new THREE.Group();
  group.name = 'palm-groves';
  group.add(trunks, crowns1, crowns2);
  scene.add(group);
  return group;
}
