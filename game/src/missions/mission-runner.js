// Mission rules for all three sorties: Ring Run, Courier Run and Crosswind Landing.
// Owns the mission timer, objectives, target hand-off, scoring calls and flight-event messages.
import * as THREE from 'three';
import { RING_START, RING_COURSE, RING_PASS_RADIUS, RING_TIME_LIMIT } from '../data/ring-course.js';
import { COURIER_START, COURIER_PADS } from '../data/courier-pads.js';
import { RUNWAY } from '../data/islands.js';
import { MISSION_BY_ID } from '../data/missions.js';
import { groundHeight } from '../world/terrain-height.js';
import { placeAircraft } from '../aircraft/aircraft-state.js';
import { buildRingGates } from './ring-gates.js';
import { buildCourierBeacons } from './courier-beacons.js';
import { buildApproachMarkers } from './approach-markers.js';
import { liveScore, finalizeRun } from './mission-score.js';

const LANDING_START = { x: 40, y: 126, z: -790, heading: 180, speed: 62, throttle: 0.58 };
const LANDING_LIMIT = 120;
const COURIER_LIMIT = 210;
const COURIER_DROP_RADIUS = 56;

const LOSS_TIPS = {
  rings: 'Thread the gold lane through Mango Shoal for a speed surge, and keep the timer in mind.',
  courier: 'Drop below each pad\'s gold ring; ride the gold trade lanes to recover fuel.',
  landing: 'Line up early, crab into the wind, and ease the throttle back for a gentle flare.',
};

export function createMissionRunner(scene) {
  const gates = buildRingGates(scene);
  const beacons = buildCourierBeacons(scene);
  const approach = buildApproachMarkers(scene);
  gates.setVisible(false);
  beacons.setVisible(false);
  approach.setVisible(false);

  const api = {
    gates, beacons, approach,
    run: null,
    start(id, state, time) {
      const run = createRun(id, state, time);
      api.run = run;
      return run;
    },
    update(state, dt, flightEvents, time) { return updateRun(api.run, state, dt, flightEvents, time); },
    say(run, text, tone, time, dur = 2.8) { say(run, text, tone, time, dur); },
    refresh(run, state) { refreshObjective(run, state); },
    animate(time) { gates.update(time); beacons.update(time); approach.update(time); },
    hideAll() { gates.setVisible(false); beacons.setVisible(false); approach.setVisible(false); },
    finishWin(run, state, time) { return finishWin(run, state, time); },
    finishLoss(run, state, time, payload) { return finishLoss(run, state, time, payload); },
  };

  function createRun(id, state, time) {
    const def = MISSION_BY_ID[id];
    const run = {
      id, def, phase: 'flying', outcome: null, elapsed: 0, timeLimit: 150,
      score: 0, liveScore: 0, grade: 'C', scoreParts: null,
      message: '', messageTone: 'info', messageUntil: 0, hint: '',
      target: null, objective: { label: '', progress: 0, total: 1, sub: '' },
      goldTime: 0, liftTime: 0, headTime: 0, lowFuelWarned: false, timeWarned: false,
      wasStalled: false, wasOverspeed: false,
      rings: null, pads: null, landing: null,
      winTitle: '', blurb: '', stats: [], failTitle: '', failCause: '', failTip: '',
      timeLimit: id === 'rings' ? RING_TIME_LIMIT : id === 'courier' ? COURIER_LIMIT : LANDING_LIMIT,
      finishedAt: 0,
    };
    gates.setVisible(id === 'rings');
    beacons.setVisible(id === 'courier');
    approach.setVisible(id === 'landing');

    if (id === 'rings') {
      gates.reset();
      placeAircraft(state, RING_START, { fuelMax: 28, fuelStart: 28, cargo: 0, crosswind: 0, hull: 100 });
      run.rings = { next: 0, passed: 0, total: RING_COURSE.length };
      say(run, 'Ring Run — thread all 10 gold rings before the clock runs out', 'info', time, 5.5);
    } else if (id === 'courier') {
      beacons.reset();
      placeAircraft(state, { ...COURIER_START, heading: 318 }, { fuelMax: 56, fuelStart: 56, cargo: COURIER_PADS.length, crosswind: 0, hull: 100 });
      run.pads = { delivered: COURIER_PADS.map(() => false), count: 0, next: 0 };
      run.pads.next = nearestPad(run, state.pos);
      beacons.setModes(run.pads.delivered, run.pads.next);
      say(run, 'Courier Run — drop all 4 crates below the gold rings', 'info', time, 5.5);
    } else {
      placeAircraft(state, LANDING_START, { fuelMax: 50, fuelStart: 50, cargo: 0, crosswind: 3.2, hull: 100 });
      run.landing = { touch: null, phase: 'approach' };
      say(run, 'Crosswind Landing — runway 18, wind from the west at 3.2 m/s', 'info', time, 5.5);
    }
    refreshObjective(run, state);
    return run;
  }

  function nearestPad(run, pos) {
    let best = -1;
    let bestD = Infinity;
    for (let i = 0; i < COURIER_PADS.length; i += 1) {
      if (run.pads.delivered[i]) continue;
      const p = beacons.pads[i];
      const d = Math.hypot(pos.x - p.spec.x, pos.z - p.spec.z);
      if (d < bestD) { bestD = d; best = i; }
    }
    return best;
  }

  function say(run, text, tone, time, dur = 2.8) {
    run.message = text;
    run.messageTone = tone;
    run.messageUntil = time + dur;
  }

  function refreshObjective(run, state) {
    if (run.id === 'rings') {
      const next = run.rings.next;
      if (next < RING_COURSE.length) {
        const g = RING_COURSE[next];
        run.objective = { label: `RING ${g.id} · ${g.name.toUpperCase()}`, progress: run.rings.passed, total: run.rings.total, sub: 'FLY THROUGH THE GOLD RING' };
        run.target = { pos: gates.centers[next], label: `RING ${g.id} · ${g.name}`, kind: 'ring', bearing: true };
      } else {
        run.objective = { label: 'COURSE COMPLETE', progress: 10, total: 10, sub: '' };
        run.target = null;
      }
    } else if (run.id === 'courier') {
      const left = run.pads.count;
      if (run.pads.next >= 0) {
        const p = beacons.pads[run.pads.next];
        run.objective = { label: `PAD ${p.spec.id} · ${p.spec.name.toUpperCase()}`, progress: run.pads.count, total: 4, sub: `DROP BELOW ${p.spec.dropCeiling} m` };
        run.target = { pos: p.gateCenter, label: `PAD ${p.spec.id} · ${p.spec.name}`, kind: 'pad', bearing: true, note: `drop under ${p.spec.dropCeiling} m` };
      } else {
        run.objective = { label: 'ALL CRATES DELIVERED', progress: 4, total: 4, sub: '' };
        run.target = null;
      }
      run.objective.left = left;
    } else {
      if (state.grounded) {
        run.objective = { label: 'ROLL OUT · BRAKE (S)', progress: 3, total: 3, sub: 'BRING HER TO A STOP' };
        run.target = null;
      } else {
        run.objective = { label: 'RUNWAY 18 · KESTREL CAY', progress: 1, total: 2, sub: 'LINE UP · FLARE · TOUCH DOWN' };
        run.target = { pos: new THREE.Vector3(RUNWAY.x, RUNWAY.y + 5, -150), label: 'RUNWAY 18', kind: 'runway', bearing: false };
      }
    }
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

  function finishLoss(run, state, time, payload) {
    if (run.phase !== 'flying') return [];
    run.phase = 'lost';
    run.outcome = 'lost';
    run.finishedAt = time;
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
      run.stats = run.id === 'rings'
        ? [{ label: 'TIME', value: timeText }, { label: 'RINGS', value: `${run.rings.passed} / 10` }, { label: 'HULL', value: `${Math.round(state.hull)}%` }, { label: 'FUEL', value: `${Math.round(state.fuel)} l` }]
        : run.id === 'courier'
          ? [{ label: 'TIME', value: timeText }, { label: 'CRATES', value: `${run.pads ? run.pads.count : 0} / 4` }, { label: 'HULL', value: `${Math.round(state.hull)}%` }, { label: 'FUEL', value: `${Math.round(state.fuel)} l` }]
          : [{ label: 'TIME', value: timeText }, { label: 'STAGE', value: state.grounded ? 'ROLL-OUT' : 'APPROACH' }, { label: 'HULL', value: `${Math.round(state.hull)}%` }, { label: 'FUEL', value: `${Math.round(state.fuel)} l` }];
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
    gates.update(time);
    beacons.update(time);
    approach.update(time);

    if (run.phase !== 'flying') {
      run.liveScore = run.score;
      return fx;
    }
    run.elapsed += dt;

    // lane timing + messages
    if (state.lane.inside) {
      if (state.lane.kind === 'gold') run.goldTime += dt;
      else if (state.lane.kind === 'lift') run.liftTime += dt;
      else if (state.lane.kind === 'head') run.headTime += dt;
    }
    for (const ev of flightEvents) {
      if (ev.type === 'laneEnter' && run.elapsed > 0.4) {
        if (ev.kind === 'gold') say(run, `GOLD TRADE — ${ev.name}: surge + fuel refill`, 'gold', time, 2.6);
        else if (ev.kind === 'lift') say(run, `UPDRAFT — ${ev.name}: free climb`, 'lift', time, 2.4);
        else if (ev.kind === 'head') say(run, `HEADWIND — ${ev.name}: drag + extra fuel burn`, 'head', time, 2.6);
        fx.push({ type: 'lane', kind: ev.kind });
      } else if (ev.type === 'fuelLow' || (state.fuel > 0 && state.fuel < state.fuelMax * 0.22 && !run.lowFuelWarned)) {
        run.lowFuelWarned = true;
        say(run, 'FUEL LOW — ease the throttle or ride a gold lane', 'warn', time, 3.2);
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
        cause: run.id === 'landing' ? 'The crosswind didn\'t wait — time expired on final.' : 'The clock ran out with the job unfinished.',
        tip: LOSS_TIPS[run.id],
      }));
      return fx;
    }

    // mission logic
    if (run.id === 'rings') {
      const next = run.rings.next;
      if (next < gates.centers.length && state.status === 'flying') {
        const d = state.pos.distanceTo(gates.centers[next]);
        if (d < RING_PASS_RADIUS + 1.5) {
          gates.setPassed(next);
          run.rings.passed = next + 1;
          run.rings.next = next + 1;
          fx.push({ type: 'ringPass', index: next });
          if (run.rings.passed >= gates.centers.length) {
            refreshObjective(run, state);
            fx.push(...finishWin(run, state, time));
            return fx;
          }
          say(run, `Ring ${next + 1} cleared — ${gates.centers.length - run.rings.passed} to go`, 'good', time, 2.0);
        }
      }
      refreshObjective(run, state);
    } else if (run.id === 'courier') {
      if (state.status === 'flying') {
        for (let i = 0; i < beacons.pads.length; i += 1) {
          if (run.pads.delivered[i]) continue;
          const p = beacons.pads[i];
          const hd = Math.hypot(state.pos.x - p.spec.x, state.pos.z - p.spec.z);
          if (hd < COURIER_DROP_RADIUS && state.pos.y < p.dropY && state.pos.y > p.y + 6) {
            run.pads.delivered[i] = true;
            run.pads.count += 1;
            state.cargo = Math.max(0, state.cargo - 1);
            fx.push({ type: 'crateDrop', pad: i, padPos: new THREE.Vector3(p.spec.x, p.y + 34, p.spec.z) });
            if (run.pads.count >= COURIER_PADS.length) {
              run.pads.next = -1;
              beacons.setModes(run.pads.delivered, -1);
              refreshObjective(run, state);
              fx.push(...finishWin(run, state, time));
              return fx;
            }
            run.pads.next = nearestPad(run, state.pos);
            beacons.setModes(run.pads.delivered, run.pads.next);
            say(run, `Crate delivered to Pad ${p.spec.id} — ${COURIER_PADS.length - run.pads.count} left`, 'good', time, 2.4);
            break;
          }
        }
      }
      refreshObjective(run, state);
    } else if (run.id === 'landing') {
      if (state.grounded || state.status === 'stopped') {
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
    if (!run || run.id !== 'landing') return [];
    run.landing.touch = touchdown;
    say(run, `${touchdown.quality} touchdown! ${touchdown.sink.toFixed(1)} m/s — brake with S`, 'good', time, 4.2);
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
