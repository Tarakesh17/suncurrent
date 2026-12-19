// Wingtip vapour trails: two camera-facing ribbons that brighten on boost and in gold/lift lanes.
import * as THREE from 'three';

const N = 26;
const ACROSS = [-1, -0.42, 0.42, 1];
const CROSS_ALPHA = [0, 1, 1, 0];

const VERT = `
attribute float aAlpha;
varying float vAlpha;
void main() {
  vAlpha = aAlpha;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const FRAG = `
uniform vec3 uColor;
uniform float uOpacity;
varying float vAlpha;
void main() {
  gl_FragColor = vec4(uColor, vAlpha * uOpacity);
}
`;

export function createWingTrails(scene) {
  const trails = [-1, 1].map((side) => {
    const positions = new Float32Array(N * 4 * 3);
    const alphas = new Float32Array(N * 4);
    const indices = [];
    for (let k = 0; k < N - 1; k += 1) {
      for (let c = 0; c < 3; c += 1) {
        const a = k * 4 + c;
        const b = a + 1;
        const d = a + 4;
        const e = d + 1;
        indices.push(a, d, b, b, d, e);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1));
    geo.setIndex(indices);
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color(0xf4fbff) },
        uOpacity: { value: 0 },
      },
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = 5;
    mesh.visible = false;
    scene.add(mesh);
    const history = [];
    return { side, mesh, geo, mat, history, positions, alphas };
  });
  let lastSample = 0;
  const tipLocal = [new THREE.Vector3(-5.7, 1.36, 0.55), new THREE.Vector3(5.7, 1.36, 0.55)];
  const world = new THREE.Vector3();
  const q = new THREE.Quaternion();

  function reset() {
    trails.forEach((t) => { t.history.length = 0; t.mesh.visible = false; });
  }

  function writeRibbon(t, camera) {
    const n = t.history.length;
    if (n < 2 || !camera) return;
    const cam = camera.position;
    const tangent = new THREE.Vector3();
    const view = new THREE.Vector3();
    const side = new THREE.Vector3();
    const p = new THREE.Vector3();
    for (let k = 0; k < N; k += 1) {
      const idx = Math.min(k, n - 1);
      const pt = t.history[idx];
      const prev = t.history[Math.max(0, idx - 1)];
      const next = t.history[Math.min(n - 1, idx + 1)];
      tangent.copy(prev).sub(next);
      if (tangent.lengthSq() < 1e-6) tangent.set(0, 0, 1);
      tangent.normalize();
      view.copy(cam).sub(pt);
      if (view.lengthSq() < 1e-6) view.set(0, 1, 0);
      view.normalize();
      side.crossVectors(tangent, view);
      if (side.lengthSq() < 1e-6) side.set(1, 0, 0);
      side.normalize();
      const fade = 1 - k / (N - 1);
      const halfW = 0.16 + 0.34 * (1 - fade);
      for (let c = 0; c < 4; c += 1) {
        p.copy(pt).addScaledVector(side, ACROSS[c] * halfW);
        const v = k * 4 + c;
        t.positions[v * 3] = p.x;
        t.positions[v * 3 + 1] = p.y;
        t.positions[v * 3 + 2] = p.z;
        t.alphas[v] = CROSS_ALPHA[c] * Math.pow(fade, 0.85);
      }
    }
    t.geo.attributes.position.needsUpdate = true;
    t.geo.attributes.aAlpha.needsUpdate = true;
  }

  function update(state, time, visible, camera) {
    const active = visible && state.status !== 'crashed';
    const strength = !active ? 0 : state.boost ? 1 : state.lane.kind === 'gold' ? 0.9 : state.lane.kind === 'lift' ? 0.75 : state.lane.kind === 'head' ? 0.55 : 0.16;
    const color = state.lane.kind === 'gold' ? 0xffe9a3 : state.lane.kind === 'lift' ? 0xe8fcff : state.lane.kind === 'head' ? 0xaebfd8 : 0xf4fbff;
    trails.forEach((t, i) => {
      if (strength <= 0.01) { t.mesh.visible = false; t.history.length = 0; return; }
      t.mat.uniforms.uOpacity.value = strength * 0.8;
      t.mat.uniforms.uColor.value.setHex(color);
      if (time - lastSample > 0.025 || t.history.length === 0) {
        q.setFromEuler(new THREE.Euler(state.pitch, -state.heading * Math.PI / 180, -state.bank, 'YXZ'));
        world.copy(tipLocal[i]).applyQuaternion(q).add(state.pos);
        t.history.unshift(world.clone());
        if (t.history.length > N) t.history.pop();
      }
      writeRibbon(t, camera);
      t.mesh.visible = t.history.length > 1;
    });
    if (time - lastSample > 0.025) lastSample = time;
  }

  return { update, reset };
}
