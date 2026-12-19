// Wingtip vapor trails: two thin ribbons that brighten when boosting or riding a gold/lift lane.
import * as THREE from 'three';

const N = 26;

export function createWingTrails(scene) {
  const trails = [-1, 1].map((side) => {
    const positions = new Float32Array(N * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.0, depthWrite: false, toneMapped: false });
    const line = new THREE.Line(geo, mat);
    line.frustumCulled = false;
    line.renderOrder = 5;
    scene.add(line);
    const history = [];
    return { side, line, geo, mat, history, positions };
  });
  let lastSample = 0;
  const tipLocal = [new THREE.Vector3(-5.7, 1.36, 0.55), new THREE.Vector3(5.7, 1.36, 0.55)];
  const world = new THREE.Vector3();
  const q = new THREE.Quaternion();

  function reset() {
    trails.forEach((t) => { t.history.length = 0; t.mat.opacity = 0; });
  }

  function update(state, time, visible) {
    const active = visible && state.status !== 'crashed';
    const strength = !active ? 0 : state.boost ? 1 : state.lane.kind === 'gold' ? 0.9 : state.lane.kind === 'lift' ? 0.75 : state.lane.kind === 'head' ? 0.55 : 0.18;
    trails.forEach((t, i) => {
      t.mat.opacity = strength * 0.75;
      if (strength < 0.2) { t.line.visible = false; t.history.length = 0; return; }
      t.line.visible = true;
      const color = state.lane.kind === 'gold' ? 0xffe9a3 : state.lane.kind === 'lift' ? 0xe8fcff : state.lane.kind === 'head' ? 0xaebfd8 : 0xffffff;
      t.mat.color.setHex(color);
      if (time - lastSample > 0.025 || t.history.length === 0) {
        q.setFromEuler(new THREE.Euler(state.pitch, -state.heading * Math.PI / 180, -state.bank, 'YXZ'));
        world.copy(tipLocal[i]).applyQuaternion(q).add(state.pos);
        t.history.unshift(world.clone());
        if (t.history.length > N) t.history.pop();
      }
      for (let k = 0; k < N; k += 1) {
        const p = t.history[Math.min(k, t.history.length - 1)] || world;
        t.positions[k * 3] = p.x;
        t.positions[k * 3 + 1] = p.y;
        t.positions[k * 3 + 2] = p.z;
      }
      t.geo.attributes.position.needsUpdate = true;
    });
    if (time - lastSample > 0.025) lastSample = time;
  }

  return { update, reset };
}
