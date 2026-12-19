// Shore boulders, cliff blocks and Beacon Rock's tall sea spires (instanced, no shadows).
import * as THREE from 'three';
import { ISLANDS } from '../data/islands.js';
import { islandHeight, onPlateau } from './terrain-height.js';
import { mulberry32, randRange } from '../core/rng.js';

export function buildRockOutcrops(scene, seed = 1) {
  const rng = mulberry32(seed * 613 + 7);
  const items = [];
  for (const isl of ISLANDS) {
    const count = isl.spires ? 46 : 36;
    for (let k = 0; k < count; k += 1) {
      const theta = rng() * Math.PI * 2;
      const outside = k % 4 === 0;
      const rf = outside ? randRange(rng, 0.96, 1.14) : randRange(rng, 0.5, 0.92);
      const x = isl.cx + Math.cos(theta) * isl.rx * rf;
      const z = isl.cz + Math.sin(theta) * isl.rz * rf;
      if (onPlateau(x, z)) continue;
      let y = outside ? randRange(rng, -1.5, 0.8) : islandHeight(isl, x, z) - 0.8;
      if (!outside && y < 6) y = randRange(rng, 1.0, 6);
      if (outside) y = randRange(rng, -2.0, 1.0);
      const big = isl.spires ? 1.5 : 1;
      items.push({
        x, y, z,
        sx: randRange(rng, 2.4, 6.5) * big,
        sy: randRange(rng, 2.0, 5.2) * big,
        sz: randRange(rng, 2.4, 6.5) * big,
        rot: rng() * 6.28,
        tint: rng(),
      });
    }
  }
  const rockGeo = new THREE.IcosahedronGeometry(1, 0);
  const rockMat = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
  const rocks = new THREE.InstancedMesh(rockGeo, rockMat, items.length);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const col = new THREE.Color();
  items.forEach((it, i) => {
    e.set(it.rot * 0.4, it.rot, it.rot * 0.25);
    q.setFromEuler(e);
    m.compose(new THREE.Vector3(it.x, it.y + it.sy * 0.45, it.z), q, new THREE.Vector3(it.sx, it.sy, it.sz));
    rocks.setMatrixAt(i, m);
    col.setHSL(0.1, 0.08 + it.tint * 0.06, 0.42 + it.tint * 0.18);
    rocks.setColorAt(i, col);
  });
  rocks.instanceMatrix.needsUpdate = true;
  if (rocks.instanceColor) rocks.instanceColor.needsUpdate = true;

  const spires = [];
  const beacon = ISLANDS.find((i) => i.id === 'beacon');
  if (beacon) {
    for (let k = 0; k < 9; k += 1) {
      const theta = k * 2.4 + rng();
      const rf = randRange(rng, 0.08, 0.52);
      const x = beacon.cx + Math.cos(theta) * beacon.rx * rf;
      const z = beacon.cz + Math.sin(theta) * beacon.rz * rf;
      const y = islandHeight(beacon, x, z) - 2;
      const h = randRange(rng, 22, 46);
      spires.push({ x, y, z, h, r: randRange(rng, 4.5, 8.5), tint: rng() });
    }
  }
  const spireGeo = new THREE.ConeGeometry(1, 1, 6);
  spireGeo.translate(0, 0.5, 0);
  const spireMat = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
  const spireMesh = new THREE.InstancedMesh(spireGeo, spireMat, spires.length);
  spires.forEach((s, i) => {
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), s.tint * 6.28);
    m.compose(new THREE.Vector3(s.x, s.y, s.z), q, new THREE.Vector3(s.r, s.h, s.r * 0.85));
    spireMesh.setMatrixAt(i, m);
    col.setHSL(0.09, 0.1, 0.46 + s.tint * 0.14);
    spireMesh.setColorAt(i, col);
  });
  spireMesh.instanceMatrix.needsUpdate = true;
  if (spireMesh.instanceColor) spireMesh.instanceColor.needsUpdate = true;

  const group = new THREE.Group();
  group.name = 'rock-outcrops';
  group.add(rocks, spireMesh);
  scene.add(group);
  return group;
}
