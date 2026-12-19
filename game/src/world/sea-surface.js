// Animated turquoise sea: vertex swell, flowing foam streaks, sun sparkle and horizon haze.
import * as THREE from 'three';

const SEA_VERT = `
uniform float uTime;
varying vec3 vWorld;
varying float vWave;
void main() {
  vec3 p = position;
  float w = sin(p.x * 0.014 + uTime * 0.85) * 0.7
          + sin(p.z * 0.019 - uTime * 1.05) * 0.55
          + sin((p.x + p.z) * 0.031 + uTime * 1.6) * 0.28;
  p.y += w;
  vWave = w;
  vec4 wp = modelMatrix * vec4(p, 1.0);
  vWorld = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

const SEA_FRAG = `
uniform float uTime;
uniform vec3 uDeep;
uniform vec3 uShallow;
uniform vec3 uFoam;
uniform vec3 uHorizon;
varying vec3 vWorld;
varying float vWave;
void main() {
  vec2 p = vWorld.xz;
  float swell = sin(p.x * 0.008 - p.y * 0.013 + uTime * 0.4);
  float band = sin(p.x * 0.035 + p.y * 0.021 + uTime * 0.9 + vWave * 0.6);
  float fine = sin(p.x * 0.19 + p.y * 0.11 - uTime * 2.6) * sin(p.y * 0.23 - p.x * 0.07 + uTime * 1.7);
  vec3 col = mix(uDeep, uShallow, 0.45 + 0.3 * swell + 0.18 * band + 0.08 * fine);
  float streakField = sin(p.x * 0.085 + sin(p.y * 0.031 + uTime * 0.7) * 2.2 + uTime * 0.8) * 0.5 + 0.5;
  float streak = smoothstep(0.72, 0.98, streakField);
  float crest = smoothstep(0.55, 0.92, fine * 0.5 + 0.5) * 0.11;
  float breakers = sin(p.y * 0.05 - uTime * 1.4) * 0.5 + 0.5;
  float foam = max(streak * 0.42, crest) * (0.62 + 0.38 * breakers);
  col = mix(col, uFoam, clamp(foam, 0.0, 0.78));
  float sparkle = pow(max(0.0, fine), 12.0) * 0.4;
  col += vec3(1.0, 0.97, 0.86) * sparkle;
  float dist = length(cameraPosition - vWorld);
  col = mix(col, uHorizon, smoothstep(1500.0, 7200.0, dist));
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
`;

export function buildSea(scene, timeUniform) {
  const geo = new THREE.PlaneGeometry(17000, 17000, 150, 150);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: timeUniform,
      uDeep: { value: new THREE.Color('#0a8298') },
      uShallow: { value: new THREE.Color('#36cfc6') },
      uFoam: { value: new THREE.Color('#f1fffb') },
      uHorizon: { value: new THREE.Color('#cfeef5') },
    },
    vertexShader: SEA_VERT,
    fragmentShader: SEA_FRAG,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0;
  mesh.frustumCulled = false;
  scene.add(mesh);
  return mesh;
}
