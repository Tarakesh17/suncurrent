// Mission rules for the six-contract campaign: Ring Run / Squall Line (rings), Courier Run /
// Dawn Post (courier pads), Crosswind Landing (landing) and Island Hop (hybrid pads + landing).
// Owns the mission timer, objectives, target hand-off, map markers, scoring calls and messages.
import * as THREE from 'three';
import { RING_PASS_RADIUS, RING_TIME_LIMIT } from '../data/ring-course.js';
import { COURIER_PADS, DAWN_PADS, HOP_PADS } from '../data/courier-pads.js';
import { SQUALL_COURSE, SQUALL_RING_RADIUS, SQUALL_RING_PASS_RADIUS, SQUALL_TIME_LIMIT } from '../data/squall-course.js';
import { RUNWAY } from '../data/islands.js';
import { CONTRACT_BY_ID } from '../data/contracts.js';
import { placeAircraft } from '../aircraft/aircraft-state.js';
import { buildRingGates } from './ring-gates.js';
import { buildCourierBeacons } from './courier-beacons.js';
import { buildApproachMarkers } from './approach-markers.js';
import { liveScore, finalizeRun, gradeTakeoff } from './mission-score.js';

// Every contract now starts parked on runway 18 at Kestrel Cay (spec §3.1).
const TAKEOFF_START = { x: RUNWAY.x, y: RUNWAY.y + 1.56, z: -225, heading: 180, speed: 0, throttle: 0 };
const LANDING_LIMIT = 140;
const COURIER_LIMIT = 210;
const COURIER_DROP_RADIUS = 56;

export const LOSS_TIPS = {
  rings: 'Thread the gold lane through Mango Shoal for a speed surge, and keep the timer in mind.',
  courier: 'Drop below each pad\'s gold ring; ride the gold trade lanes to recover fuel.',
  landing: 'Line up early, crab into the wind, and ease the throttle back for a gentle flare.',
  'dawn-post': 'Five drops in a rising dawn wind — ride the gold lanes between pads to keep the tank above half.',
  'squall-line': 'Storm shear bites harder: ease off the boost, hold the gold lanes and keep turns gentle on a 26-litre tank.',
  'island-hop': 'Drop all three crates first — touching the runway early belly-flops. Then line up for runway 18 and brake.',
};

export function createMissionRunner(scene) {
  // Ring sets: normal ten-ring Ring Run and eight-ring Squall Line. Ring 1 faces the runway threshold.
  const gatesNormal = buildRingGates(scene, { start: TAKEOFF_START });
  const gatesSquall = buildRingGates(scene, {
    course: SQUALL_COURSE, start: TAKEOFF_START, radius: SQUALL_RING_RADIUS, name: 'ring-gates-squall',
  });
  // Pad sets: Courier Run (4), Dawn Post (5), Island Hop (3).
  const beaconsNormal = buildCourierBeacons(scene, { pads: COURIER_PADS, name: 'courier-beacons' });
  const beaconsDawn = buildCourierBeacons(scene, { pads: DAWN_PADS, name: 'courier-beacons-dawn' });
  const beaconsHop = buildCourierBeacons(scene, { pads: HOP_PADS, name: 'courier-beacons-hop' });
  const approach = buildApproachMarkers(scene);

  const allGateSets = [gatesNormal, gatesSquall];
  const allBeaconSets = [beaconsNormal, beaconsDawn, beaconsHop];

  // Active sets for the current run (api.gates / api.beacons always point at them).
  let activeGates = gatesNormal;
  let activeBeacons = beaconsNormal;
  let activePads = COURIER_PADS;

  function hideAllSets() {
    allGateSets.forEach((g) => g.setVisible(false));
    allBeaconSets.forEach((b) => b.setVisible(false));
    approach.setVisible(false);
  }
  hideAllSets();

  function updateVisuals(time) {
    allGateSets.forEach((g) => g.update(time));
    allBeaconSets.forEach((b) => b.update(time));
    approach.update(time);
  }

  function padsComplete(run) {
    if (!run || !run.pads) return false;
    const total = run.pads.total || (run.pads.delivered ? run.pads.delivered.length : 0);
    return run.pads.count >= total;
  }

  const api = {
    gates: activeGates, beacons: activeBeacons, approach,
    run: null,
    start(id, state, time) {
      const run = createRun(id, state, time);
      api.run = run;
      return run;
    },
    update(state, dt, flightEvents, time) { return updateRun(api.run, state, dt, flightEvents, time); },
    say(run, text, tone, time, dur = 2.8) { say(run, text, tone, time, dur); },
    refresh(run, state) { refreshObjective(run, state); },
    animate(time) { updateVisuals(time); },
    hideAll() { hideAllSets(); },
    finishWin(run, state, time) { return finishWin(run, state, time); },
    finishLoss(run, state, time, payload) { return finishLoss(run, state, time, payload); },
    padsComplete,
    // Contact rule helper: landing is always allowed; Island Hop only once all crates are down.
    canLand(run) {
      if (!run || !run.def) return false;
      if (run.def.kind === 'landing') return true;
      if (run.def.kind === 'hybrid') return padsComplete(run);
      return false;
    },
  };

  function createRun(id, state, time) {
    const def = CONTRACT_BY_ID[id];
    if (!def) throw new Error(`Unknown contract: ${id}`);
    const kind = def.kind;

    const gates = kind === 'rings' ? (def.ringSet === 'squall' ? gatesSquall : gatesNormal) : null;
    const padSetName = kind === 'hybrid' ? (def.padSet || 'hop')
      : kind === 'courier' ? (def.padSet || 'courier') : null;
    const beacons = padSetName === 'dawn' ? beaconsDawn
      : padSetName === 'hop' ? beaconsHop
        : padSetName === 'courier' ? beaconsNormal : null;
    activeGates = gates || gatesNormal;
    activeBeacons = beacons || beaconsNormal;
    activePads = padSetName === 'dawn' ? DAWN_PADS : padSetName === 'hop' ? HOP_PADS : COURIER_PADS;
    api.gates = activeGates;
    api.beacons = activeBeacons;

    hideAllSets();

    const fallbackLimit = kind === 'rings' ? RING_TIME_LIMIT : kind === 'courier' ? COURIER_LIMIT : LANDING_LIMIT;
    const run = {
      id, def, phase: 'flying', outcome: null, elapsed: 0,
      timeLimit: Number.isFinite(def.timeLimit) ? def.timeLimit : fallbackLimit,
      score: 0, liveScore: 0, grade: 'C', scoreParts: null,
      message: '', messageTone: 'info', messageUntil: 0, hint: '',
      target: null, objective: { label: '', progress: 0, total: 1, sub: '' }, mapMarkers: [],
      goldTime: 0, liftTime: 0, headTime: 0, lowFuelWarned: false, timeWarned: false,
      wasStalled: false, wasOverspeed: false,
      rings: null, pads: null, landing: null,
      timerRunning: false, takeoff: null, landings: 0,
      winTitle: '', blurb: '', stats: [], failTitle: '', failCause: '', failTip: '',
      finishedAt: 0,
    };

    if (kind === 'rings') {
      const isSquall = def.ringSet === 'squall';
      const fuel = Number.isFinite(def.fuelMax) ? def.fuelMax : 28;
      activeGates.setVisible(true);
      activeGates.reset();
      placeAircraft(state, TAKEOFF_START, {
        fuelMax: fuel, fuelStart: fuel, cargo: 0, crosswind: 0, hull: 100, parked: true,
      });
      run.rings = { next: 0, passed: 0, total: activeGates.centers.length };
      if (isSquall) say(run, 'Squall Line — thread 8 rings through the shear', 'info', time, 5.5);
      else say(run, 'Ring Run — thread all 10 rings in 2:40', 'info', time, 5.5);
    } else if (kind === 'courier') {
      const fuel = Number.isFinite(def.fuelMax) ? def.fuelMax : 56;
      const cargo = Number.isFinite(def.cargo) ? def.cargo : activePads.length;
      activeBeacons.setVisible(true);
      activeBeacons.reset();
      placeAircraft(state, TAKEOFF_START, {
        fuelMax: fuel, fuelStart: fuel, cargo, crosswind: 0, hull: 100, parked: true,
      });
      run.pads = { delivered: activePads.map(() => false), count: 0, next: 0, total: activePads.length };
      run.pads.next = nearestPad(run, state.pos);
      activeBeacons.setModes(run.pads.delivered, run.pads.next);
      if (def.padSet === 'dawn') say(run, 'Dawn Post — drop 5 crates before the dawn wind builds', 'info', time, 5.5);
      else say(run, 'Courier Run — drop 4 crates on the gold pads', 'info', time, 5.5);
    } else if (kind === 'landing') {
      const fuel = Number.isFinite(def.fuelMax) ? def.fuelMax : 50;
      placeAircraft(state, TAKEOFF_START, {
        fuelMax: fuel, fuelStart: fuel, cargo: 0, crosswind: 3.2, hull: 100, parked: true,
      });
      approach.setVisible(true);
      run.landing = { touch: null, phase: 'approach' };
      say(run, 'Line up for runway 18 — 3.2 m/s crosswind', 'info', time, 5.5);
    } else if (kind === 'hybrid') {
      const fuel = Number.isFinite(def.fuelMax) ? def.fuelMax : 54;
      const cargo = Number.isFinite(def.cargo) ? def.cargo : activePads.length;
      activeBeacons.setVisible(true);
      activeBeacons.reset();
      placeAircraft(state, TAKEOFF_START, {
        fuelMax: fuel, fuelStart: fuel, cargo, crosswind: 0, hull: 100, parked: true,
      });
      run.pads = { delivered: activePads.map(() => false), count: 0, next: 0, total: activePads.length };
      run.pads.next = nearestPad(run, state.pos);
      activeBeacons.setModes(run.pads.delivered, run.pads.next);
      run.landing = { touch: null, phase: 'approach' };
      say(run, 'Island Hop — drop 3 crates, then land runway 18', 'info', time, 5.5);
    }
    refreshObjective(run, state);
    return run;
  }

  function nearestPad(run, pos) {
    let best = -1;
    let bestD = Infinity;
    for (let i = 0; i < activePads.length; i += 1) {
      if (run.pads.delivered[i]) continue;
      const p = activePads[i];
      const d = Math.hypot(pos.x - p.x, pos.z - p.z);
      if (d < bestD) { bestD = d; best = i; }
    }
    return best;
  }

  function say(run, text, tone, time, dur = 2.8) {
    run.message = text;
    run.messageTone = tone;
    run.messageUntil = time + dur;
  }

  function rebuildMarkers(run, state) {
    const kind = run.def.kind;
    const markers = [];
    if (kind === 'rings') {
      const centers = activeGates.centers;
      for (let i = 0; i < centers.length; i += 1) {
        markers.push({
          x: centers[i].x, z: centers[i].z, kind: 'ring',
          done: i < run.rings.passed,
          next: run.phase === 'flying' && i === run.rings.next,
        });
      }
    } else if (kind === 'courier') {
      for (let i = 0; i < activePads.length; i += 1) {
        markers.push({
          x: activePads[i].x, z: activePads[i].z, kind: 'pad',
          done: !!(run.pads && run.pads.delivered[i]),
          next: !!run.pads && run.phase === 'flying' && i === run.pads.next,
        });
      }
    } else if (kind === 'landing') {
      markers.push({ x: RUNWAY.x, z: 150, kind: 'runway', done: !!state.grounded, next: run.timerRunning && !state.grounded });
    } else if (kind === 'hybrid') {
      const done = padsComplete(run);
      for (let i = 0; i < activePads.length; i += 1) {
        markers.push({
          x: activePads[i].x, z: activePads[i].z, kind: 'pad',
          done: !!(run.pads && run.pads.delivered[i]),
          next: !!run.pads && run.phase === 'flying' && i === run.pads.next,
        });
      }
      markers.push({
        x: RUNWAY.x, z: 150, kind: 'runway',
        done: !!state.grounded,
        next: done && !state.grounded && run.phase === 'flying',
      });
    }
    run.mapMarkers = markers;
  }

  function refreshObjective(run, state) {
    const kind = run.def.kind;
    if (!run.timerRunning) {
      run.objective = { label: 'RUNWAY 18 · TAKEOFF', progress: 0, total: 1,
        sub: 'RELEASE PARK (B) · ROTATE AT 45' };
      run.target = null;
      rebuildMarkers(run, state);
      return;
    }
    if (kind === 'rings') {
      const centers = activeGates.centers;
      const specs = activeGates.specs || [];
      const next = run.rings.next;
      if (next < centers.length) {
        const g = specs[next];
        run.objective = {
          label: `RING ${g.id} · ${g.name.toUpperCase()}`,
          progress: run.rings.passed, total: run.rings.total, sub: 'FLY THROUGH THE GOLD RING',
        };
        run.target = { pos: centers[next], label: `RING ${g.id} · ${g.name}`, kind: 'ring', bearing: true };
      } else {
        run.objective = { label: 'COURSE COMPLETE', progress: run.rings.total, total: run.rings.total, sub: '' };
        run.target = null;
      }
    } else if (kind === 'courier' || kind === 'hybrid') {
      const total = activePads.length;
      const padsDone = run.pads.next < 0 || padsComplete(run);
      if (run.pads.next >= 0 && !padsDone) {
        const p = activeBeacons.pads[run.pads.next];
        run.objective = {
          label: `PAD ${p.spec.id} · ${p.spec.name.toUpperCase()}`,
          progress: run.pads.count, total,
          sub: `UNDER ${p.spec.dropCeiling} m`,
        };
        run.target = {
          pos: p.gateCenter, label: `PAD ${p.spec.id} · ${p.spec.name}`, kind: 'pad', bearing: true,
          note: `drop under ${p.spec.dropCeiling} m`,
        };
      } else if (kind === 'hybrid') {
        if (run.timerRunning && state.grounded) {
          run.objective = { label: 'ROLL OUT · BRAKE (B)', progress: total, total: total + 1, sub: 'BRING HER TO A STOP' };
          run.target = null;
        } else {
          run.objective = {
            label: 'RUNWAY 18 · LAND AND STOP', progress: total, total: total + 1,
            sub: 'LINE UP · FLARE · TOUCH DOWN',
          };
          run.target = { pos: new THREE.Vector3(RUNWAY.x, RUNWAY.y + 5, -150), label: 'RUNWAY 18', kind: 'runway', bearing: false };
        }
      } else {
        run.objective = { label: 'ALL CRATES DELIVERED', progress: total, total, sub: '' };
        run.target = null;
      }
      run.objective.left = run.pads.count;
    } else {
      if (run.timerRunning && state.grounded) {
        run.objective = { label: 'ROLL OUT · BRAKE (B)', progress: 3, total: 3, sub: 'BRING HER TO A STOP' };
        run.target = null;
      } else {
        run.objective = { label: 'RUNWAY 18', progress: 1, total: 2, sub: 'LINE UP · FLARE · TOUCH DOWN' };
        run.target = { pos: new THREE.Vector3(RUNWAY.x, RUNWAY.y + 5, -150), label: 'RUNWAY 18', kind: 'runway', bearing: false };
      }
    }
    rebuildMarkers(run, state);
  }

  function finishWin(run, state, time) {
    if (run.phase !== 'flying') return [];
    run.phase = 'won';
    run.outcome = 'won';
    run.finishedAt = time;
    finalizeRun(run, state);
    run.score = run.score;
    run.objective.progress = run.objective.total;
    run.target = null;
    return [{ type: 'win', run }];
  }

  function lossStats(run, state, timeText) {
    const kind = run.def ? run.def.kind : 'landing';
    const hull = `${Math.round(state.hull)}%`;
    const fuel = `${Math.round(state.fuel)} l`;
    const takeoff = { label: 'TAKEOFF', value: run.takeoff ? (run.takeoff.grade || '—') : '—' };
    if (kind === 'rings') {
      const total = run.rings ? run.rings.total : 10;
      return [
        { label: 'TIME', value: timeText },
        { label: 'RINGS', value: `${run.rings ? run.rings.passed : 0} / ${total}` },
        takeoff,
        { label: 'HULL', value: hull }, { label: 'FUEL', value: fuel },
      ];
    }
    if (kind === 'courier' || kind === 'hybrid') {
      const total = run.pads ? (run.pads.total || (run.pads.delivered ? run.pads.delivered.length : 0)) : 0;
      return [
        { label: 'TIME', value: timeText },
        { label: 'CRATES', value: `${run.pads ? run.pads.count : 0} / ${total}` },
        takeoff,
        { label: 'HULL', value: hull }, { label: 'FUEL', value: fuel },
      ];
    }
    return [
      { label: 'TIME', value: timeText },
      { label: 'STAGE', value: state.grounded ? 'ROLL-OUT' : 'APPROACH' },
      takeoff,
      { label: 'HULL', value: hull }, { label: 'FUEL', value: fuel },
    ];
  }

  function finishLoss(run, state, time, payload) {
    if (run.phase !== 'flying') return [];
    run.phase = 'lost';
    run.outcome = 'lost';
    run.finishedAt = time;
    gradeTakeoff(run.takeoff);
    run.failTitle = payload.title || 'Mission failed';
    run.failCause = payload.cause || '';
    run.failTip = payload.tip || LOSS_TIPS[run.id];
    run.failKicker = payload.kicker || 'MISSION FAILED';
    run.liveScore = liveScore(run, state);
    if (payload.stats) {
      run.stats = payload.stats;
      run.score = payload.score ?? 0;
      run.grade = payload.grade ?? '—';
    } else {
      const timeUsed = run.elapsed;
      const secs = Math.max(0, timeUsed);
      const m = Math.floor(secs / 60);
      const r = secs - m * 60;
      const timeText = `${m}:${r < 10 ? '0' : ''}${r.toFixed(1)}`;
      run.stats = lossStats(run, state, timeText);
      run.score = 0;
      run.grade = '—';
    }
    return [{ type: 'lose', run }];
  }

  function crashPayload(state, run) {
    const reason = state.crashReason || 'Crashed';
    return {
      title: reason,
      cause: `The Kestrel K-7 went down doing ${Math.round(state.speed)} kts.`,
      tip: LOSS_TIPS[run.id],
    };
  }

  function updateRun(run, state, dt, flightEvents, time) {
    const fx = [];
    if (!run) return fx;
    // visuals keep animating even after the run ends
    updateVisuals(time);

    if (run.phase !== 'flying') {
      run.liveScore = run.score;
      return fx;
    }
    if (run.timerRunning) run.elapsed += dt;

    // lane timing + messages
    if (state.lane.inside) {
      if (state.lane.kind === 'gold') run.goldTime += dt;
      else if (state.lane.kind === 'lift') run.liftTime += dt;
      else if (state.lane.kind === 'head') run.headTime += dt;
    }
    for (const ev of flightEvents) {
      if (ev.type === 'liftoff') {
        run.timerRunning = true;
        run.takeoff = { grade: 'C', liftoffSpeed: ev.speed, rotateSpeed: ev.speed,
          centerlineMax: ev.centerlineMax, positiveRateDelay: 99,
          rollDistance: ev.rollDistance, duration: ev.duration, z: ev.z,
          tailStrike: !!ev.tailStrike, liftoffAt: time, positiveRateAt: 0, score: 0 };
        say(run, 'AIRBORNE — positive rate', 'good', time, 2.6);
        fx.push({ type: 'liftoff', ...ev });
        if (run.def.kind === 'landing') say(run, 'Airborne — fly the crosswind pattern, land runway 18', 'info', time, 3.5);
      } else if (ev.type === 'positiveRate') {
        if (run.takeoff) { run.takeoff.positiveRateAt = time;
          run.takeoff.positiveRateDelay = Math.max(0, time - run.takeoff.liftoffAt); }
        fx.push({ type: 'positiveRate' });
      } else if (ev.type === 'rotate' || ev.type === 'flaps' || ev.type === 'airbrake'
          || ev.type === 'tailStrike' || ev.type === 'parkingBrake') {
        fx.push(ev);
        if (ev.type === 'flaps') say(run, `FLAPS ${ev.label}`, 'info', time, 1.6);
      } else if (ev.type === 'laneEnter' && run.elapsed > 0.4) {
        if (ev.kind === 'gold') say(run, `GOLD TRADE — ${ev.name}: surge + fuel`, 'gold', time, 2.6);
        else if (ev.kind === 'lift') say(run, `UPDRAFT — ${ev.name}: free climb`, 'lift', time, 2.4);
        else if (ev.kind === 'head') say(run, `HEADWIND — ${ev.name}: drag + fuel burn`, 'head', time, 2.6);
        fx.push({ type: 'lane', kind: ev.kind });
      } else if (ev.type === 'fuelLow' || (state.fuel > 0 && state.fuel < state.fuelMax * 0.22 && !run.lowFuelWarned)) {
        run.lowFuelWarned = true;
        say(run, 'FUEL LOW — ease throttle or ride a gold lane', 'warn', time, 3.2);
        fx.push({ type: 'warn' });
      } else if (ev.type === 'fuelOut') {
        fx.push(...finishLoss(run, state, time, {
          title: 'Tank ran dry',
          cause: 'The engine coughed out with the islands still below.',
          tip: LOSS_TIPS[run.id],
        }));
        return fx;
      } else if (ev.type === 'crash') {
        state.crashReason = ev.reason;
        state.status = 'crashed';
        state.hull = 0;
        fx.push({ type: 'crash', splash: ev.splash, at: ev.at || state.pos.clone() });
        fx.push(...finishLoss(run, state, time, crashPayload(state, run)));
        return fx;
      }
    }

    // stall / overspeed warnings
    if (state.stalled && !run.wasStalled) {
      say(run, 'STALL — lower the nose and add throttle', 'warn', time, 2.6);
      fx.push({ type: 'warn' });
    }
    run.wasStalled = state.stalled;
    if (state.overspeed && !run.wasOverspeed) {
      say(run, 'OVERSPEED — ease off the boost', 'warn', time, 2.2);
    }
    run.wasOverspeed = state.overspeed;

    // global failures
    if (state.status === 'crashed') {
      state.hull = 0;
      fx.push({ type: 'crash', splash: false, at: state.pos.clone() });
      fx.push(...finishLoss(run, state, time, crashPayload(state, run)));
      return fx;
    }
    const remaining = run.timeLimit - run.elapsed;
    if (remaining <= 20 && !run.timeWarned && remaining > 0) {
      run.timeWarned = true;
      say(run, '20 seconds remaining!', 'warn', time, 2.4);
      fx.push({ type: 'warn' });
    }
    if (remaining <= 0) {
      fx.push(...finishLoss(run, state, time, {
        title: 'Out of time',
        cause: run.def.kind === 'landing' ? 'The crosswind didn\'t wait — time expired on final.' : 'The clock ran out with the job unfinished.',
        tip: LOSS_TIPS[run.id],
      }));
      return fx;
    }

    // mission logic
    const kind = run.def.kind;
    if (kind === 'rings') {
      const next = run.rings.next;
      const passRadius = run.def.ringSet === 'squall' ? SQUALL_RING_PASS_RADIUS : RING_PASS_RADIUS;
      if (next < activeGates.centers.length && state.status === 'flying') {
        const d = state.pos.distanceTo(activeGates.centers[next]);
        if (d < passRadius + 1.5) {
          activeGates.setPassed(next);
          run.rings.passed = next + 1;
          run.rings.next = next + 1;
          fx.push({ type: 'ringPass', index: next });
          if (run.rings.passed >= activeGates.centers.length) {
            refreshObjective(run, state);
            fx.push(...finishWin(run, state, time));
            return fx;
          }
          say(run, `Ring ${next + 1} cleared — ${activeGates.centers.length - run.rings.passed} to go`, 'good', time, 2.0);
        }
      }
      refreshObjective(run, state);
    } else if (kind === 'courier') {
      if (state.status === 'flying') {
        for (let i = 0; i < activeBeacons.pads.length; i += 1) {
          if (run.pads.delivered[i]) continue;
          const p = activeBeacons.pads[i];
          const hd = Math.hypot(state.pos.x - p.spec.x, state.pos.z - p.spec.z);
          if (hd < COURIER_DROP_RADIUS && state.pos.y < p.dropY && state.pos.y > p.y + 6) {
            run.pads.delivered[i] = true;
            run.pads.count += 1;
            state.cargo = Math.max(0, state.cargo - 1);
            fx.push({ type: 'crateDrop', pad: i, padPos: new THREE.Vector3(p.spec.x, p.y + 34, p.spec.z) });
            if (run.pads.count >= activePads.length) {
              run.pads.next = -1;
              activeBeacons.setModes(run.pads.delivered, -1);
              refreshObjective(run, state);
              fx.push(...finishWin(run, state, time));
              return fx;
            }
            run.pads.next = nearestPad(run, state.pos);
            activeBeacons.setModes(run.pads.delivered, run.pads.next);
            say(run, `Crate delivered to Pad ${p.spec.id} — ${activePads.length - run.pads.count} left`, 'good', time, 2.4);
            break;
          }
        }
      }
      refreshObjective(run, state);
    } else if (kind === 'hybrid') {
      if (!padsComplete(run) && run.pads.next >= 0) {
        // Phase 1: drop all crates on the three hilltop pads.
        if (state.status === 'flying') {
          for (let i = 0; i < activeBeacons.pads.length; i += 1) {
            if (run.pads.delivered[i]) continue;
            const p = activeBeacons.pads[i];
            const hd = Math.hypot(state.pos.x - p.spec.x, state.pos.z - p.spec.z);
            if (hd < COURIER_DROP_RADIUS && state.pos.y < p.dropY && state.pos.y > p.y + 6) {
              run.pads.delivered[i] = true;
              run.pads.count += 1;
              state.cargo = Math.max(0, state.cargo - 1);
              fx.push({ type: 'crateDrop', pad: i, padPos: new THREE.Vector3(p.spec.x, p.y + 34, p.spec.z) });
              if (run.pads.count >= activePads.length) {
                run.pads.next = -1;
                activeBeacons.setModes(run.pads.delivered, -1);
                say(run, 'All crates dropped — land on runway 18 and stop', 'good', time, 3.2);
                break;
              }
              run.pads.next = nearestPad(run, state.pos);
              activeBeacons.setModes(run.pads.delivered, run.pads.next);
              say(run, `Crate delivered to Pad ${p.spec.id} — ${activePads.length - run.pads.count} left`, 'good', time, 2.4);
              break;
            }
          }
        }
        refreshObjective(run, state);
      } else {
        // Phase 2: land runway 18, roll out and brake to a stop (phase stays 'flying' until stopped).
        if (run.timerRunning && (state.grounded || state.status === 'stopped')) {
          if (run.landing.phase === 'approach') run.landing.phase = 'rollout';
          refreshObjective(run, state);
          if (state.status === 'stopped') {
            fx.push(...finishWin(run, state, time));
            return fx;
          }
        }
        refreshObjective(run, state);
      }
    } else {
      // Crosswind Landing
      if (run.timerRunning && (state.grounded || state.status === 'stopped')) {
        if (run.landing.phase === 'approach') run.landing.phase = 'rollout';
        refreshObjective(run, state);
        if (state.status === 'stopped') {
          fx.push(...finishWin(run, state, time));
          return fx;
        }
      }
      refreshObjective(run, state);
    }

    run.liveScore = liveScore(run, state);
    return fx;
  }

  // handled outside updateRun for contact events detected by the game
  api.onTouchdown = (run, state, time, touchdown) => {
    if (!run || !run.def || run.phase !== 'flying') return [];
    // Record the landing for every kind; rings/courier never reach touchdown mid-run (canLand false).
    run.landing = run.landing || { touch: null, phase: 'approach' };
    run.landing.touch = touchdown;
    run.landing.phase = 'rollout';
    run.landings += 1;
    say(run, `${touchdown.quality} touchdown! ${touchdown.sink.toFixed(1)} m/s — brake with B`, 'good', time, 4.2);
    return [{ type: 'touchdown', touchdown }];
  };
  api.onCrash = (run, state, time, contact) => {
    if (!run || run.phase !== 'flying') return [];
    state.crashReason = contact.reason;
    state.status = 'crashed';
    state.hull = 0;
    const fx = [{ type: 'crash', splash: !!contact.splash, at: contact.at || state.pos.clone() }];
    fx.push(...finishLoss(run, state, time, crashPayload(state, run)));
    return fx;
  };

  return api;
}
