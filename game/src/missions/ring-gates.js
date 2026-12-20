// Gold ring gates: torus meshes with halo, numbered sprite badges and pass styling.
// buildRingGates(scene) builds the ten-ring Ring Run set; pass { course, start, radius, name }
// to build the eight-ring Squall Line set with the same visuals and badges 1..8.
import * as THREE from 'three';
import { RING_COURSE, RING_RADIUS, RING_START } from '../data/ring-course.js';

function badgeTexture(label) {
  const cv = document.createElement('canvas');
  cv.width = 128;
  cv.height = 128;
  const c = cv.getContext('2d');
  c.clearRect(0, 0, 128, 128);
  c.fillStyle = '#0a3f4f';
  c.beginPath();
  c.arc(64, 64, 58, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = '#ffd257';
  c.lineWidth = 10;
  c.stroke();
  c.fillStyle = '#fff7e3';
  c.font = '900 68px "Arial Black", Arial, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(String(label), 64, 68);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildRingGates(scene, opts = {}) {
  const course = opts.course || RING_COURSE;
  const start = opts.start || RING_START;
  const ringRadius = opts.radius ?? RING_RADIUS;
  const group = new THREE.Group();
  group.name = opts.name || 'ring-gates';
  const torusGeo = new THREE.TorusGeometry(ringRadius, 1.55, 10, 44);
  const haloGeo = new THREE.TorusGeometry(ringRadius + 3.0, 0.52, 6, 40);
  const gates = course.map((spec, i) => {
    const mat = new THREE.MeshBasicMaterial({ color: 0xffd257, transparent: true, opacity: 0.9, toneMapped: false, depthWrite: false });
    const haloMat = new THREE.MeshBasicMaterial({ color: 0xfff3c0, transparent: true, opacity: 0.32, toneMapped: false, depthWrite: false });
    const torus = new THREE.Mesh(torusGeo, mat);
    const halo = new THREE.Mesh(haloGeo, haloMat);
    const face = spec.face;
    const dir = new THREE.Vector3(spec.x - face.x, 0, spec.z - face.z);
    if (i === 0) dir.set(spec.x - start.x, -8, spec.z - start.z);
    dir.normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
    torus.position.set(spec.x, spec.y, spec.z);
    torus.quaternion.copy(q);
    halo.position.copy(torus.position);
    halo.quaternion.copy(q);
    torus.renderOrder = 4;
    halo.renderOrder = 3;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: badgeTexture(spec.id), transparent: true, depthWrite: false, toneMapped: false }));
    sprite.position.set(spec.x, spec.y + ringRadius + 8, spec.z);
    sprite.scale.set(12, 12, 1);
    sprite.renderOrder = 5;
    group.add(torus, halo, sprite);
    return { spec, center: new THREE.Vector3(spec.x, spec.y, spec.z), torus, halo, mat, haloMat, sprite, q };
  });
  scene.add(group);

  let passedCount = 0;
  const style = (gate, mode) => {
    if (mode === 'passed') {
      gate.mat.color.setHex(0x6fe7a6);
      gate.mat.opacity = 0.22;
      gate.haloMat.opacity = 0.0;
      gate.sprite.material.opacity = 0.28;
      gate.torus.scale.setScalar(1.06);
      gate.halo.scale.setScalar(1);
      gate.torus.rotation.z = 0;
    } else if (mode === 'next') {
      gate.mat.color.setHex(0xffd257);
      gate.mat.opacity = 1.0;
      gate.haloMat.color.setHex(0xfff6cf);
      gate.haloMat.opacity = 0.62;
      gate.sprite.material.opacity = 1.0;
    } else {
      gate.mat.color.setHex(0xffc84d);
      gate.mat.opacity = 0.52;
      gate.haloMat.color.setHex(0xffe9a8);
      gate.haloMat.opacity = 0.16;
      gate.sprite.material.opacity = 0.8;
      gate.torus.scale.setScalar(0.94);
      gate.halo.scale.setScalar(0.94);
    }
  };

  function reset() {
    passedCount = 0;
    gates.forEach((g, i) => {
      g.torus.visible = true;
      g.halo.visible = true;
      g.sprite.visible = true;
      style(g, i === 0 ? 'next' : 'future');
    });
  }

  function setPassed(index) {
    passedCount = Math.max(passedCount, index + 1);
    for (let i = 0; i < gates.length; i += 1) {
      if (i < passedCount) style(gates[i], 'passed');
      else if (i === passedCount) style(gates[i], 'next');
      else style(gates[i], 'future');
    }
  }

  function update(time) {
    if (!gates.length) return;
    const next = gates[Math.min(passedCount, gates.length - 1)];
    if (passedCount < gates.length) {
      const pulse = 1 + Math.sin(time * 4.2) * 0.035;
      next.torus.scale.setScalar(pulse);
      next.halo.scale.setScalar(1 + Math.sin(time * 4.2 + 1.1) * 0.05);
      next.haloMat.opacity = 0.5 + 0.22 * Math.sin(time * 4.2);
      next.sprite.position.y = next.spec.y + ringRadius + 8 + Math.sin(time * 2.1) * 0.8;
    }
  }

  function setVisible(v) { group.visible = v; }

  return { group, gates, specs: course, radius: ringRadius, centers: gates.map((g) => g.center), reset, setPassed, update, setVisible };
}
