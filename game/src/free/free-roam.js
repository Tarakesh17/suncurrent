// Free Flight rules: no clock, no fail. Landmarks, wind tokens, lanes, landings and the flight log.
import * as THREE from 'three';
import { POIS } from '../data/pois.js';
import { FREE_TOKENS, TOKEN_RADIUS, TOKEN_FUEL, TOKEN_POINTS } from '../data/wind-tokens.js';
import { RUNWAY } from '../data/islands.js';
import { placeAircraft } from '../aircraft/aircraft-state.js';
import { gradeTakeoff } from '../missions/mission-score.js';
import { banner } from '../ui/hud-guidance.js';
import { buildFreeTokens } from './free-tokens.js';

// Free Flight starts parked on runway 18 (spec §3.5); the export name is kept for probes.
export const FREE_START = { x: 40, y: RUNWAY.y + 1.56, z: -225, heading: 180, speed: 0, throttle: 0 };
export const FREE_FUEL = 120;
export const FREE_DEF = {
  num: 'FREE',
  title: 'Free Flight',
  short: 'Free Flight',
  kind: 'free',
  accent: '#5af0dc',
  tagline: 'Open skies over the Halcyon Isles',
};

const FALLBACK_STORE = {
  isDiscovered: () => false,
  discover: () => false,
  getBestLog: () => null,
  recordLog: () => false,
};

function num(value, fallback = 0) {
  return Number.isFinite(value) ? value : fallback;
}

function countTrue(arr) {
  if (!Array.isArray(arr)) return 0;
  let n = 0;
  for (const v of arr) if (v) n += 1;
  return n;
}

export function createFreeRoam({ world, scene, store } = {}) {
  const storeRef = store || FALLBACK_STORE;
  const tokens = buildFreeTokens(scene || (world && world.scene) || null);
  const laneTotal = world && world.laneField && world.laneField.paths ? world.laneField.paths.length : 9;
  let lanesSeen = new Set();

  function say(run, text, tone, time, dur = 2.8) {
    run.message = text;
    run.messageTone = tone || 'info';
    run.messageUntil = num(time) + dur;
  }

  // Debrief grid (exactly 6 cells): distance, landmarks, tokens, takeoff, landing, landings.
  function buildStats(run) {
    const log = run.freeLog || {};
    const dist = num(log.distance);
    const tk = run.takeoff;
    const landing = run.touchdown && run.touchdown.quality ? run.touchdown.quality : '—';
    return [
      { label: 'DISTANCE', value: `${(dist / 1000).toFixed(1)} km` },
      { label: 'LANDMARKS', value: `${countTrue(run.discovered)} / ${POIS.length}` },
      { label: 'TOKENS', value: `${num(log.tokens)} / ${FREE_TOKENS.length}` },
      { label: 'TAKEOFF', value: tk ? `${tk.grade || '—'} · ${Math.round(tk.liftoffSpeed || 0)} kt` : '—' },
      { label: 'LANDING', value: landing },
      { label: 'LANDINGS', value: `${num(log.landings)}` },
    ];
  }

  function computeScore(run, state) {
    const log = run.freeLog || {};
    const raw = num(state.distanceFlown) / 20
      + num(state.topSpeed) * 2
      + num(log.discoveries) * 400
      + num(log.tokens) * TOKEN_POINTS
      + num(log.landings) * 250;
    return Number.isFinite(raw) ? Math.round(raw) : 0;
  }

  function refreshObjective(run, state) {
    if (!run || !state) return run;
    // Parked (or stopped): the free card shows the takeoff / park instructions, not a landmark.
    if (!run.timerRunning || state.status === 'parked' || state.status === 'stopped') {
      const afterLanding = !!(run.freeLog && run.freeLog.landings > 0);
      run.objective = afterLanding
        ? { label: 'PARKED · RUNWAY 18', progress: 0, total: 1, sub: 'ENTER ENDS FLIGHT · X TAKES OFF AGAIN' }
        : { label: 'RUNWAY 18 · TAKEOFF', progress: 0, total: 1, sub: 'RELEASE PARK (B) · ROTATE AT 45' };
      run.target = null;
      run.nearest = null;
      return run;
    }
    let bestIdx = -1;
    let bestDist = Infinity;
    let discoveredCount = 0;
    for (let i = 0; i < POIS.length; i += 1) {
      if (run.discovered && run.discovered[i]) {
        discoveredCount += 1;
        continue;
      }
      const focus = run.pois && run.pois[i] ? run.pois[i].focus : null;
      if (!focus || !state.pos) continue;
      const d = state.pos.distanceTo(focus);
      if (d < bestDist) { bestDist = d; bestIdx = i; }
    }
    if (run.freeLog) run.freeLog.discoveries = discoveredCount;
    const tokenCount = run.freeLog ? num(run.freeLog.tokens) : 0;
    if (bestIdx >= 0) {
      const spec = POIS[bestIdx];
      run.target = { pos: run.pois[bestIdx].focus.clone(), label: spec.name, kind: 'poi', bearing: true };
      run.nearest = { id: spec.id, name: spec.name, dist: Math.round(bestDist) };
      run.objective = {
        label: spec.name.toUpperCase(),
        progress: discoveredCount,
        total: POIS.length,
        sub: `LANDMARKS ${discoveredCount}/${POIS.length} · TOKENS ${tokenCount}/${FREE_TOKENS.length}`,
      };
    } else {
      run.target = null;
      run.nearest = null;
      run.objective = {
        label: 'ALL LANDMARKS FOUND',
        progress: POIS.length,
        total: POIS.length,
        sub: `TOKENS ${tokenCount}/${FREE_TOKENS.length}`,
      };
    }
    return run;
  }

  function start(state, time, presetId = 'day', presetLabel) {
    const pid = presetId || 'day';
    placeAircraft(state, FREE_START, { fuelMax: FREE_FUEL, fuelStart: FREE_FUEL, cargo: 0, crosswind: 0, hull: 100, parked: true });
    tokens.reset();
    tokens.setVisible(true);
    lanesSeen = new Set();
    api.active = true;

    const discoveredFlags = POIS.map((p) => storeRef.isDiscovered(p.id));
    const initialCount = countTrue(discoveredFlags);
    const run = {
      id: 'free',
      def: FREE_DEF,
      phase: 'flying',
      outcome: null,
      elapsed: 0,
      timeLimit: Infinity,
      score: 0,
      liveScore: 0,
      grade: '—',
      scoreParts: null,
      message: '',
      messageTone: 'info',
      messageUntil: 0,
      hint: '',
      hintText: '',
      banner: null,
      bannerAt: 0,
      bannerUntil: 0,
      target: null,
      objective: { label: '', progress: 0, total: POIS.length, sub: '' },
      goldTime: 0,
      liftTime: 0,
      headTime: 0,
      lowFuelWarned: false,
      timeWarned: false,
      wasStalled: false,
      wasOverspeed: false,
      rings: null,
      pads: null,
      landing: null,
      timerRunning: false,
      takeoff: null,
      landings: 0,
      winTitle: 'Free Flight Log',
      blurb: '',
      stats: [],
      failTitle: '',
      failCause: '',
      failTip: '',
      failKicker: '',
      finishedAt: 0,
      presetId: pid,
      presetLabel: presetLabel || String(pid).toUpperCase(),
      touchdown: null,
      pois: POIS.map((spec) => ({
        id: spec.id,
        name: spec.name,
        kind: spec.kind,
        x: spec.x,
        z: spec.z,
        focus: new THREE.Vector3(spec.x, spec.focusY, spec.z),
        radius: spec.radius,
        flyThrough: !!spec.flyThrough,
        discovered: storeRef.isDiscovered(spec.id),
      })),
      discovered: discoveredFlags,
      tokensCollected: FREE_TOKENS.map(() => false),
      tokenSpecs: FREE_TOKENS,
      nearest: null,
      freeLog: {
        distance: 0,
        topSpeed: 0,
        duration: 0,
        discoveries: initialCount,
        newDiscoveries: 0,
        tokens: 0,
        landings: 0,
        lanes: 0,
        score: 0,
        crashed: false,
        reason: '',
      },
      freeEnded: false,
      logImproved: false,
      bestLog: null,
      laneTotal,
    };
    api.run = run;
    refreshObjective(run, state);
    run.stats = buildStats(run);
    void time;
    return run;
  }

  function finish(run, state, time, { landed = false, reason = '' } = {}) {
    if (!run || run.freeEnded) return [];
    run.freeEnded = true;
    run.phase = 'ended';
    run.outcome = landed ? 'won' : 'lost';
    run.finishedAt = num(time);
    gradeTakeoff(run.takeoff);
    const log = run.freeLog;
    if (!log) return [];
    const finalReason = landed ? '' : (reason || 'Crashed');

    log.distance = num(state.distanceFlown);
    log.topSpeed = num(state.topSpeed);
    log.duration = num(run.elapsed);
    log.crashed = !landed;
    log.reason = finalReason;
    const score = computeScore(run, state);
    log.score = score;
    run.score = score;
    run.liveScore = score;
    run.stats = buildStats(run);

    if (landed) {
      run.winTitle = 'Flight Log';
      const grade = run.takeoff ? (run.takeoff.grade || '—') : '—';
      const n = num(log.landings);
      run.blurb = `No clock, no fail — takeoff ${grade}, ${n} ${n === 1 ? 'landing' : 'landings'} in the log.`;
      run.failTitle = '';
      run.failCause = '';
      run.failTip = '';
      run.failKicker = '';
    } else {
      run.winTitle = 'Flight Log';
      run.blurb = `Went down: ${finalReason}. Every flight writes a line in the log.`;
      run.failTitle = finalReason;
      run.failCause = `The Kestrel K-7 went down after ${num(run.elapsed).toFixed(1)}s and ${(log.distance / 1000).toFixed(1)} km.`;
      run.failTip = 'Free flight: no clock, no fail — press R to fly again.';
      run.failKicker = 'FLIGHT ENDED';
    }

    run.logImproved = storeRef.recordLog({ ...log, presetId: run.presetId });
    run.bestLog = storeRef.getBestLog();
    return [{ type: 'freeEnd', landed, reason: finalReason, run, improved: run.logImproved }];
  }

  function update(state, dt, flightEvents, time) {
    const fx = [];
    // tokens keep animating even after a run ends or between runs
    tokens.update(time);
    const run = api.run;
    if (!run) return fx;

    if (run.phase !== 'flying') {
      run.liveScore = run.score;
      return fx;
    }

    if (run.timerRunning) run.elapsed += Number.isFinite(dt) ? dt : 0;
    const log = run.freeLog;
    log.distance = num(state.distanceFlown);
    log.topSpeed = num(state.topSpeed);
    log.duration = run.elapsed;

    for (const ev of flightEvents || []) {
      if (!ev) continue;
      if (ev.type === 'liftoff') {
        run.timerRunning = true;
        run.takeoff = { grade: 'C', liftoffSpeed: ev.speed, rotateSpeed: ev.speed,
          centerlineMax: ev.centerlineMax, positiveRateDelay: 99,
          rollDistance: ev.rollDistance, duration: ev.duration, z: ev.z,
          tailStrike: !!ev.tailStrike, liftoffAt: time, positiveRateAt: 0, score: 0 };
        say(run, 'AIRBORNE — positive rate', 'good', time, 2.6);
        fx.push({ type: 'liftoff', ...ev });
      } else if (ev.type === 'positiveRate') {
        if (run.takeoff) { run.takeoff.positiveRateAt = time;
          run.takeoff.positiveRateDelay = Math.max(0, time - run.takeoff.liftoffAt); }
        fx.push({ type: 'positiveRate' });
      } else if (ev.type === 'rotate' || ev.type === 'flaps' || ev.type === 'airbrake'
          || ev.type === 'tailStrike' || ev.type === 'parkingBrake') {
        fx.push(ev);
        if (ev.type === 'flaps') say(run, `FLAPS ${ev.label}`, 'info', time, 1.6);
      } else if (ev.type === 'parked') {
        // auto-latched back to parked at rest on the runway (aborted takeoff or re-park)
        say(run, 'Parked — X takes off again', 'good', time, 3.2);
        fx.push(ev);
      } else if (ev.type === 'laneEnter') {
        if (run.elapsed > 0.4) {
          if (ev.kind === 'gold') say(run, `GOLD TRADE — ${ev.name}: surge + fuel`, 'gold', time, 2.6);
          else if (ev.kind === 'lift') say(run, `UPDRAFT — ${ev.name}: free climb`, 'lift', time, 2.4);
          else if (ev.kind === 'head') say(run, `HEADWIND — ${ev.name}: drag + fuel burn`, 'head', time, 2.6);
          fx.push({ type: 'lane', kind: ev.kind });
          const key = ev.name || ev.kind || 'lane';
          if (!lanesSeen.has(key)) {
            lanesSeen.add(key);
            log.lanes = lanesSeen.size;
          }
        }
      } else if (ev.type === 'overspeed') {
        say(run, 'OVERSPEED — ease off the boost', 'warn', time, 2.2);
      } else if (ev.type === 'fuelLow' || (state.fuel > 0 && state.fuel < state.fuelMax * 0.22 && !run.lowFuelWarned)) {
        run.lowFuelWarned = true;
        say(run, 'FUEL LOW — glide to a strip or find a wind token', 'warn', time, 3.2);
        fx.push({ type: 'warn' });
      } else if (ev.type === 'fuelOut') {
        say(run, 'ENGINE OUT — glide for a strip or a token', 'warn', time, 3.4);
        fx.push({ type: 'warn' });
      } else if (ev.type === 'crash') {
        state.crashReason = ev.reason || 'Crashed';
        state.status = 'crashed';
        state.hull = 0;
        fx.push({ type: 'crash', splash: !!ev.splash, at: ev.at || state.pos.clone() });
        fx.push(...finish(run, state, time, { landed: false, reason: ev.reason || 'Crashed' }));
        return fx;
      }
    }

    // stall / overspeed warnings
    if (state.stalled && !run.wasStalled) {
      say(run, 'STALL — lower the nose and add throttle', 'warn', time, 2.6);
      fx.push({ type: 'warn' });
    }
    run.wasStalled = !!state.stalled;
    if (state.overspeed && !run.wasOverspeed) {
      say(run, 'OVERSPEED — ease off the boost', 'warn', time, 2.2);
    }
    run.wasOverspeed = !!state.overspeed;

    // safety net: a crash flagged on state but not delivered as an event
    if (state.status === 'crashed') {
      state.hull = 0;
      fx.push(...finish(run, state, time, { landed: false, reason: state.crashReason || 'Crashed' }));
      return fx;
    }

    // landmark discoveries
    for (let i = 0; i < POIS.length; i += 1) {
      if (run.discovered[i]) continue;
      const spec = POIS[i];
      let hit = false;
      if (spec.flyThrough) {
        const hd = Math.hypot(state.pos.x - spec.x, state.pos.z - spec.z);
        hit = hd < 24 && Math.abs(state.pos.y - spec.focusY) < 18;
      } else {
        const radius = Number.isFinite(spec.radius) ? spec.radius : 120;
        const focus = run.pois[i].focus;
        hit = state.pos.distanceTo(focus) < radius;
      }
      if (!hit) continue;
      run.discovered[i] = true;
      run.pois[i].discovered = true;
      storeRef.discover(spec.id);
      const count = countTrue(run.discovered);
      log.discoveries = count;
      log.newDiscoveries += 1;
      fx.push({
        type: 'discover',
        index: i,
        poi: { id: spec.id, name: spec.name, x: spec.x, z: spec.z, focusY: spec.focusY },
      });
      say(run, `DISCOVERY — ${spec.name.toUpperCase()}`, 'good', time, 2.8);
      banner(run, `DISCOVERED · ${count}/${POIS.length}`, spec.name, '#5af0dc', time, 2.2);
    }

    // wind tokens
    for (let i = 0; i < FREE_TOKENS.length; i += 1) {
      if (run.tokensCollected[i]) continue;
      const spec = FREE_TOKENS[i];
      const dx = state.pos.x - spec.x;
      const dy = state.pos.y - spec.y;
      const dz = state.pos.z - spec.z;
      if (dx * dx + dy * dy + dz * dz >= TOKEN_RADIUS * TOKEN_RADIUS) continue;
      run.tokensCollected[i] = true;
      tokens.collect(i);
      log.tokens += 1;
      state.fuel = Math.min(state.fuelMax, state.fuel + TOKEN_FUEL);
      fx.push({ type: 'token', index: i, pos: [spec.x, spec.y, spec.z], fuel: TOKEN_FUEL });
      banner(run, `WIND TOKEN ${log.tokens}/${FREE_TOKENS.length}`, '+10 L FUEL · +150 PTS', '#ffd257', time, 2.0);
      say(run, `WIND TOKEN — ${spec.name}: +10 fuel`, 'gold', time, 2.4);
    }

    // nearest undiscovered landmark + objective
    refreshObjective(run, state);

    // live score
    const score = computeScore(run, state);
    log.score = score;
    run.score = score;
    run.liveScore = score;
    run.stats = buildStats(run);

    // landing-stop parks and refuels — it does NOT end the flight; ENTER while parked logs it
    if (state.status === 'stopped') {
      state.status = 'parked'; state.parkingBrake = true; state.speed = 0; state.throttle = 0;
      say(run, 'Parked — refuelled. ENTER ends the flight · X takes off again', 'good', time, 5.0);
      fx.push({ type: 'parked' });
      return fx;
    }

    return fx;
  }

  function onTouchdown(run, state, time, touchdown) {
    if (!run || run.id !== 'free' || run.phase !== 'flying' || run.freeEnded) return [];
    run.touchdown = touchdown;
    run.freeLog.landings += 1;
    run.landings = num(run.landings) + 1;
    state.fuel = state.fuelMax;
    say(run, 'Touchdown — refuelled to full. Brake with B', 'good', time, 3.2);
    return [{ type: 'touchdown', touchdown }, { type: 'refuel' }];
  }

  function onCrash(run, state, time, contact) {
    if (!run || run.id !== 'free' || run.freeEnded) return [];
    const c = contact || {};
    state.crashReason = c.reason || 'Crashed';
    state.status = 'crashed';
    state.hull = 0;
    const fx = [{ type: 'crash', splash: !!c.splash, at: c.at || state.pos.clone() }];
    fx.push(...finish(run, state, time, { landed: false, reason: state.crashReason }));
    return fx;
  }

  function setPreset(id, label, time) {
    const run = api.run;
    if (!run) return run;
    run.presetId = id;
    run.presetLabel = label || String(id).toUpperCase();
    if (Number.isFinite(time)) say(run, `SKY — ${run.presetLabel}`, 'info', time, 2.4);
    return run;
  }

  function animate(time) {
    tokens.update(time);
  }

  function hideAll() {
    tokens.setVisible(false);
  }

  function stop() {
    api.active = false;
    api.run = null;
    lanesSeen = new Set();
    tokens.setVisible(false);
  }

  const api = {
    active: false,
    run: null,
    store: storeRef,
    tokens,
    laneTotal,
    start,
    update,
    onTouchdown,
    onCrash,
    finish,
    // Explicit end from the debrief path: player pressed ENTER while parked after landing.
    endFlight: (run, state, time) => finish(run, state, time, { landed: true }),
    setPreset,
    animate,
    hideAll,
    stop,
    say,
    refreshObjective,
  };

  return api;
}
