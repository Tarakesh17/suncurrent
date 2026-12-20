// Ten discoverable free-flight landmarks built from POIS: original low-poly meshes,
// shared Lambert palette for daylight and Basic materials for glowing bits so every
// silhouette reads from the air in all four lighting presets.
import * as THREE from 'three';
import { POIS } from '../data/pois.js';
import { groundHeight } from './terrain-height.js';
import { strutBetween } from '../core/mesh-helpers.js';

const Y_AXIS = new THREE.Vector3(0, 1, 0);
const V = (x, y, z) => new THREE.Vector3(x, y, z);

function makeMaterials() {
  const lam = (color, extra = {}) => new THREE.MeshLambertMaterial({ color, ...extra });
  const bas = (color, extra = {}) => new THREE.MeshBasicMaterial({ color, ...extra });
  return {
    white: lam(0xf6f2e8),
    whiteBright: lam(0xfdfaf0),
    red: lam(0xdd4a3c),
    redDark: lam(0xb83a30),
    steel: lam(0x33424e),
    dark: lam(0x232d35),
    stone: lam(0xa7a89a),
    stoneDark: lam(0x7c7f76),
    stoneLight: lam(0xc6c5b6),
    concrete: lam(0xcfccbf),
    rock: lam(0xa39078, { flatShading: true }),
    rockDark: lam(0x7a6c59, { flatShading: true }),
    basalt: lam(0x443a3e, { flatShading: true }),
    basaltLight: lam(0x5c4d52, { flatShading: true }),
    coralRock: lam(0xcf9f76, { flatShading: true }),
    coralRockDark: lam(0xa87c5b, { flatShading: true }),
    moss: lam(0x6aa85c, { flatShading: true }),
    jungle: lam(0x4f9a55, { flatShading: true }),
    wood: lam(0x6d4a2c),
    woodDark: lam(0x49321f),
    woodLight: lam(0x8c6239),
    sand: lam(0xf3e2ab),
    sandWet: lam(0xdcc78d),
    sail: lam(0xe8e0cb, { side: THREE.DoubleSide }),
    trunk: lam(0x8a5d38),
    leaf: lam(0x3f9a47, { side: THREE.DoubleSide }),
    leafLight: lam(0x66b558, { side: THREE.DoubleSide }),
    silver: lam(0xd9dfe4, { flatShading: true }),
    silverDark: lam(0x9aa6b0),
    goldMat: lam(0xffc944),
    glassDark: lam(0x22303a),
    dish: lam(0xe7ecee, { side: THREE.DoubleSide }),
    // emissive / glow materials (ignore scene lighting so they read in storm light)
    lamp: bas(0xffe08a),
    lampCore: bas(0xfff3c0),
    lampGlow: bas(0xffe9a8, { transparent: true, opacity: 0.2, depthWrite: false }),
    water: bas(0xd9fbff, { transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide }),
    waterStreak: bas(0xffffff, { transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide }),
    poolTurquoise: bas(0x5fe9de, { transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide }),
    foam: bas(0xedfffb, { transparent: true, opacity: 0.92, depthWrite: false, side: THREE.DoubleSide }),
    lagoonWater: bas(0x4fe6d2, { transparent: true, opacity: 0.86, depthWrite: false, side: THREE.DoubleSide }),
    lagoonShallow: bas(0x9cf7e6, { transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide }),
    mist: bas(0xf2fbff, { transparent: true, opacity: 0.42, depthWrite: false }),
    lava: bas(0xff7a2f),
    lavaHot: bas(0xffc44d),
    smoke: bas(0x8b939b, { transparent: true, opacity: 0.5, depthWrite: false }),
    beaconRed: bas(0xff3b30),
    beaconHalo: bas(0xff6b55, { transparent: true, opacity: 0.35, depthWrite: false }),
    flagRed: bas(0xe8453a, { side: THREE.DoubleSide }),
  };
}

// ---- tiny geometry helpers -------------------------------------------------
const boxGeo = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cylGeo = (rt, rb, h, seg = 10, open = false) => new THREE.CylinderGeometry(rt, rb, h, seg, 1, open);
const coneGeo = (r, h, seg = 8) => new THREE.ConeGeometry(r, h, seg);
const icoGeo = (r = 1) => new THREE.IcosahedronGeometry(r, 0);
const sphGeo = (r, ws = 10, hs = 8) => new THREE.SphereGeometry(r, ws, hs);

function add(g, geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  g.add(m);
  return m;
}

function rot(m, rx = 0, ry = 0, rz = 0) {
  m.rotation.set(rx, ry, rz);
  return m;
}

function scl(m, sx, sy, sz) {
  m.scale.set(sx, sy, sz);
  return m;
}

function beamBox(g, mat, a, b, w, t) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const m = new THREE.Mesh(boxGeo(w, len, t), mat);
  m.position.copy(a).addScaledVector(dir, 0.5);
  m.quaternion.setFromUnitVectors(Y_AXIS, dir.normalize());
  g.add(m);
  return m;
}

// A circular disc lying flat on the XZ plane of its parent.
function flatDisc(r, seg = 24) {
  const geo = new THREE.CircleGeometry(r, seg);
  geo.rotateX(-Math.PI / 2);
  return geo;
}

function flatRing(inner, outer, seg = 32) {
  const geo = new THREE.RingGeometry(inner, outer, seg);
  geo.rotateX(-Math.PI / 2);
  return geo;
}

// ---- lighthouse: Kestrel Light (base ~16.8 m) ------------------------------
function buildLighthouse(g, M, anim) {
  add(g, cylGeo(8.2, 9.2, 5.5, 10), M.concrete, 0, -1.6, 0); // plinth (sunk into the slope)
  add(g, cylGeo(4.2, 6.0, 11, 12), M.white, 0, 5.5, 0);
  add(g, cylGeo(3.95, 4.25, 3.4, 12), M.red, 0, 12.7, 0);
  add(g, cylGeo(3.35, 3.95, 9.6, 12), M.white, 0, 19.2, 0);
  add(g, cylGeo(3.05, 3.35, 3.4, 12), M.red, 0, 25.7, 0);
  add(g, cylGeo(2.55, 3.05, 4.6, 12), M.white, 0, 29.7, 0);
  add(g, cylGeo(4.3, 4.3, 1.0, 12), M.steel, 0, 32.5, 0); // gallery deck
  const rail = add(g, new THREE.TorusGeometry(4.0, 0.22, 5, 16), M.steel, 0, 34.3, 0);
  rail.rotation.x = Math.PI / 2;
  add(g, cylGeo(2.25, 2.25, 3.3, 10), M.lamp, 0, 34.65, 0); // lamp room
  add(g, sphGeo(2.15, 12, 9), M.lampCore, 0, 34.65, 0); // glowing lamp
  add(g, coneGeo(3.5, 3.7, 10), M.red, 0, 38.15, 0); // roof
  add(g, boxGeo(1.9, 3.5, 0.8), M.woodDark, 0, 2.3, 5.55); // door
  add(g, boxGeo(0.5, 1.6, 1.1), M.lamp, 3.62, 18.6, 0); // warm window
  add(g, boxGeo(1.1, 1.5, 0.5), M.lamp, 0, 10.4, 4.12); // warm window
  const glow = add(g, sphGeo(5.2, 12, 9), M.lampGlow, 0, 34.65, 0);
  glow.userData.pulse = 'lighthouse-glow';
  anim.glows.push({ mesh: glow, base: 1 });
}

// ---- old fort: Kestrel Old Fort (base ~50.3 m) -----------------------------
function buildOldFort(g, M, anim) {
  // walls: 46 x 46 m ring, 10 m above local base, sunk 7 m into the slope
  add(g, boxGeo(46, 17, 3.2), M.stone, 0, 1.5, -23);
  add(g, boxGeo(3.2, 17, 46), M.stone, -23, 1.5, 0);
  add(g, boxGeo(3.2, 17, 46), M.stone, 23, 1.5, 0);
  add(g, boxGeo(17.3, 17, 3.2), M.stone, -14.15, 1.5, 23);
  add(g, boxGeo(17.3, 17, 3.2), M.stone, 14.15, 1.5, 23);
  // gate house (south wall)
  add(g, boxGeo(2.6, 18, 4.2), M.stoneDark, -6.2, 2.0, 23);
  add(g, boxGeo(2.6, 18, 4.2), M.stoneDark, 6.2, 2.0, 23);
  add(g, boxGeo(13.6, 2.2, 3.8), M.stoneDark, 0, 12.4, 23);
  add(g, boxGeo(13.6, 1.0, 4.6), M.redDark, 0, 13.9, 23);
  // crenellations
  const merlon = boxGeo(2.6, 2.0, 3.4);
  const xs = [-19.7, -13.1, -6.6, 0, 6.6, 13.1, 19.7];
  for (const x of xs) add(g, merlon, M.stone, x, 11.0, -23);
  for (const z of xs) add(g, merlon, M.stone, -23, 11.0, z);
  for (const z of xs) add(g, merlon, M.stone, 23, 11.0, z);
  for (const x of [-19.7, -13.1, 13.1, 19.7]) add(g, merlon, M.stone, x, 11.0, 23);
  // corner bastions + main tower (SE corner) with red flag
  for (const [x, z] of [[-23, -23], [-23, 23], [23, -23]]) {
    add(g, cylGeo(4.6, 5.2, 19, 8), M.stoneDark, x, 2.9, z);
  }
  add(g, cylGeo(5.2, 6.0, 26, 10), M.stoneDark, 23, 6.0, 23);
  add(g, cylGeo(6.1, 6.1, 2.4, 10), M.stone, 23, 20.2, 23);
  add(g, cylGeo(0.24, 0.24, 7, 6), M.dark, 23, 24.9, 23);
  const flag = add(g, boxGeo(5.4, 3.2, 0.28), M.flagRed, 25.7, 26.7, 23);
  flag.userData.pulse = 'fort-flag';
  anim.flag = flag;
  // inner keep
  add(g, boxGeo(11, 12, 9), M.stoneLight, -7, 4.8, -7);
  add(g, boxGeo(12, 1.2, 10), M.redDark, -7, 11.4, -7);
}

// ---- waterfall-cove: Tallow Falls (base ~27.8 m) ---------------------------
function buildWaterfall(g, spec, baseY, M, anim) {
  // cliff mass rising ~34 m above the cove floor
  add(g, boxGeo(34, 44, 22), M.rock, 0, 9, 3);
  add(g, boxGeo(12, 30, 18), M.rockDark, -13, 4, 6);
  add(g, boxGeo(10, 24, 16), M.rockDark, 13, 1, 7);
  add(g, boxGeo(9, 18, 15), M.rock, 2, 1.5, 5);
  scl(add(g, icoGeo(7.5), M.rock, -6, 32, 4), 1.3, 0.75, 1.1);
  scl(add(g, icoGeo(6.0), M.rockDark, 7, 32.5, 3), 1.2, 0.7, 1.0);
  scl(add(g, icoGeo(5.2), M.rock, -15.5, 25, -1), 1.0, 1.15, 1.0);
  add(g, boxGeo(28, 2.2, 15), M.jungle, -1, 32.2, 3.5); // jungle cap

  // foam pool nestled at the foot of the fall
  const poolGround = groundHeight(spec.x + 4, spec.z - 34) - baseY;
  const poolY = poolGround + 1.3;
  const pool = new THREE.Group();
  pool.position.set(4, poolY, -34);
  pool.rotation.x = -0.21;
  g.add(pool);
  add(pool, flatDisc(11, 24), M.poolTurquoise, 0, 0, 0);
  add(pool, flatDisc(4.6, 14), M.foam, 1.5, 0.12, 3.0); // landing froth
  const ringGeo = new THREE.TorusGeometry(11, 1.5, 5, 24);
  ringGeo.rotateX(Math.PI / 2);
  ringGeo.scale(1, 0.3, 1);
  add(pool, ringGeo, M.foam, 0, 0.1, 0);
  anim.poolRing = add(pool, ringGeo, M.foam, 0, 0.05, 0);

  // white water lip + two leaning sheets
  add(g, boxGeo(9, 1.5, 3.0), M.foam, 0, 32.25, -9.3);
  const topA = V(0, 32.2, -9.6);
  const midB = V(1.2, 15.2, -15.0);
  const botC = V(2.5, poolY + 1.0, -30.5);
  beamBox(g, M.water, topA, midB, 8.0, 0.7);
  beamBox(g, M.water, midB, botC, 10.0, 0.7);

  // scrolling white streaks down the face (animated in update)
  const streak = (a, b, count, speed, offsetBase, w, h, zOff) => {
    const dir = new THREE.Vector3().subVectors(b, a).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(Y_AXIS, dir);
    const a2 = a.clone(); a2.z -= zOff;
    const b2 = b.clone(); b2.z -= zOff;
    for (let i = 0; i < count; i += 1) {
      const m = new THREE.Mesh(boxGeo(w, h, 0.25), M.waterStreak);
      m.quaternion.copy(q);
      m.position.copy(a2);
      g.add(m);
      anim.falls.push({
        mesh: m, a: a2.clone(), b: b2.clone(),
        speed: speed * (0.85 + 0.12 * i), offset: (offsetBase + i / count) % 1,
      });
    }
  };
  streak(topA, midB, 2, 0.42, 0.1, 1.3, 3.4, 0.62);
  streak(midB, botC, 4, 0.5, 0.0, 1.5, 4.2, 0.66);

  // mist puffs around the landing
  const mistGeo = sphGeo(3.1, 8, 6);
  const mists = [
    [0.5, poolY + 3.0, -29.0, 1.0, 1.0],
    [5.5, poolY + 4.4, -31.0, 1.25, 2.6],
    [-2.5, poolY + 2.2, -26.5, 0.85, 4.1],
  ];
  for (const [x, y, z, s, phase] of mists) {
    const m = add(g, mistGeo, M.mist, x, y, z);
    m.scale.setScalar(s);
    m.userData.mist = true;
    anim.mists.push({ mesh: m, x, y, z, baseScale: s, phase });
  }
  // boulders at the pool edge
  scl(add(g, icoGeo(3.0), M.coralRock, 14.5, poolY - 0.4, -28), 1.2, 0.85, 1.0);
  scl(add(g, icoGeo(2.4), M.coralRockDark, -5.5, poolY + 0.6, -25.5), 1.1, 0.8, 1.0);
}

// ---- lagoon: Mango Lagoon (low turquoise shelf on the slope) ---------------
function buildLagoon(g, M, anim) {
  // Pool plane tilted to follow the island's fall toward the north-west.
  const SLOPE_X = 0.155;
  const SLOPE_Z = 0.10;
  const PCX = -6;
  const PCZ = -6;
  const planeY = (dx, dz) => 3.0 + SLOPE_X * (dx - PCX) + SLOPE_Z * (dz - PCZ);
  const pool = new THREE.Group();
  pool.position.set(PCX, 3.0, PCZ);
  pool.rotation.z = Math.atan(SLOPE_X);
  pool.rotation.x = -Math.atan(SLOPE_Z);
  g.add(pool);
  add(pool, flatDisc(30, 32), M.lagoonWater, 0, 0, 0);
  add(pool, flatDisc(17, 24), M.lagoonShallow, 0, 0.12, 0);
  add(pool, flatRing(30, 34.5, 36), M.sand, 0, -0.18, 0);
  add(pool, flatRing(34.5, 36.6, 36), M.sandWet, 0, -0.3, 0);

  // three leaning palms around the sand ring (bases follow the pool plane)
  const leafGeo = new THREE.ConeGeometry(1.7, 9, 4);
  leafGeo.translate(0, 4.5, 0);
  leafGeo.scale(1, 1, 0.3);
  leafGeo.rotateX(Math.PI / 2);
  const palmSpots = [
    [-27.9, 16.1, 15.5, 0.6],
    [-31.1, -8.3, 14.0, 2.1],
    [-13.6, -29.2, 16.5, 0.95],
  ];
  palmSpots.forEach(([rx, rz, height, phase], pi) => {
    const x = PCX + rx;
    const z = PCZ + rz;
    const y = planeY(x, z) - 0.5;
    const palm = new THREE.Group();
    palm.position.set(x, y, z);
    const leanX = 0.10 + 0.04 * pi;
    const leanZ = 0.08 - 0.05 * pi;
    palm.rotation.x = leanX;
    palm.rotation.z = -leanZ;
    g.add(palm);
    add(palm, cylGeo(0.5, 0.95, height, 7), M.trunk, 0, height / 2, 0);
    add(palm, sphGeo(1.25, 6, 5), M.trunk, 0, height, 0);
    for (let k = 0; k < 5; k += 1) {
      const leaf = add(palm, leafGeo, k % 2 === 0 ? M.leaf : M.leafLight, 0, height, 0);
      leaf.rotation.order = 'YXZ';
      leaf.rotation.y = phase + (k * Math.PI * 2) / 5;
      leaf.rotation.x = 0.36 + (k % 2) * 0.14;
    }
  });
  // a small coral boulder at the south-east rim
  scl(add(g, icoGeo(2.6), M.coralRock, 24, planeY(24, 24) - 0.4, 24), 1.2, 0.8, 1.0);
}

// ---- observatory: Palmwick Observatory (base ~54.8 m) ----------------------
function buildObservatory(g, M, anim) {
  add(g, cylGeo(13, 14, 5, 14), M.concrete, 0, -1.0, 0); // plinth
  add(g, cylGeo(10, 10.5, 12, 16), M.whiteBright, 0, 7.5, 0); // drum
  add(g, cylGeo(10.65, 10.9, 1.6, 16), M.red, 0, 3.2, 0); // painted base band
  add(g, cylGeo(10.9, 10.9, 1.3, 16), M.silverDark, 0, 14.1, 0); // trim ring
  const dome = add(g, new THREE.SphereGeometry(10, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.silver, 0, 14.6, 0);
  dome.userData.part = 'dome';

  // dark observing slit tilted up the dome toward +z (local Y runs up the dome, Z is outward)
  const elev = (55 * Math.PI) / 180;
  const n = V(0, Math.sin(elev), Math.cos(elev));
  const t = V(0, Math.cos(elev), -Math.sin(elev));
  const slitC = V(0, 14.6, 0).addScaledVector(n, 9.6);
  const slit = add(g, boxGeo(3.4, 10.6, 1.5), M.glassDark, slitC.x, slitC.y, slitC.z);
  slit.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(1, 0, 0), t, n));

  // telescope tube sticking out of the slit
  const c = V(0, 14.6, 0);
  const tubeA = c.clone().addScaledVector(n, 2.0);
  const tubeB = c.clone().addScaledVector(n, 16.6);
  const tube = strutBetween(tubeA, tubeB, 1.5, 1.85, M.steel, 12);
  g.add(tube);
  const lensA = tubeB.clone().addScaledVector(n, -0.5);
  const lensB = tubeB.clone().addScaledVector(n, 0.4);
  g.add(strutBetween(lensA, lensB, 2.1, 2.1, M.goldMat, 12));

  // door, steps and two dark windows on the drum
  add(g, boxGeo(3.4, 5.6, 0.9), M.woodDark, 0, 4.3, 10.3);
  add(g, boxGeo(4.8, 1.4, 2.4), M.concrete, 0, 1.3, 11.7);
  add(g, boxGeo(0.6, 1.6, 2.4), M.glassDark, 10.15, 8.6, 0);
  add(g, boxGeo(0.6, 1.6, 2.4), M.glassDark, -10.15, 8.6, 0);
}

// ---- wind-farm: Halcyon Wind Farm (base ~38.8 m) ---------------------------
function buildWindFarm(g, spec, baseY, M, anim) {
  const bladeGeo = boxGeo(1.3, 14.5, 0.4);
  bladeGeo.translate(0, 7.25, 0);
  const hubGeo = cylGeo(1.3, 1.3, 1.9, 8);
  const turbines = [
    [-72, 8, 0.22],
    [74, -40, -0.18],
    [4, 62, 0.1],
    [78, 40, -0.25],
    [-54, -58, 0.16],
  ];
  const speeds = [1.7, -1.95, 1.55, 1.8, -1.65];
  const phases = [0.0, 1.3, 2.4, 0.7, 3.3];
  turbines.forEach(([dx, dz, yawOff], i) => {
    const baseLocal = groundHeight(spec.x + dx, spec.z + dz) - baseY;
    const tg = new THREE.Group();
    tg.position.set(dx, baseLocal, dz);
    tg.rotation.y = 3.5 + yawOff; // rotors face the north-west trades (toward Kestrel)
    g.add(tg);
    add(tg, cylGeo(3.4, 3.9, 2.6, 8), M.concrete, 0, 0.4, 0); // footing
    add(tg, cylGeo(1.05, 2.0, 33, 10), M.white, 0, 17.0, 0); // tapered mast (~32 m)
    add(tg, boxGeo(5.2, 2.6, 3.0), M.whiteBright, 0, 34.0, 0.4); // nacelle
    const rotor = new THREE.Group();
    rotor.position.set(0, 34.0, 2.25);
    rotor.rotation.z = phases[i];
    rotor.userData.spin = 'rotor';
    rotor.userData.index = i;
    tg.add(rotor);
    const hub = add(rotor, hubGeo, M.white, 0, 0, -0.2);
    hub.rotation.x = Math.PI / 2;
    for (let k = 0; k < 3; k += 1) {
      const blade = add(rotor, bladeGeo, M.whiteBright, 0, 0, 0);
      blade.rotation.z = (k * Math.PI * 2) / 3;
    }
    anim.rotors.push({ rotor, speed: speeds[i], phase: phases[i] });
  });
}

// ---- shipwreck: Driftwood Wreck (base ~9.4 m) ------------------------------
function buildShipwreck(g, spec, baseY, M, anim) {
  const wg = new THREE.Group();
  wg.rotation.y = Math.PI / 4; // hull lies along the shore contour
  g.add(wg);
  add(wg, boxGeo(27, 1.4, 1.6), M.woodDark, 0, 0.6, 0); // keel spine
  // hull strakes leaning outward
  rot(add(wg, boxGeo(25, 2.8, 0.9), M.woodDark, 0, 1.6, 2.9), 0.3);
  rot(add(wg, boxGeo(25, 2.8, 0.9), M.woodDark, 0, 1.6, -2.9), -0.3);
  rot(add(wg, boxGeo(20, 2.5, 0.9), M.woodLight, -1, 4.3, 4.2), 0.32);
  rot(add(wg, boxGeo(20, 2.5, 0.9), M.woodLight, -1, 4.3, -4.2), -0.32);
  // broken ribs (half hoops) rising above the hull
  const ribGeo = new THREE.TorusGeometry(4.3, 0.42, 5, 8, Math.PI);
  ribGeo.rotateY(Math.PI / 2);
  const ribX = [-10.5, -6.3, -2.1, 2.1, 6.3, 10.5];
  const ribLean = [-0.16, 0.1, -0.05, 0.14, -0.12, 0.2];
  ribX.forEach((x, i) => {
    const rib = add(wg, ribGeo, i % 2 === 0 ? M.woodDark : M.wood, x, 1.8, 0);
    rib.rotation.z = ribLean[i];
  });
  // broken prow
  const prow = add(wg, boxGeo(1.2, 6.0, 1.2), M.woodDark, 13.6, 3.6, 0);
  prow.rotation.z = -0.5;
  // leaning mast, yard and tattered sails
  const mastBase = V(1.5, 1.5, 0);
  const mastTop = V(9.0, 16.5, 1.2);
  wg.add(strutBetween(mastBase, mastTop, 0.42, 0.78, M.woodDark, 8));
  const mastDir = new THREE.Vector3().subVectors(mastTop, mastBase).normalize();
  const yardC = mastBase.clone().addScaledVector(mastDir, 11.2);
  const yardA = V(yardC.x - 0.6, yardC.y + 1.0, -5.4);
  const yardB = V(yardC.x + 0.6, yardC.y - 1.0, 5.4);
  wg.add(strutBetween(yardA, yardB, 0.3, 0.3, M.wood, 6));
  const sail = new THREE.Group();
  sail.position.copy(yardC);
  sail.rotation.z = 0.42; // hangs plumb while the yard and mast lean
  wg.add(sail);
  add(sail, boxGeo(0.22, 6.4, 7.8), M.sail, 0, -3.2, -0.2);
  add(sail, boxGeo(0.22, 3.4, 3.6), M.sail, 0.35, -7.4, 1.6);
  // scattered crates and a barrel on the sand (bases follow ground height)
  const drop = (dx, dz) => groundHeight(spec.x + dx, spec.z + dz) - baseY;
  const crates = [
    [-4, 6, 2.2, 0.4, M.woodLight],
    [-1, 8, 1.8, -0.3, M.wood],
    [5, 10, 2.0, 0.8, M.woodLight],
    [9, 2, 1.6, 0.2, M.wood],
  ];
  for (const [dx, dz, size, ry, mat] of crates) {
    const gy = drop(dx, dz);
    rot(add(g, boxGeo(size, size, size), mat, dx, gy + size * 0.34, dz), 0, ry, 0.08);
  }
  const barrel = add(g, cylGeo(0.75, 0.9, 1.9, 8), M.woodDark, 3.2, drop(3.2, 7.4) + 0.7, 7.4);
  barrel.rotation.z = 0.35;
  const plank = rot(add(g, boxGeo(6.5, 0.35, 1.3), M.woodLight, -8.5, drop(-8.5, 5.5) + 0.15, 5.5), 0, 0.5, 0);
  plank.rotation.x = 0.12;
}

// ---- volcano: Beacon Firepeak (base ~129.8 m, sits on the summit) ----------
function buildVolcano(g, M, anim) {
  // broad dark basalt cone: 15 m top radius, 50 m base radius, sunk 30 m into the summit
  const cone = add(g, cylGeo(15, 50, 60, 10, true), M.basalt, 0, 0, 0);
  cone.userData.part = 'volcano-cone';
  // jagged crater rim
  const rimN = 8;
  for (let k = 0; k < rimN; k += 1) {
    const a = (k / rimN) * Math.PI * 2 + 0.25;
    const rr = 16.2 + (k % 2) * 1.1;
    const x = Math.cos(a) * rr;
    const z = Math.sin(a) * rr;
    const y = 29.6 + (k % 3) * 1.3;
    const rock = add(g, icoGeo(6.2 + (k % 2) * 0.6), k % 2 === 0 ? M.basaltLight : M.basalt, x, y, z);
    rock.rotation.set(k * 0.31, k * 0.73, k * 0.17);
  }
  // glowing lava pool plugging the crater + hot core
  add(g, flatDisc(18.5, 24), M.lava, 0, 25.2, 0);
  add(g, flatDisc(9.0, 16), M.lavaHot, 0, 25.5, 0);
  // lava flows down the outer slope
  const lavaBeam = (theta, yA, yB, w) => {
    const rA = 15 + 0.583 * (30 - yA) + 0.5;
    const rB = 15 + 0.583 * (30 - yB) + 0.5;
    const a = V(Math.cos(theta) * rA, yA, Math.sin(theta) * rA);
    const b = V(Math.cos(theta) * rB, yB, Math.sin(theta) * rB);
    beamBox(g, M.lava, a, b, w, 0.9);
  };
  lavaBeam(0.75, 29.0, 2.0, 4.4);
  lavaBeam(2.45, 28.2, 7.0, 2.8);
  // drifting smoke plume
  const smokeGeo = sphGeo(1, 10, 8);
  const puffs = [
    [0.0, 0.2, 33.0, 26, 0.085, 0.0, 8.5, 2.5, -1.5],
    [1.8, -1.2, 34.0, 30, 0.07, 0.42, 10.0, 3.5, -2.5],
    [-1.6, 1.5, 33.5, 24, 0.10, 0.75, 6.6, 2.0, -3.0],
  ];
  for (const [x, z, y0, rise, speed, offset, maxScale, driftX, driftZ] of puffs) {
    const m = add(g, smokeGeo, M.smoke, x, y0, z);
    m.userData.smoke = true;
    anim.smoke.push({ mesh: m, x, z, y0, rise, speed, offset, maxScale, driftX, driftZ });
  }
}

// ---- sea-arch: Coral Gate (sea level, base y = 0) --------------------------
function buildSeaArch(g, M, anim) {
  // chunky pillars at local x = +-19: inner faces ~13.5 m from centre at flight height
  for (const sx of [-1, 1]) {
    const px = sx * 19;
    rot(add(g, cylGeo(6.3, 7.6, 12, 7), M.coralRockDark, px, 3.0, 0), 0, sx * 0.22, 0);
    rot(add(g, cylGeo(5.1, 6.2, 12, 7), M.coralRock, px, 14.7, 0), 0, -sx * 0.38, 0);
    rot(add(g, cylGeo(5.5, 5.0, 7, 7), M.coralRockDark, px, 23.5, 0), 0, sx * 0.3, 0);
    scl(add(g, icoGeo(5.4), M.coralRock, px, 26.0, 0), 1.15, 0.8, 1.1);
  }
  // arch ring: torus centre at y = 21.5, R = 19, tube 4.8 -> crown 45.3 m, clear underside 35.7 m
  const R = 19;
  const CY = 21.5;
  const arch = add(g, new THREE.TorusGeometry(R, 4.8, 6, 12, Math.PI), M.coralRock, 0, CY, 0);
  arch.userData.part = 'arch-ring';
  // cap rocks riding the crown to break the clean torus silhouette
  const capAngles = [60, 90, 120];
  capAngles.forEach((deg, i) => {
    const a = (deg * Math.PI) / 180;
    const x = Math.cos(a) * R;
    const y = CY + Math.sin(a) * R;
    const rock = add(g, icoGeo(i === 1 ? 6.4 : 5.6), i === 1 ? M.coralRock : M.coralRockDark, x, y, 0);
    rock.rotation.set(0.3 * i, 0.6 + 0.4 * i, 0.2 * i);
    scl(rock, 1.15, 0.95, 1.2);
  });
  scl(add(g, icoGeo(4.4), M.moss, 0.3, 44.6, 0), 1.35, 0.42, 1.25); // grassy crown
  // waterline boulders
  scl(add(g, icoGeo(4.2), M.coralRockDark, 28, 0.8, 4.5), 1.0, 1.0, 1.2);
  scl(add(g, icoGeo(4.6), M.coralRockDark, -28, 0.5, -3.5), 1.05, 0.85, 1.15);
  scl(add(g, icoGeo(3.0), M.coralRock, 25.5, 0.2, -6.5), 1.0, 0.8, 1.0);
  scl(add(g, icoGeo(2.8), M.coralRock, -25.0, 0.0, 6.0), 1.1, 0.8, 1.0);
}

// ---- radio-mast: Coral Relay Mast (base ~49.8 m) ---------------------------
function buildRadioMast(g, M, anim) {
  add(g, cylGeo(4.8, 5.6, 4.6, 8), M.concrete, 0, -0.8, 0); // footing
  add(g, boxGeo(5.2, 4.4, 4.2), M.white, 6.2, 0.9, 2.2); // equipment hut
  add(g, boxGeo(5.8, 0.6, 4.8), M.red, 6.2, 3.4, 2.2);
  add(g, boxGeo(1.4, 2.8, 0.4), M.dark, 6.2, 1.2, 4.35); // hut door
  // 8 alternating red/white bands: 1.2 m -> 46 m, tapering from r 2.2 to r 0.8
  const segH = 5.6;
  for (let i = 0; i < 8; i += 1) {
    const rBot = 2.2 - 0.175 * i;
    const rTop = 2.2 - 0.175 * (i + 1);
    add(g, cylGeo(rTop, rBot, segH, 8), i % 2 === 0 ? M.red : M.whiteBright, 0, 1.2 + segH * i + segH / 2, 0);
  }
  // cross arms
  rot(add(g, boxGeo(10.0, 0.55, 0.6), M.steel, 0, 19.6, 0), 0, 0.35, 0);
  add(g, boxGeo(8.0, 0.5, 0.55), M.steel, 0, 29.5, 0);
  rot(add(g, boxGeo(6.6, 0.45, 0.5), M.steel, 0, 38.4, 0), 0, -0.4, 0);
  // little dipole tips on the top arm
  add(g, boxGeo(0.35, 2.0, 0.35), M.steel, 4.6, 39.7, -1.7);
  add(g, boxGeo(0.35, 2.0, 0.35), M.steel, -4.6, 39.7, 1.7);
  // satellite dish on the +x side
  add(g, boxGeo(1.7, 0.5, 0.5), M.steel, 2.3, 13.5, 0.4);
  const dish = new THREE.Group();
  dish.position.set(3.5, 13.5, 0.4);
  dish.rotation.z = -0.95;
  g.add(dish);
  add(dish, cylGeo(3.0, 0.7, 1.7, 12, true), M.dish, 0, 0.6, 0);
  add(dish, cylGeo(0.14, 0.14, 2.8, 6), M.steel, 0, 2.3, 0);
  add(dish, sphGeo(0.42, 6, 5), M.red, 0, 3.7, 0);
  // blinking beacon
  const core = add(g, sphGeo(1.5, 10, 8), M.beaconRed, 0, 47.4, 0);
  core.userData.spin = 'beacon';
  const halo = add(g, sphGeo(3.2, 10, 8), M.beaconHalo, 0, 47.4, 0);
  anim.beacons.push({ core, halo, phase: 0 });
}

// ---- assembly + update ------------------------------------------------------
export function buildLandmarks(scene) {
  const M = makeMaterials();
  const anim = { rotors: [], falls: [], mists: [], smoke: [], beacons: [], glows: [], flag: null };
  const group = new THREE.Group();
  group.name = 'landmarks';
  const landmarks = [];

  for (const spec of POIS) {
    const baseY = spec.kind === 'sea-arch' ? 0 : groundHeight(spec.x, spec.z);
    const g = new THREE.Group();
    g.name = `landmark-${spec.id}`;
    g.position.set(spec.x, baseY, spec.z);
    g.userData.poiId = spec.id;
    switch (spec.kind) {
      case 'lighthouse': buildLighthouse(g, M, anim); break;
      case 'old-fort': buildOldFort(g, M, anim); break;
      case 'waterfall': buildWaterfall(g, spec, baseY, M, anim); break;
      case 'lagoon': buildLagoon(g, M, anim); break;
      case 'observatory': buildObservatory(g, M, anim); break;
      case 'wind-farm': buildWindFarm(g, spec, baseY, M, anim); break;
      case 'shipwreck': buildShipwreck(g, spec, baseY, M, anim); break;
      case 'volcano': buildVolcano(g, M, anim); break;
      case 'sea-arch': buildSeaArch(g, M, anim); break;
      case 'radio-mast': buildRadioMast(g, M, anim); break;
      default: break;
    }
    group.add(g);
    landmarks.push({
      spec,
      group: g,
      focus: new THREE.Vector3(spec.x, spec.focusY, spec.z),
      discovered: false,
    });
  }
  scene.add(group);

  const frac = (v) => v - Math.floor(v);

  function update(time) {
    const t = Number.isFinite(time) ? time : 0;
    for (let i = 0; i < anim.rotors.length; i += 1) {
      const r = anim.rotors[i];
      r.rotor.rotation.z = r.phase + t * r.speed;
    }
    M.water.opacity = 0.8 + 0.06 * Math.sin(t * 8.5);
    for (let i = 0; i < anim.falls.length; i += 1) {
      const f = anim.falls[i];
      const p = frac(t * f.speed + f.offset);
      f.mesh.position.lerpVectors(f.a, f.b, p);
      const s = Math.sin(Math.PI * p);
      f.mesh.scale.set(0.7 + 0.5 * s, 0.3 + s * 0.9, 1);
    }
    for (let i = 0; i < anim.mists.length; i += 1) {
      const m = anim.mists[i];
      m.mesh.position.set(
        m.x + Math.sin(t * 0.9 + m.phase) * 0.8,
        m.y + Math.sin(t * 1.3 + m.phase * 1.7) * 0.9,
        m.z + Math.cos(t * 0.8 + m.phase) * 0.6,
      );
      const s = m.baseScale * (1 + 0.16 * Math.sin(t * 1.6 + m.phase));
      m.mesh.scale.setScalar(s);
    }
    for (let i = 0; i < anim.smoke.length; i += 1) {
      const s = anim.smoke[i];
      const p = frac(t * s.speed + s.offset);
      s.mesh.position.set(s.x + s.driftX * p, s.y0 + s.rise * p, s.z + s.driftZ * p);
      const grow = Math.sin(Math.PI * p) * (0.55 + 0.55 * p);
      s.mesh.scale.setScalar(s.maxScale * grow);
    }
    for (let i = 0; i < anim.beacons.length; i += 1) {
      const b = anim.beacons[i];
      const pulse = 0.5 + 0.5 * Math.sin(t * 4.4 + b.phase);
      b.core.scale.setScalar(0.85 + 0.35 * pulse);
      b.halo.scale.setScalar(0.8 + 0.65 * pulse);
      b.halo.material.opacity = 0.14 + 0.42 * pulse;
    }
    for (let i = 0; i < anim.glows.length; i += 1) {
      const gl = anim.glows[i];
      const s = gl.base * (1 + 0.09 * Math.sin(t * 2.2));
      gl.mesh.scale.setScalar(s);
    }
    if (anim.flag) anim.flag.rotation.y = Math.sin(t * 2.6) * 0.18;
  }

  function setVisible(v) {
    group.visible = !!v;
  }

  update(0);
  return { group, landmarks, update, setVisible };
}
