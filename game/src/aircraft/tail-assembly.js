// Shaped tail fin, stabiliser, hinged elevator and red beacon at the top of the Kestrel K-7.
import * as THREE from 'three';
import { HEX } from '../core/palette.js';

export function buildTailAssembly() {
  const g = new THREE.Group();
  g.name = 'tail-assembly';
  const cream = new THREE.MeshLambertMaterial({ color: HEX.cream, side: THREE.DoubleSide });
  const coral = new THREE.MeshLambertMaterial({ color: HEX.coral, side: THREE.DoubleSide });
  const gold = new THREE.MeshLambertMaterial({ color: HEX.gold });

  // vertical fin: side profile extruded across x
  const finShape = new THREE.Shape();
  finShape.moveTo(0, 0);
  finShape.lineTo(1.42, 0);
  finShape.lineTo(1.2, 0.72);
  finShape.lineTo(0.98, 1.62);
  finShape.lineTo(0.58, 1.62);
  finShape.lineTo(0.3, 0.78);
  finShape.lineTo(0, 0.42);
  finShape.closePath();
  const finGeo = new THREE.ExtrudeGeometry(finShape, { depth: 0.16, bevelEnabled: false });
  finGeo.translate(0, 0, -0.08);
  finGeo.rotateY(-Math.PI / 2);
  const fin = new THREE.Mesh(finGeo, cream);
  fin.position.set(0, 0.5, 3.55);
  g.add(fin);

  // coral fin cap
  const capGeo = new THREE.BoxGeometry(0.2, 0.46, 0.92);
  const cap = new THREE.Mesh(capGeo, coral);
  cap.position.set(0, 2.02, 4.33);
  g.add(cap);
  // gold rudder hinge line
  const hinge = new THREE.Mesh(new THREE.BoxGeometry(0.21, 1.35, 0.12), gold);
  hinge.position.set(0, 1.2, 4.45);
  g.add(hinge);

  // horizontal stabiliser
  const stab = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.15, 1.22), cream);
  stab.position.set(0, 0.52, 4.62);
  g.add(stab);
  for (const side of [-1, 1]) {
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.17, 1.24), coral);
    tip.position.set(side * 1.92, 0.52, 4.62);
    g.add(tip);
  }
  // hinged elevator
  const elevatorGeo = new THREE.BoxGeometry(3.8, 0.1, 0.42);
  elevatorGeo.translate(0, 0, 0.21);
  const elevator = new THREE.Mesh(elevatorGeo, coral);
  elevator.position.set(0, 0.52, 5.22);
  g.add(elevator);

  // beacon
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff5d4a, toneMapped: false }));
  beacon.position.set(0, 2.32, 4.4);
  g.add(beacon);

  return { group: g, elevator, beacon };
}
