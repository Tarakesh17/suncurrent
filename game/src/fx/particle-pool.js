// Lightweight instanced particle bursts: ring pops, crate dust, touchdown smoke and crash splashes.
import * as THREE from 'three';

const MAX = 110;

export function createParticlePool(scene) {
  const geo = new THREE.SphereGeometry(1, 8, 6);
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false });
  const mesh = new THREE.InstancedMesh(geo, mat, MAX);
  mesh.name = 'particle-pool';
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;
  scene.add(mesh);
  const parts = [];
  for (let i = 0; i < MAX; i += 1) {
    parts.push({ active: false, pos: new THREE.Vector3(), vel: new THREE.Vector3(), life: 0, maxLife: 1, size: 0.5, gravity: 0, drag: 1 });
  }
  let cursor = 0;
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const scl = new THREE.Vector3();
  const col = new THREE.Color();
  const zero = new THREE.Vector3(0, 0, 0);

  function spawn(pos, opts = {}) {
    const p = parts[cursor];
    cursor = (cursor + 1) % MAX;
    p.active = true;
    p.pos.copy(pos);
    const dir = opts.dir || new THREE.Vector3(0, 1, 0);
    const speed = (opts.speed ?? 6) * (0.55 + Math.random() * 0.75);
    p.vel.copy(dir).multiplyScalar(speed);
    if (opts.spread) {
      p.vel.x += (Math.random() - 0.5) * opts.spread;
      p.vel.y += (Math.random() - 0.5) * opts.spread * 0.6;
      p.vel.z += (Math.random() - 0.5) * opts.spread;
    }
    p.maxLife = (opts.life ?? 0.8) * (0.75 + Math.random() * 0.5);
    p.life = p.maxLife;
    p.size = (opts.size ?? 0.6) * (0.7 + Math.random() * 0.6);
    p.gravity = opts.gravity ?? -6;
    p.drag = opts.drag ?? 1.4;
    col.setHex(opts.color ?? 0xffd257);
    mesh.setColorAt(parts.indexOf(p), col);
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }

  function burst(pos, count, opts = {}) {
    for (let i = 0; i < count; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const up = (Math.random() - 0.35) * 1.1;
      const dir = new THREE.Vector3(Math.cos(a), up, Math.sin(a)).normalize();
      const color = opts.colors ? opts.colors[i % opts.colors.length] : (opts.color ?? 0xffd257);
      spawn(pos, { ...opts, dir, color });
    }
  }

  function update(dt) {
    for (let i = 0; i < MAX; i += 1) {
      const p = parts[i];
      if (!p.active) {
        m.compose(zero, q, zero);
        mesh.setMatrixAt(i, m);
        continue;
      }
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        m.compose(zero, q, zero);
        mesh.setMatrixAt(i, m);
        continue;
      }
      p.vel.y += p.gravity * dt;
      const k = Math.exp(-p.drag * dt);
      p.vel.multiplyScalar(k);
      p.pos.addScaledVector(p.vel, dt);
      const t = p.life / p.maxLife;
      const s = p.size * (0.35 + 0.65 * Math.sin(Math.min(1, t * 2.2) * Math.PI * 0.5));
      scl.set(s, s, s);
      m.compose(p.pos, q, scl);
      mesh.setMatrixAt(i, m);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }

  function clear() {
    parts.forEach((p) => { p.active = false; });
    update(0);
  }

  return { spawn, burst, update, clear, mesh };
}
