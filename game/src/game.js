// Game orchestrator: boots the renderer, world, aircraft, HUD and screens; runs the title attract
// flight, mission loop, pause flow and debrief hand-off. Also exposes staging hooks for shot mode.
import * as THREE from 'three';
import { SETTINGS } from './core/settings.js';
import { createInput } from './core/input.js';
import { createAudio } from './core/audio.js';
import { createBestStore } from './core/storage.js';
import { createRenderer } from './core/renderer-setup.js';
import { DEG, clamp } from './core/math-helpers.js';
import { buildWorld } from './world/world-builder.js';
import { buildAircraft } from './aircraft/aircraft-model.js';
import { createAircraftState, aircraftQuaternion } from './aircraft/aircraft-state.js';
import { stepFlight } from './aircraft/flight-physics.js';
import { checkGroundContact } from './aircraft/contact-check.js';
import { createCameraRig, updateChaseCamera } from './aircraft/chase-camera.js';
import { createParticlePool } from './fx/particle-pool.js';
import { createWingTrails } from './fx/wing-trails.js';
import { createCrateDrops } from './fx/crate-parachute.js';
import { createMissionRunner } from './missions/mission-runner.js';
import { createHudRenderer } from './ui/hud-renderer.js';
import { createTitleScreen } from './ui/title-screen.js';
import { createDebriefScreen } from './ui/debrief-screen.js';
import { createPauseScreen } from './ui/pause-screen.js';
import { banner } from './ui/hud-guidance.js';
import { RUNWAY } from './data/islands.js';
import { syncLaneState } from './lanes/lane-field.js';

const ZERO_CTRL = { pitch: 0, roll: 0, yaw: 0, throttleUp: false, throttleDown: false, boost: false };

export function createGame(opts = {}) {
  const seed = Number.isFinite(opts.seed) ? opts.seed : SETTINGS.defaultSeed;
  const dom = {
    gl: document.getElementById('gl'),
    hud: document.getElementById('hud'),
    title: document.getElementById('title-screen'),
    debrief: document.getElementById('debrief-screen'),
    pause: document.getElementById('pause-screen'),
    hint: document.getElementById('hint-bar'),
    status: document.getElementById('status'),
  };

  const best = createBestStore();
  const { renderer, camera } = createRenderer(dom.gl);
  const scene = new THREE.Scene();
  const world = buildWorld(scene, seed);
  const aircraft = buildAircraft();
  scene.add(aircraft.group);
  const rig = createCameraRig(camera);
  const state = createAircraftState();
  const particles = createParticlePool(scene);
  const trails = createWingTrails(scene);
  const crates = createCrateDrops(scene);
  const runner = createMissionRunner(scene);
  runner.hideAll();
  const hud = createHudRenderer(dom.hud);
  const audio = createAudio();
  const input = createInput();

  const g = {
    renderer, camera, scene, world, aircraft, rig, state, particles, trails, crates, runner, hud, audio, input, best, dom,
    seed, time: 0, dt: 0, mode: 'title', run: null, endTimer: 0, hintTime: 0, frozen: false, selectedMission: 'rings',
    ctrl: { ...ZERO_CTRL },
    attract: { t: 0 },
    flightCtx: {
      laneField: world.laneField,
      runwayY: RUNWAY.y, runwayX: RUNWAY.x, runwayHalfW: RUNWAY.halfW,
      runwayStartZ: RUNWAY.startZ, runwayEndZ: RUNWAY.endZ,
    },
  };

  const title = createTitleScreen(dom.title, {
    getBest: (id) => best.get(id),
    onSelect: (id) => { g.selectedMission = id; },
    onStart: (id) => g.startMission(id),
  });
  const debrief = createDebriefScreen(dom.debrief, {
    onRetry: () => g.restartMission(),
    onNext: (id) => g.startMission(id),
    onSelect: () => g.showTitle(),
    onTitle: () => g.showTitle(),
  });
  const pause = createPauseScreen(dom.pause, {
    onResume: () => g.setPaused(false),
    onRestart: () => g.restartMission(),
    onSelect: () => g.showTitle(),
  });
  g.title = title;
  g.debrief = debrief;
  g.pause = pause;

  function setStatus(text) {
    if (dom.status) dom.status.textContent = text;
  }

  // ---------- attract orbit (title background) ----------
  function placeAttract(dt) {
    const a = g.attract;
    a.t += dt;
    const ang = 0.62 + a.t * 0.082;
    const r = 430;
    state.pos.set(120 + Math.sin(ang) * r, 138 + Math.sin(a.t * 0.5) * 7, 160 + Math.cos(ang) * r);
    const h = ((90 - ang / DEG) % 360 + 360) % 360;
    state.heading = h;
    state.bank = -0.19 + Math.sin(a.t * 0.7) * 0.04;
    state.pitch = 0.02 + Math.sin(a.t * 0.45) * 0.012;
    state.throttle = 0.74;
    state.speed = 76;
    state.boost = (a.t % 9) > 7.4;
    state.fuel = 40; state.fuelMax = 50; state.hull = 100; state.cargo = 0;
    state.grounded = false; state.status = 'flying'; state.engineOn = true;
    state.stalled = false; state.overspeed = false; state.crosswind = 0;
    state.forward.set(
      Math.cos(state.pitch) * Math.sin(h * DEG),
      Math.sin(state.pitch),
      -Math.cos(state.pitch) * Math.cos(h * DEG),
    );
    syncLaneState(state, world.laneField);
  }

  // ---------- mission lifecycle ----------
  g.startMission = function startMission(id) {
    const missionId = id || g.selectedMission || 'rings';
    g.selectedMission = missionId;
    runner.hideAll();
    title.setSelected(missionId);
    g.run = runner.start(missionId, state, g.time);
    g.mode = 'flying';
    g.endTimer = 0;
    g.hintTime = g.time + 10;
    g.ctrl = { ...ZERO_CTRL };
    title.hide();
    debrief.hide();
    pause.hide();
    aircraft.setCargo(state.cargo);
    trails.reset();
    crates.clear();
    particles.clear();
    state.frozen = false;
    updateChaseCamera(rig, state, 0.016, g.time, { snap: true, side: 0 });
    syncModel(0.016, g.time, ZERO_CTRL);
    setStatus(`Mission started: ${g.run.def.title}`);
  };

  g.restartMission = function restartMission() {
    const id = g.run ? g.run.id : g.selectedMission;
    g.startMission(id || 'rings');
  };

  g.showTitle = function showTitle() {
    g.mode = 'title';
    g.run = null;
    g.endTimer = 0;
    state.frozen = false;
    runner.run = null;
    runner.hideAll();
    crates.clear();
    particles.clear();
    trails.reset();
    debrief.hide();
    pause.hide();
    title.show();
    g.attract.t = 0;
    state.view = 'chase';
    placeAttract(0);
    updateChaseCamera(rig, state, 0.016, g.time, { snap: true, side: -9.5, back: 15.5, up: 4.4, ahead: 44 });
    setStatus('Title screen: choose a mission');
  };

  g.setPaused = function setPaused(v) {
    if (v && g.mode === 'flying') {
      g.mode = 'paused';
      pause.show();
      setStatus('Paused');
    } else if (!v && g.mode === 'paused') {
      g.mode = 'flying';
      pause.hide();
      setStatus(`Mission: ${g.run ? g.run.def.title : ''}`);
    }
  };

  g.showDebrief = function showDebrief() {
    if (!g.run) return;
    g.mode = 'debrief';
    pause.hide();
    title.hide();
    const won = g.run.phase === 'won';
    debrief.show(g.run, state, won ? best.get(g.run.id) : null);
    setStatus(won ? `Mission complete: ${g.run.winTitle}` : `Mission failed: ${g.run.failTitle}`);
  };

  // ---------- fx routing ----------
  function applyFx(list) {
    if (!list || !list.length) return;
    const run = g.run;
    for (const ev of list) {
      if (ev.type === 'ringPass') {
        const c = runner.gates.centers[ev.index];
        audio.chime(ev.index);
        particles.burst(c, 26, { color: 0xffd257, speed: 18, life: 1.2, size: 1.0, gravity: -1.4, spread: 10 });
        if (run) banner(run, `RING ${ev.index + 1} CLEARED`, `GOLD RING ${ev.index + 1} OF ${run.rings.total}`, '#ffd257', g.time, 1.25);
      } else if (ev.type === 'crateDrop') {
        audio.crateDrop();
        aircraft.setCargo(state.cargo);
        crates.spawn(ev.padPos, state.forward.clone().multiplyScalar(state.speed));
        particles.burst(ev.padPos, 16, { color: 0xfff3c4, speed: 9, life: 1.0, size: 0.8, gravity: -3 });
        if (run) banner(run, 'CRATE AWAY', `PAD ${String.fromCharCode(65 + ev.pad)} · PARACHUTE OPEN`, '#ffb26b', g.time, 1.4);
      } else if (ev.type === 'touchdown') {
        const td = ev.touchdown;
        audio.thump();
        particles.burst(state.pos.clone(), 24, { color: 0xe8e4d8, speed: 7, life: 0.9, size: 1.1, gravity: -2.2, spread: 8 });
        banner(run, td.quality.toUpperCase() + ' TOUCHDOWN', `${td.sink.toFixed(1)} m/s sink · ${td.centerOffset.toFixed(1)} m off centreline`, '#6fe7a6', g.time, 2.0);
      } else if (ev.type === 'crash') {
        audio.crash();
        const splash = !!ev.splash;
        particles.burst(ev.at || state.pos.clone(), 34, {
          color: splash ? 0xeafcff : 0xffb06b, speed: 16, life: 1.4, size: 1.3, gravity: -8, spread: 14,
        });
        if (splash) particles.burst(ev.at || state.pos.clone(), 18, { color: 0x9fe8ff, speed: 11, life: 1.1, size: 1.0, gravity: -9, spread: 10 });
        if (run) banner(run, 'CRASH!', state.crashReason || 'The Kestrel is down', '#ff6f5b', g.time, 1.6);
      } else if (ev.type === 'lane') {
        if (ev.kind === 'gold') audio.chime(2);
        else if (ev.kind === 'lift') audio.chime(3);
      } else if (ev.type === 'warn') {
        audio.alarm();
      } else if (ev.type === 'win') {
        g.mode = 'ending';
        g.endTimer = 1.05;
        const improved = best.record(run.id, run.score, run.grade);
        audio.fanfare();
        banner(run, 'MISSION COMPLETE', run.score.toLocaleString('en-US') + ' PTS · GRADE ' + run.grade + (improved ? ' · NEW BEST' : ''), '#ffd257', g.time, 1.5);
        setStatus(`Mission complete: ${run.winTitle}`);
      } else if (ev.type === 'lose') {
        g.mode = 'ending';
        g.endTimer = 1.3;
        audio.failTone();
        banner(run, run.failTitle.toUpperCase(), 'DEBRIEF INCOMING', '#ff8f7c', g.time, 1.5);
        setStatus(`Mission failed: ${run.failTitle}`);
      }
    }
  }

  // ---------- per-mode simulation ----------
  function readControls() {
    const ax = input.axes();
    return { pitch: ax.pitch, roll: ax.roll, yaw: ax.yaw, throttleUp: ax.throttleUp, throttleDown: ax.throttleDown, boost: ax.boost };
  }

  function stepFlying(dt, ctrlOverride) {
    const ctrl = ctrlOverride || (g.mode === 'flying' ? readControls() : ZERO_CTRL);
    g.ctrl = ctrl;
    const events = stepFlight(state, ctrl, dt, g.flightCtx);
    if (state.status === 'flying' && !state.grounded) {
      const contact = checkGroundContact(state, g.run.id === 'landing' && g.run.phase === 'flying');
      if (contact && contact.type === 'touchdown') {
        applyFx(runner.onTouchdown(g.run, state, g.time, contact.touchdown));
      } else if (contact && contact.type === 'crash') {
        applyFx(runner.onCrash(g.run, state, g.time, contact));
      }
    }
    const fx = runner.update(state, dt, events, g.time);
    applyFx(fx);
    updateChaseCamera(rig, state, dt, g.time, { side: 0 });
  }

  function handleUiKeys() {
    if (input.hit('KeyM')) {
      audio.unlock();
      audio.setMuted(!audio.isMuted());
    }
    if (g.mode === 'title') {
      if (input.hit('ArrowLeft')) title.cycle(-1);
      if (input.hit('ArrowRight')) title.cycle(1);
      if (input.hit('Digit1')) g.startMission('rings');
      else if (input.hit('Digit2')) g.startMission('courier');
      else if (input.hit('Digit3')) g.startMission('landing');
      else if (input.hit('Enter', 'Space')) g.startMission(title.getSelected());
    } else if (g.mode === 'flying') {
      if (input.hit('Escape', 'KeyP')) {
        g.setPaused(true);
      } else {
        if (input.hit('KeyC')) {
          state.view = state.view === 'chase' ? 'cockpit' : 'chase';
          setStatus(state.view === 'cockpit' ? 'Cockpit camera' : 'Chase camera');
        }
        if (input.hit('KeyR')) {
          g.restartMission();
          return;
        }
        stepFlying(g.dt);
      }
    } else if (g.mode === 'paused') {
      if (input.hit('Escape', 'KeyP')) g.setPaused(false);
      else if (input.hit('KeyR')) g.restartMission();
    } else if (g.mode === 'ending') {
      stepFlying(g.dt);
      g.endTimer -= g.dt;
      if (g.endTimer <= 0 && g.run && g.run.phase !== 'flying') g.showDebrief();
    } else if (g.mode === 'debrief') {
      if (input.hit('KeyR')) g.restartMission();
      else if (input.hit('Enter')) {
        const nid = debrief.nextId();
        g.startMission(nid || (g.run ? g.run.id : 'rings'));
      } else if (input.hit('Escape')) g.showTitle();
    }
  }

  // ---------- visuals ----------
  function syncModel(dt, time, ctrl) {
    aircraft.group.position.copy(state.pos);
    aircraftQuaternion(state, aircraft.group.quaternion);
    // In cockpit view the HUD draws the cowl and prop, so hide the exterior model to keep the view clear.
    aircraft.group.visible = !(state.view === 'cockpit' && g.mode !== 'debrief' && g.mode !== 'title');
    aircraft.setCargo(state.cargo);
    aircraft.update({
      dt,
      throttle: state.throttle,
      boost: state.boost,
      engineOn: state.engineOn && state.fuel > 0,
      pitchInput: ctrl.pitch,
      rollInput: ctrl.roll,
      grounded: state.grounded,
      time,
    });
  }

  function updateVisuals(dt, time, opts = {}) {
    const showHud = opts.showHud ?? (g.mode === 'flying' || g.mode === 'ending' || g.mode === 'paused');
    world.update(time);
    syncModel(dt, time, g.ctrl);
    trails.update(state, time, true, camera);
    if (g.mode === 'flying' || g.mode === 'ending' || g.mode === 'title') {
      particles.update(dt);
      crates.update(dt);
    }
    if (showHud && g.run) {
      hud.render({
        state, run: g.run, camera, world, time,
        showHint: g.mode === 'flying' && time < g.hintTime,
      });
    } else {
      hud.clear();
    }
    renderer.render(scene, camera);
  }

  g.renderNow = function renderNow(dt = 0, time = g.time, opts = {}) {
    updateVisuals(dt, time, opts);
  };

  let lastNow = 0;
  function frame(nowMs) {
    if (g.frozen) return;
    requestAnimationFrame(frame);
    const t = nowMs / 1000;
    let dt = t - lastNow;
    lastNow = t;
    if (!(dt > 0)) dt = 0.016;
    if (dt > 0.05) dt = 0.05;
    g.time = t;
    g.dt = dt;

    if (input.consumeGesture()) audio.unlock();
    handleUiKeys();

    if (g.mode === 'title') {
      placeAttract(dt);
      updateChaseCamera(rig, state, dt, t, { side: -9.5, back: 15.5, up: 4.4, ahead: 44 });
    } else if (g.mode === 'debrief') {
      updateChaseCamera(rig, state, dt, t, { side: 9.5, back: 15.5, up: 4.2, ahead: 40, forceChase: true });
    } else if (g.mode === 'paused') {
      // camera and world stay frozen; HUD still animates its pulses
    }
    updateVisuals(dt, t);
    audio.update({
      active: g.mode === 'flying' || g.mode === 'ending',
      throttle: state.throttle,
      speed: state.speed,
      boost: state.boost,
      laneKind: state.lane.kind,
      paused: g.mode === 'paused',
    });
    input.endFrame();
  }

  g.boot = function boot() {
    dom.pause.classList.add('hidden');
    dom.debrief.classList.add('hidden');
    g.showTitle();
    lastNow = performance.now() / 1000;
    g.time = lastNow;
    requestAnimationFrame(frame);
    window.addEventListener('pointerdown', () => audio.unlock(), { passive: true });
  };

  g.startLoop = function startLoop() {
    g.frozen = false;
    lastNow = performance.now() / 1000;
    requestAnimationFrame(frame);
  };

  // Fixed-step simulation hook for scripted validation and autopilot checks (no rendering).
  function simSnapshot() {
    const r = g.run;
    return {
      mode: g.mode, time: g.time,
      run: r ? {
        id: r.id, phase: r.phase, outcome: r.outcome, elapsed: r.elapsed,
        score: r.score, grade: r.grade, liveScore: r.liveScore,
        rings: r.rings ? { next: r.rings.next, passed: r.rings.passed } : null,
        pads: r.pads ? { count: r.pads.count, next: r.pads.next } : null,
        landing: r.landing ? { phase: r.landing.phase, touch: r.landing.touch } : null,
      } : null,
      state: {
        x: state.pos.x, y: state.pos.y, z: state.pos.z,
        heading: state.heading, pitch: state.pitch, bank: state.bank,
        speed: state.speed, throttle: state.throttle, fuel: state.fuel, fuelMax: state.fuelMax,
        hull: state.hull, cargo: state.cargo, status: state.status, grounded: state.grounded,
        lane: state.lane.kind, laneInfluence: state.lane.influence, topSpeed: state.topSpeed,
      },
    };
  }
  g.simStep = function simStep(dt, ctrl) {
    if (g.mode === 'ending') {
      g.endTimer -= dt;
      g.time += dt;
      if (g.endTimer <= 0) g.showDebrief();
      return simSnapshot();
    }
    if (g.mode !== 'flying') return simSnapshot();
    g.dt = dt;
    g.time += dt;
    stepFlying(dt, ctrl || ZERO_CTRL);
    return simSnapshot();
  };
  g.simSnapshot = simSnapshot;

  // small helpers for shot staging / tests
  g.helpers = { clamp, DEG };

  return g;
}

export { ZERO_CTRL };
