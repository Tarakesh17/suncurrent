// Main gear legs with chunky tyres and coral spats, plus the little tail wheel.
import * as THREE from 'three';
import { HEX } from '../core/palette.js';
import { strutBetween } from '../core/mesh-helpers.js';

export function buildLandingGear() {
  const g = new THREE.Group();
  g.name = 'landing-gear';
  const metal = new THREE.MeshLambertMaterial({ color: HEX.metal });
  const coral = new THREE.MeshLambertMaterial({ color: HEX.coral });
  const tyre = new THREE.MeshLambertMaterial({ color: HEX.tyre });
  const hub = new THREE.MeshLambertMaterial({ color: HEX.cream });

  const legs = [];
  for (const side of [-1, 1]) {
    const leg = new THREE.Group();
    leg.add(strutBetween(
      new THREE.Vector3(side * 0.95, -0.5, -0.55),
      new THREE.Vector3(side * 1.45, -1.02, -0.35),
      0.075, 0.09, metal,
    ));
    // spat
    const spat = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 8), coral);
    spat.scale.set(0.72, 0.62, 1.5);
    spat.position.set(side * 1.45, -0.86, -0.32);
    leg.add(spat);
    // wheel
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.26, 16), tyre);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(side * 1.48, -1.14, -0.3);
    leg.add(wheel);
    const hubMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.29, 12), hub);
    hubMesh.rotation.z = Math.PI / 2;
    hubMesh.position.copy(wheel.position);
    leg.add(hubMesh);
    g.add(leg);
    legs.push(leg);
  }

  // tail wheel
  const tailStrut = strutBetween(
    new THREE.Vector3(0, -0.15, 4.35),
    new THREE.Vector3(0, -0.74, 4.62),
    0.05, 0.06, metal,
  );
  g.add(tailStrut);
  const tailWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.16, 12), tyre);
  tailWheel.rotation.z = Math.PI / 2;
  tailWheel.position.set(0, -0.86, 4.66);
  g.add(tailWheel);

  return { group: g, legs, groundOffset: 1.56 };
}
