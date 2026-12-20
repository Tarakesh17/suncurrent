// High wing with coral tips, gold leading edge, struts, hinged ailerons and top-wing roundel decals.
import * as THREE from 'three';
import { HEX } from '../core/palette.js';
import { strutBetween, canvasDecal } from '../core/mesh-helpers.js';

export function buildWingAssembly() {
  const g = new THREE.Group();
  g.name = 'wing-assembly';
  const cream = new THREE.MeshLambertMaterial({ color: HEX.cream });
  const coral = new THREE.MeshLambertMaterial({ color: HEX.coral });
  const gold = new THREE.MeshLambertMaterial({ color: HEX.gold });
  const metal = new THREE.MeshLambertMaterial({ color: HEX.metal });

  const span = 11.4;
  const root = new THREE.Mesh(new THREE.BoxGeometry(span - 2.0, 0.32, 2.15), cream);
  root.position.set(0, 1.24, -0.18);
  g.add(root);

  // rounded leading edge look: cylinder along span at front of wing
  const leading = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, span - 2.0, 10), gold);
  leading.rotation.z = Math.PI / 2;
  leading.position.set(0, 1.27, -1.2);
  g.add(leading);

  // outer panels with a touch of dihedral
  const tipGeo = new THREE.BoxGeometry(1.5, 0.3, 2.12);
  for (const side of [-1, 1]) {
    const tip = new THREE.Mesh(tipGeo, coral);
    tip.position.set(side * 4.95, 1.33, -0.18);
    tip.rotation.z = side * -0.085;
    g.add(tip);
    const tipCap = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 2.2), coral);
    tipCap.position.set(side * 5.62, 1.38, -0.18);
    g.add(tipCap);
    // wing struts down to lower fuselage
    g.add(strutBetween(
      new THREE.Vector3(side * 0.72, -0.36, 0.05),
      new THREE.Vector3(side * 3.45, 1.08, -0.12),
      0.07, 0.09, metal,
    ));
    // nav light
    const nav = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 8, 6),
      new THREE.MeshBasicMaterial({ color: side < 0 ? 0xff4a3d : 0x49ff9b, toneMapped: false }),
    );
    nav.position.set(side * 5.82, 1.37, -0.18);
    g.add(nav);
  }

  // hinged ailerons on the trailing edge
  const aileronGeo = new THREE.BoxGeometry(2.0, 0.11, 0.4);
  const aileronL = new THREE.Mesh(aileronGeo, coral);
  aileronL.position.set(-3.85, 1.22, 1.08);
  const aileronR = new THREE.Mesh(aileronGeo, coral);
  aileronR.position.set(3.85, 1.22, 1.08);
  g.add(aileronL, aileronR);

  // flaps inboard (fixed slightly down for character)
  const flapL = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.1, 0.34), cream);
  flapL.position.set(-1.75, 1.18, 1.04);
  flapL.rotation.x = 0.14;
  const flapR = flapL.clone();
  flapR.position.x = 1.75;
  g.add(flapL, flapR);

  // roundel decals on top of both wings
  const roundel = canvasDecal((c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.fillStyle = '#ff5f4d';
    c.beginPath();
    c.arc(w / 2, h / 2, 58, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#fff7e3';
    c.beginPath();
    c.arc(w / 2, h / 2, 40, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#0a3f4f';
    c.font = '900 62px "Arial Black", Arial, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('7', w / 2, h / 2 + 3);
  }, 128, 128);
  const rMat = new THREE.MeshBasicMaterial({ map: roundel, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, toneMapped: false });
  for (const side of [-1, 1]) {
    const decal = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), rMat);
    decal.rotation.x = -Math.PI / 2;
    decal.position.set(side * 2.7, 1.415, -0.05);
    g.add(decal);
  }

  return { group: g, aileronL, aileronR, flapL, flapR };
}
