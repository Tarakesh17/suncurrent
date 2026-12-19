// Fuselage, nose cowl, greenhouse canopy and coral/gold livery bands of the Kestrel K-7 bush plane.
import * as THREE from 'three';
import { HEX } from '../core/palette.js';
import { canvasDecal } from '../core/mesh-helpers.js';

export function buildFuselageShell() {
  const g = new THREE.Group();
  g.name = 'fuselage-shell';
  const cream = new THREE.MeshLambertMaterial({ color: HEX.cream });
  const shade = new THREE.MeshLambertMaterial({ color: HEX.creamShade });
  const coral = new THREE.MeshLambertMaterial({ color: HEX.coral });
  const gold = new THREE.MeshLambertMaterial({ color: HEX.gold });
  const glass = new THREE.MeshPhongMaterial({ color: 0x134a62, shininess: 110, specular: 0xd8f4ff, transparent: true, opacity: 0.94 });
  const dark = new THREE.MeshLambertMaterial({ color: 0x2b343b });

  // main barrel
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.96, 4.0, 14), cream);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.05, 0.35);
  g.add(barrel);

  // belly shade keel
  const keel = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.2, 3.6), shade);
  keel.position.set(0, -0.86, 0.35);
  g.add(keel);

  // nose cowl (tapers forward to -z)
  const cowl = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.94, 1.55, 14), cream);
  cowl.rotation.x = -Math.PI / 2;
  cowl.position.set(0, 0.02, -2.45);
  g.add(cowl);
  const cowlLip = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.13, 8, 18), coral);
  cowlLip.position.set(0, 0.02, -3.22);
  g.add(cowlLip);
  const cowlStripe = new THREE.Mesh(new THREE.CylinderGeometry(0.74, 0.82, 0.34, 14), coral);
  cowlStripe.rotation.x = -Math.PI / 2;
  cowlStripe.position.set(0, 0.02, -2.95);
  g.add(cowlStripe);

  // exhaust stubs
  for (const side of [-1, 1]) {
    const ex = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.42, 6), dark);
    ex.rotation.z = Math.PI / 2;
    ex.position.set(side * 0.86, -0.34, -1.85);
    g.add(ex);
  }

  // coral waist band and gold pinstripes
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.9, 0.72, 14, 1, true), coral);
  band.rotation.x = Math.PI / 2;
  band.position.set(0, 0.04, 0.9);
  g.add(band);
  for (const zz of [1.32, 0.46]) {
    const pin = new THREE.Mesh(new THREE.TorusGeometry(0.915, 0.045, 6, 20), gold);
    pin.position.set(0, 0.04, zz);
    g.add(pin);
  }

  // greenhouse canopy
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.64, 14, 10), glass);
  canopy.scale.set(1.02, 0.95, 1.95);
  canopy.position.set(0, 0.66, -0.45);
  g.add(canopy);
  // canopy frames
  const frameMat = new THREE.MeshLambertMaterial({ color: HEX.creamShade });
  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.2, 2.15), frameMat);
  spine.position.set(0, 1.26, -0.42);
  g.add(spine);
  for (const zz of [-1.24, -0.55, 0.14]) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(0.655, 0.045, 5, 16, Math.PI), frameMat);
    rib.rotation.y = Math.PI / 2;
    rib.rotation.z = 0;
    rib.scale.set(1, 0.98, 1);
    rib.position.set(0, 0.66, zz);
    g.add(rib);
  }
  // pilot headrest silhouette
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.74, 0.24), dark);
  seat.position.set(0, 0.44, -0.58);
  g.add(seat);

  // tail cone
  const tailCone = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.62, 3.1, 12), cream);
  tailCone.rotation.x = Math.PI / 2;
  tailCone.position.set(0, 0.28, 3.35);
  g.add(tailCone);
  const tailStripe = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.37, 0.42, 12), coral);
  tailStripe.rotation.x = Math.PI / 2;
  tailStripe.position.set(0, 0.28, 4.15);
  g.add(tailStripe);

  // registration decal on both flanks
  const regTex = canvasDecal((c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.fillStyle = '#0a3f4f';
    c.font = '900 62px "Arial Black", Arial, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('K7', w / 2, h / 2 + 2);
  }, 128, 80);
  for (const side of [-1, 1]) {
    const reg = new THREE.Mesh(
      new THREE.PlaneGeometry(1.15, 0.72),
      new THREE.MeshBasicMaterial({ map: regTex, transparent: true, depthWrite: false, toneMapped: false }),
    );
    reg.position.set(side * 0.985, 0.1, 1.9);
    reg.rotation.y = side * Math.PI / 2;
    g.add(reg);
  }

  return g;
}
