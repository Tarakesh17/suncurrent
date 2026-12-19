// Three-blade propeller, gold spinner and a faint spinning blur disc.
import * as THREE from 'three';
import { HEX } from '../core/palette.js';

export function buildPropeller() {
  const g = new THREE.Group();
  g.name = 'propeller';
  g.position.set(0, 0.02, -3.28);

  const spinnerMat = new THREE.MeshLambertMaterial({ color: HEX.gold, flatShading: true });
  const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.66, 10), spinnerMat);
  spinner.rotation.x = -Math.PI / 2;
  spinner.position.z = -0.14;
  g.add(spinner);

  const blades = new THREE.Group();
  const bladeMat = new THREE.MeshLambertMaterial({ color: 0x2b333a });
  const tipMat = new THREE.MeshLambertMaterial({ color: HEX.gold });
  for (let i = 0; i < 3; i += 1) {
    const blade = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.17, 1.34, 0.055), bladeMat);
    shaft.position.y = 0.74;
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.25, 0.06), tipMat);
    tip.position.y = 1.5;
    blade.add(shaft, tip);
    blade.rotation.z = (i / 3) * Math.PI * 2;
    blades.add(blade);
  }
  blades.position.z = -0.02;
  g.add(blades);

  const disc = new THREE.Mesh(
    new THREE.RingGeometry(0.45, 1.58, 28),
    new THREE.MeshBasicMaterial({ color: 0xeaf7ff, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }),
  );
  disc.position.z = 0.02;
  g.add(disc);

  return { group: g, blades, disc };
}
