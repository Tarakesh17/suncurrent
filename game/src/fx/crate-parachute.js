// Parachute mail crates: spawned when a Courier drop is released, drifting down to the island pad.
import * as THREE from 'three';
import { groundHeight } from '../world/terrain-height.js';

const POOL = 5;

export function createCrateDrops(scene) {
  const drops = [];
  const wood = new THREE.MeshLambertMaterial({ color: 0xe6a94b });
  const strap = new THREE.MeshLambertMaterial({ color: 0xff5f4d });
  const chuteMat = new THREE.MeshLambertMaterial({ color: 0xfff3c4, side: THREE.DoubleSide });
  const chuteMat2 = new THREE.MeshLambertMaterial({ color: 0xffd257, side: THREE.DoubleSide });
  for (let i = 0; i < POOL; i += 1) {
    const g = new THREE.Group();
    const crate = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.25, 1.5), wood);
    const band = new THREE.Mesh(new THREE.BoxGeometry(1.56, 1.3, 0.32), strap);
    const canopy = new THREE.Mesh(new THREE.ConeGeometry(3.4, 2.3, 10, 1, true), i % 2 ? chuteMat2 : chuteMat);
    canopy.position.y = 5.2;
    const riserGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-3.1, 4.15, 0), new THREE.Vector3(-0.55, 0.7, 0.55),
      new THREE.Vector3(3.1, 4.15, 0), new THREE.Vector3(0.55, 0.7, 0.55),
    ]);
    const risers = new THREE.LineSegments(riserGeo, new THREE.LineBasicMaterial({ color: 0x7a5a36 }));
    g.add(crate, band, canopy, risers);
    g.visible = false;
    scene.add(g);
    drops.push({ group: g, active: false, vel: new THREE.Vector3(), life: 0, sway: 0, canopy });
  }
  let cursor = 0;

  function spawn(pos, vel) {
    let d = drops.find((x) => !x.active);
    if (!d) { d = drops[cursor]; cursor = (cursor + 1) % POOL; }
    d.active = true;
    d.life = 0;
    d.group.visible = true;
    d.group.position.copy(pos);
    d.vel.copy(vel).multiplyScalar(0.25);
    d.vel.y = Math.max(-2, d.vel.y - 3);
    d.sway = Math.random() * 6.28;
    d.target = null;
  }

  function update(dt) {
    for (const d of drops) {
      if (!d.active) continue;
      d.life += dt;
      d.sway += dt * 1.4;
      // buoyant chute descent
      d.vel.y += (-4.2 - d.vel.y) * Math.min(1, dt * 1.5);
      d.vel.x += Math.sin(d.sway) * 2.2 * dt;
      d.vel.z += Math.cos(d.sway * 0.8) * 1.6 * dt;
      d.group.position.addScaledVector(d.vel, dt);
      d.group.rotation.y = Math.sin(d.sway * 0.6) * 0.3;
      d.group.rotation.z = Math.sin(d.sway) * 0.08;
      const g = groundHeight(d.group.position.x, d.group.position.z);
      if (d.group.position.y < g + 1.2) {
        d.group.position.y = g + 1.2;
        d.active = false;
        d.group.visible = false;
      }
    }
  }

  function clear() {
    drops.forEach((d) => { d.active = false; d.group.visible = false; });
  }

  return { spawn, update, clear };
}
