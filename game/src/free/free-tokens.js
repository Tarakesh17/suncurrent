// Twelve collectible wind tokens: golden torus rings with a teal inner ring, halo and diamond.
// Pure MeshBasicMaterial so they stay readable from the air under every sky preset.
import * as THREE from 'three';
import { FREE_TOKENS } from '../data/wind-tokens.js';

const RING_RADIUS = 7;
const RING_TUBE = 0.85;
const BOB_AMPLITUDE = 1.5;

export function buildFreeTokens(scene) {
  const group = new THREE.Group();
  group.name = 'free-tokens';

  const torusGeo = new THREE.TorusGeometry(RING_RADIUS, RING_TUBE, 10, 40);
  const haloGeo = new THREE.TorusGeometry(RING_RADIUS + 2.1, 0.3, 6, 40);
  const innerGeo = new THREE.TorusGeometry(RING_RADIUS * 0.58, 0.32, 6, 32);
  const diamondGeo = new THREE.OctahedronGeometry(1.5, 0);

  const goldMat = new THREE.MeshBasicMaterial({ color: 0xffd257, toneMapped: false, fog: false });
  const haloMat = new THREE.MeshBasicMaterial({
    color: 0xfff3c0, transparent: true, opacity: 0.3, toneMapped: false, fog: false, depthWrite: false, side: THREE.DoubleSide,
  });
  const tealMat = new THREE.MeshBasicMaterial({
    color: 0x5af0dc, transparent: true, opacity: 0.9, toneMapped: false, fog: false, depthWrite: false, side: THREE.DoubleSide,
  });
  const diamondMat = new THREE.MeshBasicMaterial({ color: 0x9ffcf2, toneMapped: false, fog: false });

  const items = FREE_TOKENS.map((spec, i) => {
    const node = new THREE.Group();
    node.name = `free-token-${spec.id}`;
    node.position.set(spec.x, spec.y, spec.z);

    const torus = new THREE.Mesh(torusGeo, goldMat);
    const halo = new THREE.Mesh(haloGeo, haloMat);
    const inner = new THREE.Mesh(innerGeo, tealMat);
    const diamond = new THREE.Mesh(diamondGeo, diamondMat);
    torus.renderOrder = 5;
    halo.renderOrder = 4;
    inner.renderOrder = 5;
    diamond.renderOrder = 5;

    node.add(torus, halo, inner, diamond);
    group.add(node);
    return { spec, node, spinner: diamond, collected: false, index: i };
  });

  if (scene && typeof scene.add === 'function') scene.add(group);
  group.visible = false;

  function setVisible(v) {
    group.visible = !!v;
  }

  function collect(index) {
    if (!Number.isInteger(index) || index < 0 || index >= items.length) return false;
    const item = items[index];
    if (!item) return false;
    item.collected = true;
    item.node.visible = false;
    return true;
  }

  function reset() {
    for (const item of items) {
      item.collected = false;
      item.node.visible = true;
    }
  }

  function update(time) {
    const t = Number.isFinite(time) ? time : 0;
    for (const item of items) {
      if (item.collected) continue;
      const phase = item.index * 0.73;
      item.node.rotation.y = t * 1.15 + phase;
      item.node.position.y = item.spec.y + Math.sin(t * 1.35 + phase) * BOB_AMPLITUDE;
      if (item.spinner) item.spinner.rotation.z = t * 1.9 + phase;
    }
  }

  return { group, items, reset, collect, setVisible, update };
}
