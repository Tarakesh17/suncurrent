// Island terrain: one polar mesh per island, vertex-coloured sand -> grass -> rock, plus foam rims.
import * as THREE from 'three';
import { ISLANDS } from '../data/islands.js';
import { islandHeight } from './terrain-height.js';
import { valueNoise2 } from '../core/rng.js';
import { clamp, lerp } from '../core/math-helpers.js';

const RINGS = 18;
const SECTORS = 64;

function terrainColor(isl, x, z, h, out) {
  const n = valueNoise2(x * 0.018, z * 0.018, isl.seed + 3);
  const n2 = valueNoise2(x * 0.06, z * 0.06, isl.seed + 19);
  if (h < 2.4) {
    out.setHex(0xe7cd90);
  } else if (h < 6.2) {
    out.setHex(0xf7e3aa).lerp(new THREE.Color(0xe6cd8e), n * 0.45);
  } else {
    const hi = clamp((h - 6.2) / (isl.h * 0.8), 0, 1);
    const grassLo = new THREE.Color(0x9ade63);
    const grassMid = new THREE.Color(0x5cbb4d);
    const grassHi = new THREE.Color(0x2f8a44);
    out.copy(grassLo).lerp(grassMid, clamp(n * 1.5, 0, 1)).lerp(grassHi, hi * 0.75);
    const rocky = (h > isl.h * 0.58 && n2 > 0.46) || (isl.spires && h > isl.h * 0.42);
    if (rocky) out.lerp(new THREE.Color(0xb3ad97), 0.82);
    out.multiplyScalar(0.9 + 0.2 * n2);
  }
  return out;
}

function buildIsland(isl) {
  const vertCount = (RINGS + 1) * SECTORS;
  const positions = new Float32Array(vertCount * 3);
  const colors = new Float32Array(vertCount * 3);
  const tmp = new THREE.Color();
  let v = 0;
  for (let i = 0; i <= RINGS; i += 1) {
    const rad = i / RINGS;
    for (let j = 0; j < SECTORS; j += 1) {
      const theta = (j / SECTORS) * Math.PI * 2;
      const wobble = 1 + 0.055 * Math.sin(theta * 3 + isl.seed) + 0.035 * Math.sin(theta * 5 + isl.seed * 2.1);
      const edge = i === RINGS ? 1.07 : rad * wobble;
      const x = isl.cx + Math.cos(theta) * edge * isl.rx;
      const z = isl.cz + Math.sin(theta) * edge * isl.rz;
      let h = islandHeight(isl, x, z);
      if (i === RINGS) h = -5;
      positions[v * 3] = x;
      positions[v * 3 + 1] = h;
      positions[v * 3 + 2] = z;
      if (h < 0.4) tmp.setHex(0xd8c187);
      else terrainColor(isl, x, z, h, tmp);
      colors[v * 3] = tmp.r;
      colors[v * 3 + 1] = tmp.g;
      colors[v * 3 + 2] = tmp.b;
      v += 1;
    }
  }
  const indices = [];
  for (let i = 0; i < RINGS; i += 1) {
    for (let j = 0; j < SECTORS; j += 1) {
      const j2 = (j + 1) % SECTORS;
      const a = i * SECTORS + j;
      const b = i * SECTORS + j2;
      const c = (i + 1) * SECTORS + j;
      const d = (i + 1) * SECTORS + j2;
      if (i > 0) indices.push(a, b, c);
      indices.push(b, d, c);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = `island-${isl.id}`;
  return mesh;
}

let foamTexture = null;

function getFoamTexture() {
  if (foamTexture) return foamTexture;
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 256;
  const c = cv.getContext('2d');
  c.clearRect(0, 0, 256, 256);
  for (let k = 0; k < 3; k += 1) {
    const r = 104 - k * 7;
    c.strokeStyle = k === 0 ? 'rgba(244,255,252,0.55)' : k === 1 ? 'rgba(255,255,255,0.42)' : 'rgba(214,250,248,0.3)';
    c.lineWidth = 5 - k;
    c.setLineDash([10 + k * 4, 7 + k * 3]);
    c.lineDashOffset = k * 13;
    c.beginPath();
    c.arc(128, 128, r, 0, Math.PI * 2);
    c.stroke();
  }
  c.setLineDash([]);
  for (let i = 0; i < 46; i += 1) {
    const a = i * 2.399;
    const rad = 99 + (i % 5) * 2.4;
    const x = 128 + Math.cos(a) * rad;
    const y = 128 + Math.sin(a) * rad;
    c.fillStyle = 'rgba(255,255,255,0.5)';
    c.beginPath();
    c.arc(x, y, 3 + (i % 3), 0, Math.PI * 2);
    c.fill();
  }
  foamTexture = new THREE.CanvasTexture(cv);
  foamTexture.colorSpace = THREE.SRGBColorSpace;
  return foamTexture;
}

function buildFoamRim(isl) {
  const size = Math.max(isl.rx, isl.rz) * 2.34;
  const geo = new THREE.PlaneGeometry(size * (isl.rx / Math.max(isl.rx, isl.rz)), size * (isl.rz / Math.max(isl.rx, isl.rz)));
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: getFoamTexture(), transparent: true, depthWrite: false, opacity: 0.85, fog: true,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(isl.cx, 0.45, isl.cz);
  mesh.renderOrder = 1;
  return mesh;
}

export function buildArchipelago(scene) {
  const group = new THREE.Group();
  group.name = 'archipelago';
  for (const isl of ISLANDS) {
    group.add(buildIsland(isl));
    group.add(buildFoamRim(isl));
  }
  scene.add(group);
  return group;
}

export function terrainSummary() {
  return ISLANDS.map((i) => ({ id: i.id, h: lerp(0, i.h, 1) }));
}
