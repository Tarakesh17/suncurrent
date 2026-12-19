// WebGL renderer and perspective camera bootstrap, including window resize handling.
import * as THREE from 'three';
import { SETTINGS } from './settings.js';

export function createRenderer(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.setClearColor(0x9fd8f2, 1);

  const camera = new THREE.PerspectiveCamera(SETTINGS.fov, 16 / 9, 0.35, 12500);

  function resize() {
    const w = Math.max(2, window.innerWidth || 1280);
    const h = Math.max(2, window.innerHeight || 720);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);

  return { renderer, camera, resize };
}
