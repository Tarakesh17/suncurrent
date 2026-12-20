// Island hilltop drop pads (Courier Run / Dawn Post / Island Hop): decks, gold drop rings,
// beacon columns and letter badges. Pass a pad list to build a contract-specific set.
import * as THREE from 'three';
import { COURIER_PADS } from '../data/courier-pads.js';
import { groundHeight } from '../world/terrain-height.js';

function letterTexture(letter) {
  const cv = document.createElement('canvas');
  cv.width = 128;
  cv.height = 128;
  const c = cv.getContext('2d');
  c.clearRect(0, 0, 128, 128);
  c.fillStyle = '#0a3f4f';
  c.beginPath();
  c.arc(64, 64, 56, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = '#ffd257';
  c.lineWidth = 10;
  c.stroke();
  c.fillStyle = '#fff7e3';
  c.font = '900 76px "Arial Black", Arial, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(letter, 64, 70);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildCourierBeacons(scene, opts = {}) {
  const padList = Array.isArray(opts) ? opts : (opts.pads || COURIER_PADS);
  const group = new THREE.Group();
  group.name = (!Array.isArray(opts) && opts.name) || 'courier-beacons';
  const pads = padList.map((spec) => {
    const y = groundHeight(spec.x, spec.z);
    const g = new THREE.Group();
    g.position.set(spec.x, y, spec.z);

    const deck = new THREE.Mesh(
      new THREE.CylinderGeometry(30, 36, 8, 20),
      new THREE.MeshLambertMaterial({ color: 0xe7d197 }),
    );
    deck.position.y = -2.6;
    g.add(deck);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x8ff1ff, transparent: true, opacity: 0.85, toneMapped: false, depthWrite: false, side: THREE.DoubleSide });
    const groundRing = new THREE.Mesh(new THREE.RingGeometry(30, 36, 36), ringMat);
    groundRing.rotation.x = -Math.PI / 2;
    groundRing.position.y = 1.5;
    g.add(groundRing);

    // beacon column up to the drop ceiling
    const beamMat = new THREE.MeshBasicMaterial({ color: 0x8ff1ff, transparent: true, opacity: 0.14, toneMapped: false, depthWrite: false, side: THREE.DoubleSide });
    const beamH = spec.dropCeiling;
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(26, 26, beamH, 18, 1, true), beamMat);
    beam.position.y = 1.5 + beamH / 2;
    beam.renderOrder = 2;
    g.add(beam);

    // horizontal drop ring marks the ceiling of the drop window
    const gateMat = new THREE.MeshBasicMaterial({ color: 0x8ff1ff, transparent: true, opacity: 0.85, toneMapped: false, depthWrite: false });
    const gate = new THREE.Mesh(new THREE.TorusGeometry(34, 1.5, 8, 36), gateMat);
    gate.rotation.x = Math.PI / 2;
    gate.position.y = 1.5 + beamH;
    gate.renderOrder = 4;
    g.add(gate);

    // centre mast with pennant
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 13, 6), new THREE.MeshLambertMaterial({ color: 0xfff1d6 }));
    mast.position.set(22, 7.5, 0);
    g.add(mast);
    const flag = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.6, 4.2), new THREE.MeshLambertMaterial({ color: 0xff6f5b }));
    flag.position.set(22, 12.4, 2.2);
    g.add(flag);

    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: letterTexture(spec.id), transparent: true, depthWrite: false, toneMapped: false }));
    sprite.position.set(0, 1.5 + beamH + 12, 0);
    sprite.scale.set(15, 15, 1);
    sprite.renderOrder = 6;
    g.add(sprite);

    // static mini crates on the deck for scale
    for (let k = 0; k < 3; k += 1) {
      const crate = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.0, 2.4), new THREE.MeshLambertMaterial({ color: 0xe6a94b }));
      crate.position.set(-14 + k * 3.2, 2.5, -12 + (k % 2) * 3.6);
      crate.rotation.y = k * 0.4;
      g.add(crate);
    }

    group.add(g);
    return {
      spec, y, dropY: y + 1.5 + beamH, center: new THREE.Vector3(spec.x, y, spec.z),
      gateCenter: new THREE.Vector3(spec.x, y + 1.5 + beamH * 0.55, spec.z),
      groundRing, ringMat, beam, beamMat, gate, gateMat, sprite, g,
      mode: 'future',
    };
  });
  scene.add(group);

  function style(pad, mode) {
    pad.mode = mode;
    if (mode === 'next') {
      pad.ringMat.color.setHex(0xffd257);
      pad.ringMat.opacity = 1.0;
      pad.beamMat.color.setHex(0xffd257);
      pad.beamMat.opacity = 0.2;
      pad.gateMat.color.setHex(0xffd257);
      pad.gateMat.opacity = 1.0;
      pad.sprite.material.opacity = 1.0;
    } else if (mode === 'done') {
      pad.ringMat.color.setHex(0x6fe7a6);
      pad.ringMat.opacity = 0.6;
      pad.beamMat.color.setHex(0x6fe7a6);
      pad.beamMat.opacity = 0.06;
      pad.gateMat.color.setHex(0x6fe7a6);
      pad.gateMat.opacity = 0.25;
      pad.sprite.material.opacity = 0.28;
    } else {
      pad.ringMat.color.setHex(0x8ff1ff);
      pad.ringMat.opacity = 0.55;
      pad.beamMat.color.setHex(0x8ff1ff);
      pad.beamMat.opacity = 0.09;
      pad.gateMat.color.setHex(0x8ff1ff);
      pad.gateMat.opacity = 0.5;
      pad.sprite.material.opacity = 0.62;
    }
  }

  function reset() {
    pads.forEach((p) => style(p, 'future'));
  }

  function setModes(delivered, nextIndex) {
    pads.forEach((p, i) => {
      if (delivered[i]) style(p, 'done');
      else if (i === nextIndex) style(p, 'next');
      else style(p, 'future');
    });
  }

  function update(time) {
    pads.forEach((pad) => {
      if (pad.mode === 'next') {
        const pulse = 1 + Math.sin(time * 4.0) * 0.04;
        pad.gate.scale.setScalar(pulse);
        pad.gateMat.opacity = 0.82 + 0.18 * Math.sin(time * 4.0);
        pad.sprite.position.y = 1.5 + pad.spec.dropCeiling + 12 + Math.sin(time * 2.0) * 0.9;
      } else {
        pad.gate.scale.setScalar(1);
      }
    });
  }

  function setVisible(v) { group.visible = v; }

  return { group, pads, specs: padList, reset, setModes, update, setVisible };
}
