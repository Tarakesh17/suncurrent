// The Kestrel K-7: assembles the aircraft model, exposes control surfaces, propeller and cargo for animation.
import * as THREE from 'three';
import { buildFuselageShell } from './fuselage-shell.js';
import { buildWingAssembly } from './wing-assembly.js';
import { buildTailAssembly } from './tail-assembly.js';
import { buildLandingGear } from './landing-gear.js';
import { buildPropeller } from './propeller-assembly.js';
import { buildCargoRack } from './cargo-rack.js';

export function buildAircraft() {
  const group = new THREE.Group();
  group.name = 'kestrel-k7';
  group.add(buildFuselageShell());
  const wing = buildWingAssembly();
  group.add(wing.group);
  const tail = buildTailAssembly();
  group.add(tail.group);
  const gear = buildLandingGear();
  group.add(gear.group);
  const prop = buildPropeller();
  group.add(prop.group);
  const cargo = buildCargoRack();
  group.add(cargo.group);
  cargo.group.visible = false;

  const state = {
    propAngle: 0,
    aileronL: wing.aileronL,
    aileronR: wing.aileronR,
    flapL: wing.flapL,
    flapR: wing.flapR,
    elevator: tail.elevator,
    beacon: tail.beacon,
    blades: prop.blades,
    disc: prop.disc,
    crates: cargo.crates,
    cargoGroup: cargo.group,
    gearLegs: gear.legs,
  };

  return {
    group,
    state,
    setCargo(count) {
      state.cargoGroup.visible = count > 0;
      state.crates.forEach((c, i) => { c.visible = i < count; });
    },
    update({ dt, throttle = 0.7, boost = false, engineOn = true, pitchInput = 0, rollInput = 0, grounded = false, time = 0, flaps = 0, airbrake = false }) {
      const spin = engineOn ? (9 + throttle * 26 + (boost ? 10 : 0)) : 0;
      state.propAngle = (state.propAngle + spin * dt) % (Math.PI * 2);
      state.blades.rotation.z = state.propAngle;
      state.disc.material.opacity = engineOn ? 0.08 + Math.min(0.22, spin / 150) : 0;
      // control surfaces hinge with inputs
      const aileron = rollInput * 0.42;
      state.aileronL.rotation.x = -aileron;
      state.aileronR.rotation.x = aileron;
      state.elevator.rotation.x = -pitchInput * 0.38;
      // flaps: base 0.14 droop + UP/TO/LAND steps, extra droop while the airbrake is out
      const flapAngle = 0.14 + ([0, 0.16, 0.34][flaps] ?? 0) + (airbrake ? 0.18 : 0);
      state.flapL.rotation.x = flapAngle;
      state.flapR.rotation.x = flapAngle;
      // beacon blink
      state.beacon.material.color.setHex(Math.sin(time * 5.5) > 0.2 ? 0xff5d4a : 0x7a2a20);
      // gear legs tuck very slightly when airborne fast (visual life)
      state.gearLegs.forEach((leg) => {
        leg.rotation.x = grounded ? 0 : 0;
      });
      if (boost) {
        state.disc.material.color.setHex(0xffe9a8);
      } else {
        state.disc.material.color.setHex(0xeaf7ff);
      }
    },
  };
}
