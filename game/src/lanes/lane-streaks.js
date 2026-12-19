// Wind streamers: instanced bright dashes that race along every lane, so the air currents read as moving wind.
import * as THREE from 'three';
import { mulberry32, randRange } from '../core/rng.js';

const PALETTE = {
  gold: [0xfff3c8, 0xffe28a, 0xffffff],
  lift: [0xf2fdff, 0xc8f4ff, 0xffffff],
  head: [0xb9c9e2, 0x8ea5c8, 0xe3edfb],
};

export function buildLaneStreaks(scene, paths, seed = 1) {
  const rng = mulberry32(seed * 311 + 5);
  const streaks = [];
  const up = new THREE.Vector3(0, 1, 0);
  const side = new THREE.Vector3();
  const pos = new THREE.Vector3();
  const tan = new THREE.Vector3();
  for (const lane of paths) {
    const count = lane.kind === 'gold' ? 22 : 16;
    for (let i = 0; i < count; i += 1) {
      streaks.push({
        lane,
        phase: (i + rng() * 0.7) / count,
        rate: randRange(rng, 0.035, 0.058) * (lane.kind === 'head' ? 0.8 : 1),
        offH: randRange(rng, -0.72, 0.72),
        offV: randRange(rng, -0.62, 0.62),
        len: randRange(rng, 9, lane.kind === 'gold' ? 24 : 18),
        wid: randRange(rng, 0.34, 0.72),
        color: PALETTE[lane.kind][Math.floor(rng() * 3)],
      });
    }
  }
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92, depthWrite: false, toneMapped: false });
  const mesh = new THREE.InstancedMesh(geo, mat, streaks.length);
  mesh.name = 'lane-streaks';
  mesh.frustumCulled = false;
  mesh.renderOrder = 5;
  const col = new THREE.Color();
  streaks.forEach((s, i) => {
    col.setHex(s.color);
    mesh.setColorAt(i, col);
  });
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const scl = new THREE.Vector3();
  const zAxis = new THREE.Vector3(0, 0, 1);
  const offsets = new Float32Array(streaks.length * 3);

  function update(time) {
    for (let i = 0; i < streaks.length; i += 1) {
      const s = streaks[i];
      const lane = s.lane;
      let t = s.phase + time * s.rate;
      t -= Math.floor(t);
      lane.sampleAt(t, pos, tan);
      side.crossVectors(tan, up);
      if (side.lengthSq() < 1e-4) side.set(1, 0, 0);
      side.normalize();
      const r = lane.radius;
      pos.addScaledVector(side, s.offH * r * 0.82);
      pos.y += s.offV * r * 0.68;
      q.setFromUnitVectors(zAxis, tan);
      scl.set(s.wid, s.wid, s.len);
      m.compose(pos, q, scl);
      mesh.setMatrixAt(i, m);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }
  update(0);
  scene.add(mesh);
  return { mesh, update, count: streaks.length };
}
