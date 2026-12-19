// Four strapped mail crates slung under the wings for the Courier Run; each drop hides one crate.
import * as THREE from 'three';
import { HEX } from '../core/palette.js';

export function buildCargoRack() {
  const g = new THREE.Group();
  g.name = 'cargo-rack';
  const wood = new THREE.MeshLambertMaterial({ color: 0xe6a94b });
  const strap = new THREE.MeshLambertMaterial({ color: HEX.coral });
  const positions = [
    [-2.35, 0.82, 0.25], [2.35, 0.82, 0.25],
    [-3.4, 0.86, 0.25], [3.4, 0.86, 0.25],
  ];
  const crates = positions.map(([x, y, z]) => {
    const crate = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.52, 0.72), wood);
    const bandA = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.55, 0.14), strap);
    const bandB = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.55, 0.75), strap);
    crate.add(body, bandA, bandB);
    crate.position.set(x, y, z);
    return crate;
  });
  crates.forEach((c) => g.add(c));
  return { group: g, crates };
}
