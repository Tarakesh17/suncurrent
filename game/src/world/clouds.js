// Scattered island clouds: instanced puffs in bright daylight, plus a few hero clouds framed for the cover.
import * as THREE from 'three';
import { mulberry32, randRange } from '../core/rng.js';

export function buildClouds(scene, seed = 1) {
  const rng = mulberry32(seed * 733 + 29);
  const puffs = [];
  const hero = [
    { x: 1180, z: -1500, y: 330, s: 1.25 },
    { x: 1900, z: -520, y: 390, s: 1.05 },
    { x: 520, z: -1180, y: 470, s: 0.9 },
    { x: -420, z: -900, y: 360, s: 1.15 },
    { x: 1500, z: 620, y: 420, s: 1.0 },
    { x: 380, z: 1650, y: 350, s: 1.2 },
    { x: -1300, z: 200, y: 430, s: 1.3 },
  ];
  const addCluster = (cx, cy, cz, scale) => {
    const n = 5 + Math.floor(rng() * 3);
    for (let i = 0; i < n; i += 1) {
      const a = rng() * Math.PI * 2;
      const r = rng() * 78 * scale;
      const sx = randRange(rng, 52, 96) * scale * (i === 0 ? 1.25 : 1);
      const sy = randRange(rng, 26, 44) * scale;
      const sz = randRange(rng, 46, 84) * scale;
      puffs.push({
        x: cx + Math.cos(a) * r * 1.45,
        y: cy + Math.sin(a * 1.7) * 14 * scale + (i === 0 ? 12 * scale : 0),
        z: cz + Math.sin(a) * r * 0.95,
        sx, sy, sz,
        rot: rng() * 6.28,
        tint: rng(),
      });
    }
  };
  for (const h of hero) addCluster(h.x, h.y, h.z, h.s);
  for (let i = 0; i < 22; i += 1) {
    const a = rng() * Math.PI * 2;
    const r = 900 + rng() * 3000;
    addCluster(Math.cos(a) * r, randRange(rng, 300, 680), Math.sin(a) * r, randRange(rng, 1.1, 2.1));
  }

  const geo = new THREE.SphereGeometry(1, 10, 8);
  const mat = new THREE.MeshLambertMaterial({
    color: 0xffffff,
    emissive: 0xd9dde0,
    emissiveIntensity: 0.5,
    fog: true,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, puffs.length);
  mesh.frustumCulled = false;
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const col = new THREE.Color();
  puffs.forEach((p, i) => {
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.rot);
    m.compose(new THREE.Vector3(p.x, p.y, p.z), q, new THREE.Vector3(p.sx, p.sy, p.sz));
    mesh.setMatrixAt(i, m);
    col.setRGB(1, 0.995 - p.tint * 0.015, 0.985 - p.tint * 0.025);
    mesh.setColorAt(i, col);
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

  const group = new THREE.Group();
  group.name = 'clouds';
  group.add(mesh);
  scene.add(group);
  return { group, mesh, update(time) { group.position.x = Math.sin(time * 0.02) * 55; } };
}
