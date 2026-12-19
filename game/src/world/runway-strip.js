// Kestrel Cay runway 18: asphalt strip, threshold piano keys, centreline, numbers, edge lights and a striped windsock.
import * as THREE from 'three';
import { RUNWAY } from '../data/islands.js';

function flatPlane(w, l, color, x, y, z) {
  const geo = new THREE.PlaneGeometry(w, l);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshLambertMaterial({ color });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  return mesh;
}

function numberDecal(text) {
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 256;
  const c = cv.getContext('2d');
  c.clearRect(0, 0, 256, 256);
  c.fillStyle = '#fff9ea';
  c.font = '900 190px "Arial Black", Arial, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(text, 128, 138);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const geo = new THREE.PlaneGeometry(30, 30);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false });
  return new THREE.Mesh(geo, mat);
}

function buildWindsock() {
  const g = new THREE.Group();
  g.name = 'windsock';
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.26, 9.5, 6),
    new THREE.MeshLambertMaterial({ color: 0xe8eef2 }),
  );
  pole.position.y = 4.75;
  g.add(pole);
  const arm = new THREE.Group();
  arm.position.set(0.1, 9.1, 0);
  arm.rotation.z = -0.22;
  const segs = [
    { len: 1.5, r0: 0.78, r1: 0.62, color: 0xff7a3d },
    { len: 1.4, r0: 0.62, r1: 0.48, color: 0xfff6e8 },
    { len: 1.4, r0: 0.48, r1: 0.34, color: 0xff7a3d },
    { len: 1.4, r0: 0.34, r1: 0.2, color: 0xfff6e8 },
  ];
  let x = 0;
  for (const s of segs) {
    const geo = new THREE.CylinderGeometry(s.r1, s.r0, s.len, 8, 1, true);
    geo.rotateZ(-Math.PI / 2);
    geo.rotateY(Math.PI / 2);
    const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: s.color, side: THREE.DoubleSide }));
    // cylinder axis runs along local Y; after rotations we align it along +X by building a small pivot
    const holder = new THREE.Group();
    const m2 = new THREE.CylinderGeometry(s.r0, s.r1, s.len, 8, 1, true);
    m2.rotateZ(-Math.PI / 2);
    const piece = new THREE.Mesh(m2, new THREE.MeshLambertMaterial({ color: s.color, side: THREE.DoubleSide }));
    piece.position.x = s.len / 2;
    holder.add(piece);
    holder.position.x = x;
    arm.add(holder);
    x += s.len;
    mesh.geometry.dispose();
  }
  g.add(arm);
  return g;
}

export function buildRunway(scene) {
  const group = new THREE.Group();
  group.name = 'runway';
  const { x, z, y, length, width, halfW, startZ, endZ } = RUNWAY;
  group.position.set(0, y, 0);

  group.add(flatPlane(width + 12, length + 46, 0x7d8f7c, x, 0.0, z));
  group.add(flatPlane(width, length, 0x3d4854, x, 0.05, z));

  // edge lines + threshold bars
  group.add(flatPlane(0.9, length, 0xfff7e6, x - halfW + 2.2, 0.09, z));
  group.add(flatPlane(0.9, length, 0xfff7e6, x + halfW - 2.2, 0.09, z));
  for (const zz of [startZ + 3, endZ - 3]) {
    group.add(flatPlane(width, 2.2, 0xfff7e6, x, 0.09, zz));
  }

  // centreline dashes
  const dashMat = new THREE.MeshLambertMaterial({ color: 0xfff7e6 });
  const dashGeo = new THREE.PlaneGeometry(1.5, 17);
  dashGeo.rotateX(-Math.PI / 2);
  const dashes = [];
  for (let zz = startZ + 30; zz < endZ - 24; zz += 30) dashes.push(zz);
  const center = new THREE.InstancedMesh(dashGeo, dashMat, dashes.length);
  const m = new THREE.Matrix4();
  dashes.forEach((zz, i) => {
    m.makeTranslation(x, 0.1, zz);
    center.setMatrixAt(i, m);
  });
  if (center.instanceMatrix) center.instanceMatrix.needsUpdate = true;
  group.add(center);

  // threshold piano keys at both ends
  const keyMat = new THREE.MeshLambertMaterial({ color: 0xfff7e6 });
  const keys = [];
  for (let k = 0; k < 6; k += 1) {
    const off = 6 + k * 6.4;
    for (const side of [-1, 1]) {
      const kx = x + side * off;
      keys.push({ x: kx, z: startZ + 22 });
      keys.push({ x: kx, z: endZ - 22 });
    }
  }
  const keyGeo = new THREE.PlaneGeometry(2.9, 34);
  keyGeo.rotateX(-Math.PI / 2);
  const keyMesh = new THREE.InstancedMesh(keyGeo, keyMat, keys.length);
  keys.forEach((k, i) => {
    m.makeTranslation(k.x, 0.1, k.z);
    keyMesh.setMatrixAt(i, m);
  });
  if (keyMesh.instanceMatrix) keyMesh.instanceMatrix.needsUpdate = true;
  group.add(keyMesh);

  // runway numbers: 18 at the north threshold, 36 at the south
  const n18 = numberDecal('18');
  n18.position.set(x, 0.13, startZ + 78);
  const n36 = numberDecal('36');
  n36.position.set(x, 0.13, endZ - 78);
  n36.rotation.y = Math.PI;
  group.add(n18, n36);

  // edge lights
  const lightGeo = new THREE.BoxGeometry(1.1, 0.7, 1.1);
  const lightMat = new THREE.MeshBasicMaterial({ color: 0xfff2a8, toneMapped: false });
  const lights = [];
  for (let zz = startZ; zz <= endZ; zz += 34) {
    for (const side of [-1, 1]) lights.push({ x: x + side * (halfW + 1.6), z: zz });
  }
  const lightMesh = new THREE.InstancedMesh(lightGeo, lightMat, lights.length);
  lights.forEach((l, i) => {
    m.makeTranslation(l.x, 0.5, l.z);
    lightMesh.setMatrixAt(i, m);
  });
  if (lightMesh.instanceMatrix) lightMesh.instanceMatrix.needsUpdate = true;
  group.add(lightMesh);

  // windsock beside the apron, blowing downwind (+x)
  const sock = buildWindsock();
  sock.position.set(x + 60, 0, 300);
  group.add(sock);

  // low apron hut for scale
  const hut = new THREE.Group();
  const hutBody = new THREE.Mesh(new THREE.BoxGeometry(12, 5, 8), new THREE.MeshLambertMaterial({ color: 0xfff1d6 }));
  hutBody.position.y = 2.5;
  const hutRoof = new THREE.Mesh(new THREE.ConeGeometry(7.6, 4, 4), new THREE.MeshLambertMaterial({ color: 0xe8613f, flatShading: true }));
  hutRoof.position.y = 7;
  hutRoof.rotation.y = Math.PI / 4;
  hut.add(hutBody, hutRoof);
  hut.position.set(x + 58, 0, 250);
  group.add(hut);

  scene.add(group);
  return group;
}
