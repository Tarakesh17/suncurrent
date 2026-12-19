// Crosswind Landing aids: an approach corridor of amber/green beacons and visible crosswind streaks
// drifting across runway 18 from west to east.
import * as THREE from 'three';
import { RUNWAY } from '../data/islands.js';
import { mulberry32, randRange } from '../core/rng.js';

export function buildApproachMarkers(scene) {
  const group = new THREE.Group();
  group.name = 'approach-markers';

  // glide corridor: pairs of beacons beside the extended centreline
  const beaconGeo = new THREE.OctahedronGeometry(2.0, 0);
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0xffd257, toneMapped: false });
  const greenMat = new THREE.MeshBasicMaterial({ color: 0x74f0a8, toneMapped: false });
  const rows = [
    { z: -660, y: 102, mat: beaconMat },
    { z: -520, y: 88, mat: beaconMat },
    { z: -390, y: 74, mat: beaconMat },
    { z: -285, y: 62, mat: greenMat },
  ];
  const beacons = [];
  for (const row of rows) {
    for (const side of [-1, 1]) {
      const b = new THREE.Mesh(beaconGeo, row.mat);
      b.position.set(RUNWAY.x + side * 30, row.y, row.z);
      group.add(b);
      beacons.push({ mesh: b, baseY: row.y, phase: side * 0.7 + row.z * 0.01 });
    }
  }

  // crosswind streaks (west -> east), thin bright dashes around the runway
  const rng = mulberry32(9173);
  const count = 18;
  const streakMat = new THREE.MeshBasicMaterial({ color: 0xdff8ff, transparent: true, opacity: 0.58, depthWrite: false, toneMapped: false });
  const streakGeo = new THREE.BoxGeometry(1, 1, 1);
  const streakMesh = new THREE.InstancedMesh(streakGeo, streakMat, count);
  streakMesh.frustumCulled = false;
  group.add(streakMesh);
  const streaks = [];
  for (let i = 0; i < count; i += 1) {
    streaks.push({
      x: randRange(rng, -120, 180),
      y: randRange(rng, 50, 86),
      z: randRange(rng, -260, 470),
      len: randRange(rng, 9, 20),
      wid: randRange(rng, 0.22, 0.42),
      speed: randRange(rng, 14, 22),
    });
  }
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const scl = new THREE.Vector3();
  const pos = new THREE.Vector3();

  function update(time) {
    beacons.forEach((b) => {
      b.mesh.position.y = b.baseY + Math.sin(time * 2.2 + b.phase) * 0.9;
      b.mesh.rotation.y = time * 1.4 + b.phase;
    });
    for (let i = 0; i < count; i += 1) {
      const s = streaks[i];
      const x = -140 + ((s.x + 140 + time * s.speed) % 320);
      pos.set(x, s.y + Math.sin(time * 1.1 + i) * 0.8, s.z);
      scl.set(s.len, s.wid, s.wid);
      m.compose(pos, q, scl);
      streakMesh.setMatrixAt(i, m);
    }
    streakMesh.instanceMatrix.needsUpdate = true;
  }
  update(0);
  scene.add(group);

  return {
    group,
    count: beacons.length,
    update,
    setVisible(v) { group.visible = v; },
  };
}
