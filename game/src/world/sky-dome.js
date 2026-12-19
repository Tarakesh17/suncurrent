// Daylight sky dome, warm sun disc and the scene's hemisphere + directional lights.
import * as THREE from 'three';

export const SUN_DIR = new THREE.Vector3(0.42, 0.62, 0.36).normalize();

const SKY_VERT = `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const SKY_FRAG = `
uniform vec3 uSunDir;
uniform vec3 uZenith;
uniform vec3 uMid;
uniform vec3 uHorizon;
uniform vec3 uWarm;
varying vec3 vDir;
void main() {
  vec3 d = normalize(vDir);
  float h = clamp(d.y, 0.0, 1.0);
  vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.26, h));
  col = mix(col, uZenith, smoothstep(0.2, 0.86, h));
  float sun = max(dot(d, uSunDir), 0.0);
  col += uWarm * pow(sun, 6.0) * 0.32;
  col += vec3(1.0, 0.94, 0.78) * pow(sun, 220.0) * 1.6;
  col += vec3(1.0, 0.86, 0.62) * pow(sun, 24.0) * 0.2;
  float haze = sin(d.y * 120.0 + d.x * 5.0) * 0.006 * smoothstep(0.02, 0.18, h);
  col += haze;
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
`;

export function buildSky(scene) {
  const geo = new THREE.SphereGeometry(9200, 32, 20);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uSunDir: { value: SUN_DIR.clone() },
      uZenith: { value: new THREE.Color('#1870c8') },
      uMid: { value: new THREE.Color('#5fb4ea') },
      uHorizon: { value: new THREE.Color('#e4f4f7') },
      uWarm: { value: new THREE.Color('#ffe0a0') },
    },
    vertexShader: SKY_VERT,
    fragmentShader: SKY_FRAG,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = -10;
  mesh.frustumCulled = false;
  scene.add(mesh);

  const hemi = new THREE.HemisphereLight(0xcfeaff, 0x699f86, 1.15);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff2d4, 2.25);
  sun.position.copy(SUN_DIR).multiplyScalar(1400);
  scene.add(sun);
  scene.add(sun.target);
  const fill = new THREE.DirectionalLight(0x9fdcff, 0.45);
  fill.position.set(-600, 380, -800);
  scene.add(fill);
  return { mesh, sun, hemi, fill };
}
