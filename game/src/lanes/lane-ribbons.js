// Wide crossed ribbons that trace every wind lane: animated chevrons race along gold, lift and headwind lanes.
import * as THREE from 'three';

const VERT = `
attribute vec2 aUv;
varying vec2 vUv;
void main() {
  vUv = aUv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const FRAG = `
uniform float uTime;
uniform vec3 uColor;
uniform vec3 uGlow;
uniform float uOpacity;
uniform float uRate;
varying vec2 vUv;
void main() {
  float across = abs(vUv.y);
  float edge = 1.0 - smoothstep(0.62, 1.0, across);
  float alongFade = smoothstep(0.0, 0.05, vUv.x) * (1.0 - smoothstep(0.95, 1.0, vUv.x));
  float laneCore = pow(1.0 - across, 2.2);
  float chev = fract(vUv.x * 30.0 - uTime * uRate - across * 0.42);
  float arrow = smoothstep(0.68, 0.9, chev) * (1.0 - smoothstep(0.9, 1.0, chev));
  float bank = smoothstep(0.32, 0.52, fract(vUv.x * 30.0 - uTime * uRate * 0.62 + 0.18)) * 0.28;
  float alpha = edge * alongFade * (0.2 * uOpacity + laneCore * 0.2 * uOpacity + arrow * 0.6 * uOpacity + bank * 0.25 * uOpacity);
  vec3 col = mix(uColor, uGlow, clamp(arrow * 0.82 + laneCore * 0.25 + bank * 0.25, 0.0, 1.0));
  gl_FragColor = vec4(col, alpha);
}
`;

const STYLE = {
  gold: { color: 0xffc338, glow: 0xfff5c4, opacity: 0.94, rate: 0.62, halfW: 15.5, halfH: 12.5 },
  lift: { color: 0x8fe6ff, glow: 0xf4fdff, opacity: 0.8, rate: 0.5, halfW: 13.5, halfH: 15.5 },
  head: { color: 0x3d5474, glow: 0xbfd0e6, opacity: 0.72, rate: 0.46, halfW: 15, halfH: 13 },
};

function buildRibbon(lane, vertical, halfSize) {
  const pts = lane.points;
  const n = pts.length;
  const positions = new Float32Array(n * 2 * 3);
  const uvs = new Float32Array(n * 2 * 2);
  const indices = [];
  const up = new THREE.Vector3(0, 1, 0);
  const tan = new THREE.Vector3();
  const side = new THREE.Vector3();
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  for (let i = 0; i < n; i += 1) {
    const prev = pts[Math.max(0, i - 1)];
    const next = pts[Math.min(n - 1, i + 1)];
    tan.copy(next).sub(prev).normalize();
    if (vertical) {
      side.crossVectors(tan, up).normalize();
      side.crossVectors(side, tan).normalize();
    } else {
      side.crossVectors(tan, up).normalize();
    }
    const p = pts[i];
    a.copy(p).addScaledVector(side, halfSize);
    b.copy(p).addScaledVector(side, -halfSize);
    positions.set([a.x, a.y, a.z, b.x, b.y, b.z], i * 6);
    const u = i / (n - 1);
    uvs.set([u, 1, u, -1], i * 4);
    if (i < n - 1) {
      const k = i * 2;
      indices.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aUv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeBoundingSphere();
  return geo;
}

export function buildLaneRibbons(scene, paths, timeUniform) {
  const group = new THREE.Group();
  group.name = 'wind-lane-ribbons';
  const materials = [];
  for (const lane of paths) {
    const style = STYLE[lane.kind] || STYLE.gold;
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: timeUniform,
        uColor: { value: new THREE.Color(style.color) },
        uGlow: { value: new THREE.Color(style.glow) },
        uOpacity: { value: style.opacity },
        uRate: { value: style.rate },
      },
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    materials.push(mat);
    for (const vertical of [false, true]) {
      const mesh = new THREE.Mesh(buildRibbon(lane, vertical, vertical ? style.halfH : style.halfW), mat);
      mesh.renderOrder = 4;
      mesh.frustumCulled = false;
      group.add(mesh);
    }
  }
  scene.add(group);
  return { group, materials };
}
