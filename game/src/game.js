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
import { createFreeStore } from './free/free-store.js';
import { createFreeRoam } from './free/free-roam.js';
import { createHudRenderer } from './ui/hud-renderer.js';
import { createTitleScreen } from './ui/title-screen.js';
import { createDebriefScreen } from './ui/debrief-screen.js';
import { createPauseScreen } from './ui/pause-screen.js';
import { banner } from './ui/hud-guidance.js';
import { RUNWAY } from './data/islands.js';
import { MISSION_BY_ID } from './data/missions.js';
import { PRESET_ORDER, DEFAULT_PRESET, getPreset, applyPreset } from './core/presets.js';
import { syncLaneState } from './lanes/lane-field.js';

const ZERO_CTRL = {
  pitch: 0, roll: 0, yaw: 0, throttleUp: false, throttleDown: false, boost: false,
  brake: false, airbrake: false, flaps: false,
};
const CONTRACT_KEYS = [
  ['Digit1', 'rings'], ['Digit2', 'courier'], ['Digit3', 'landing'],
  ['Digit4', 'dawn-post'], ['Digit5', 'squall-line'], ['Digit6', 'island-hop'],
];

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
  const freeStore = createFreeStore();
  const free = createFreeRoam({ world, scene, store: freeStore });
  free.hideAll();
  const hud = createHudRenderer(dom.hud);
  const audio = createAudio();
  const input = createInput();

  const g = {
    renderer, camera, scene, world, aircraft, rig, state, particles, trails, crates, runner, free, freeStore, hud, audio, input, best, dom,
    seed, time: 0, dt: 0, mode: 'title', run: null, endTimer: 0, hintTime: 0, frozen: false, selectedMission: 'rings',
    freePresetId: DEFAULT_PRESET,
    ctrl: { ...ZERO_CTRL },
    attract: { t: 0 },
    flightCtx: {
      laneField: world.laneField,
      runwayY: RUNWAY.y, runwayX: RUNWAY.x, runwayHalfW: RUNWAY.halfW,
      runwayStartZ: RUNWAY.startZ, runwayEndZ: RUNWAY.endZ,
      windScale: 1,
    },
  };

  const title = createTitleScreen(dom.title, {
    getBest: (id) => best.get(id),
    onSelect: (id) => { g.selectedMission = id; },
    onStart: (id) => {
      if (id === 'free') g.startFreeFlight(g.freePresetId || DEFAULT_PRESET);
      else g.startMission(id);
    },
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
  function applyFlightPreset(id) {
    const preset = applyPreset(world, scene, id);
    g.flightCtx.windScale = preset.windScale;
    return preset;
  }

  g.startMission = function startMission(id) {
    const missionId = id || g.selectedMission || 'rings';
    g.selectedMission = missionId;
    free.stop();
    runner.hideAll();
    const def = MISSION_BY_ID[missionId];
    applyFlightPreset(def && def.preset ? def.preset : DEFAULT_PRESET);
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
    setStatus(`Contract started: ${g.run.def.title}`);
  };

  g.startFreeFlight = function startFreeFlight(presetId) {
    const wanted = PRESET_ORDER.includes(presetId) ? presetId : (g.freePresetId || DEFAULT_PRESET);
    const preset = getPreset(wanted);
    g.freePresetId = preset.id;
    g.selectedMission = 'free';
    runner.hideAll();
    runner.run = null;
    const run = free.start(state, g.time, preset.id, preset.label.toUpperCase());
    g.run = run;
    applyFlightPreset(preset.id);
    g.mode = 'flying';
    g.endTimer = 0;
    g.hintTime = g.time + 10;
    g.ctrl = { ...ZERO_CTRL };
    title.setSelected('free');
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
    setStatus('Free flight: explore the Halcyon Isles');
  };

  g.setPreset = function setPreset(id, announce = true) {
    const preset = applyFlightPreset(id);
    g.freePresetId = preset.id;
    if (g.run && g.run.id === 'free') {
      free.setPreset(preset.id, preset.label.toUpperCase(), g.time);
      if (announce) {
        const mood = preset.id === 'squall' ? 'storm shear, heavy wind'
          : preset.id === 'dawn' ? 'rose-gold dawn, stronger wind'
            : preset.id === 'golden' ? 'low golden sun, calm trades' : 'clear blue day';
        banner(g.run, `SKY — ${preset.label.toUpperCase()}`, `${mood} · wind ×${preset.windScale.toFixed(2)}`, '#5af0dc', g.time, 2.0);
        setStatus(`Sky: ${preset.label}`);
      }
    }
    return preset;
  };

  g.cyclePreset = function cyclePreset(dir = 1) {
    if (!g.run || g.run.id !== 'free') return null;
    const cur = PRESET_ORDER.indexOf(g.run.presetId);
    const next = PRESET_ORDER[(cur + dir + PRESET_ORDER.length) % PRESET_ORDER.length];
    return g.setPreset(next, true);
  };

  g.restartMission = function restartMission() {
    if (free.active || (g.run && g.run.id === 'free')) {
      const pid = (g.run && g.run.presetId) || g.freePresetId || DEFAULT_PRESET;
      g.startFreeFlight(pid);
      return;
    }
    const id = g.run ? g.run.id : g.selectedMission;
    g.startMission(id || 'rings');
  };

  g.showTitle = function showTitle() {
    g.mode = 'title';
    g.run = null;
    g.endTimer = 0;
    state.frozen = false;
    free.stop();
    runner.run = null;
    runner.hideAll();
    applyFlightPreset(DEFAULT_PRESET);
    g.freePresetId = DEFAULT_PRESET;
    crates.clear();
    particles.clear();
    trails.reset();
    debrief.hide();
    pause.hide();
    if (title.refreshBest) title.refreshBest();
    title.show();
    g.attract.t = 0;
    state.view = 'chase';
    placeAttract(0);
    updateChaseCamera(rig, state, 0.016, g.time, { snap: true, side: -9.5, back: 15.5, up: 4.4, ahead: 44 });
    setStatus('Title screen: choose a contract or free flight');
  };

  g.setPaused = function setPaused(v) {
    if (v && g.mode === 'flying') {
      g.mode = 'paused';
      pause.show();
      setStatus('Paused');
    } else if (!v && g.mode === 'paused') {
      g.mode = 'flying';
      pause.hide();
      setStatus(g.run && g.run.id === 'free' ? 'Free flight' : `Contract: ${g.run ? g.run.def.title : ''}`);
    }
  };

  g.showDebrief = function showDebrief() {
    if (!g.run) return;
    g.mode = 'debrief';
    pause.hide();
    title.hide();
    const isFree = g.run.id === 'free';
    const won = isFree ? g.run.outcome === 'won' : g.run.phase === 'won';
    debrief.show(g.run, state, isFree ? null : (won ? best.get(g.run.id) : null));
    if (isFree) setStatus(g.run.outcome === 'won' ? 'Free flight logged' : `Flight ended: ${g.run.failTitle || 'crashed'}`);
    else setStatus(won ? `Contract complete: ${g.run.winTitle}` : `Contract failed: ${g.run.failTitle}`);
  };

  g.finishFreeFlight = function finishFreeFlight() {
    if (!g.run || g.run.id !== 'free' || g.run.freeEnded) return false;
    if ((g.run.freeLog && g.run.freeLog.landings) < 1) return false;
    if (typeof free.endFlight !== 'function') return false;
    applyFx(free.endFlight(g.run, state, g.time));
    return true;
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
        setStatus(`Contract failed: ${run.failTitle}`);
      } else if (ev.type === 'token') {
        const tp = ev.pos ? new THREE.Vector3(ev.pos[0], ev.pos[1], ev.pos[2]) : state.pos.clone();
        audio.chime(2);
        particles.burst(tp, 22, { color: 0xffd257, speed: 14, life: 1.0, size: 0.9, gravity: -1.2, spread: 9 });
      } else if (ev.type === 'discover') {
        const fp = ev.poi ? new THREE.Vector3(ev.poi.x, ev.poi.focusY, ev.poi.z) : state.pos.clone();
        audio.chime(0);
        particles.burst(fp, 30, { color: 0x7af5e6, speed: 16, life: 1.3, size: 1.0, gravity: -1.2, spread: 12 });
        if (ev.index === 8) audio.chime(3);
      } else if (ev.type === 'rotate') {
        audio.chime(0);
        if (run) banner(run, 'ROTATE', 'EASE BACK AT 45 KT', '#ffd257', g.time, 1.2);
      } else if (ev.type === 'liftoff') {
        audio.chime(3);
        if (run) banner(run, 'AIRBORNE', `ROTATE ${Math.round(ev.speed)} KT · POSITIVE RATE`, '#6fe7a6', g.time, 1.6);
        setStatus('Airborne — positive rate');
      } else if (ev.type === 'positiveRate') {
        audio.chime(2);
        if (run) banner(run, 'POSITIVE RATE', 'CLIMBING · FLAPS UP (F)', '#5af0dc', g.time, 1.4);
      } else if (ev.type === 'flaps') {
        audio.chime(0);
        if (run) banner(run, `FLAPS ${ev.label}`, 'F CYCLES UP → TO → LAND', '#9fe8f2', g.time, 1.0);
      } else if (ev.type === 'airbrake') {
        if (run) banner(run, `AIRBRAKE ${ev.on ? 'ON' : 'OFF'}`, 'V HOLDS · BOOST LOCKED', '#ff8a76', g.time, 1.0);
      } else if (ev.type === 'tailStrike') {
        audio.alarm();
        if (run) banner(run, 'TAIL STRIKE', 'HULL −15 · EASE THE STICK', '#ff6f5b', g.time, 1.6);
      } else if (ev.type === 'parkingBrake') {
        audio.alarm();
        if (run) banner(run, 'PARKING BRAKE', 'PRESS B TO RELEASE', '#ffb84d', g.time, 1.6);
      } else if (ev.type === 'parked') {
        setStatus('Parked — refuelled');
      } else if (ev.type === 'refuel') {
        if (run) {
          run.message = 'TOUCHDOWN — REFUELLED · BRAKE WITH B';
          run.messageTone = 'good';
          run.messageUntil = g.time + 3.2;
        }
      } else if (ev.type === 'freeEnd') {
        g.mode = 'ending';
        g.endTimer = ev.landed ? 1.05 : 1.3;
        if (ev.landed) audio.fanfare();
        else audio.failTone();
        if (ev.landed) {
          banner(run, 'FLIGHT LOGGED', `${run.score.toLocaleString('en-US')} PTS · ${run.freeLog.discoveries}/10 LANDMARKS · ${run.freeLog.tokens}/12 TOKENS`, '#5af0dc', g.time, 1.5);
          setStatus(`Free flight logged: ${run.score} pts`);
        } else {
          banner(run, 'FLIGHT ENDED', `${String(ev.reason || 'Down').toUpperCase()} · LOG INCOMING`, '#ff8f7c', g.time, 1.5);
          setStatus(`Free flight ended: ${ev.reason || 'crashed'}`);
        }
      }
    }
  }

  // ---------- per-mode simulation ----------
  function readControls() {
    const ax = input.axes();
    return {
      pitch: ax.pitch, roll: ax.roll, yaw: ax.yaw, throttleUp: ax.throttleUp, throttleDown: ax.throttleDown, boost: ax.boost,
      brake: ax.brake, airbrake: ax.airbrake, flaps: ax.flaps,
    };
  }

  function stepFlying(dt, ctrlOverride) {
    const ctrl = ctrlOverride || (g.mode === 'flying' ? readControls() : ZERO_CTRL);
    g.ctrl = ctrl;
    const events = stepFlight(state, ctrl, dt, g.flightCtx);
    const run = g.run;
    const isFree = !!(run && run.id === 'free' && free.active);
    // grace window after liftoff so the takeoff roll doesn't instantly re-touchdown at clearance 0
    const liftoffGrace = !!(state.takeoff && state.takeoff.graceUntil > state.elapsed);
    if (state.status === 'flying' && !state.grounded && !liftoffGrace && run) {
      let canLand = false;
      if (isFree) canLand = true;
      else if (run.id === 'landing') canLand = run.phase === 'flying';
      else if (run.id === 'island-hop') canLand = run.phase === 'flying' && !!run.pads && run.pads.count >= (run.pads.delivered ? run.pads.delivered.length : 3);
      const contact = checkGroundContact(state, canLand);
      if (contact && contact.type === 'touchdown') {
        const fx = isFree
          ? free.onTouchdown(run, state, g.time, contact.touchdown)
          : runner.onTouchdown(run, state, g.time, contact.touchdown);
        applyFx(fx);
      } else if (contact && contact.type === 'crash') {
        const fx = isFree
          ? free.onCrash(run, state, g.time, contact)
          : runner.onCrash(run, state, g.time, contact);
        applyFx(fx);
      }
    }
    const fx = isFree ? free.update(state, dt, events, g.time) : runner.update(state, dt, events, g.time);
    applyFx(fx);
    updateChaseCamera(rig, state, dt, g.time, { side: 0 });
  }

  function titleSelected() {
    if (title.getSelected) {
      const s = title.getSelected();
      if (s) return s;
    }
    return g.selectedMission;
  }

  function startFromBoard(id) {
    const sel = id || titleSelected();
    if (title.selectAndStart) return title.selectAndStart(sel);
    if (sel === 'free') { g.startFreeFlight(g.freePresetId || DEFAULT_PRESET); return true; }
    const def = MISSION_BY_ID[sel];
    if (def && def.unlock && !best.get(def.unlock)) return false;
    g.startMission(sel);
    return true;
  }

  function handleUiKeys() {
    if (input.hit('KeyM')) {
      audio.unlock();
      audio.setMuted(!audio.isMuted());
    }
    if (g.mode === 'title') {
      if (input.hit('ArrowLeft')) { if (title.move) title.move(-1); else title.cycle(-1); }
      if (input.hit('ArrowRight')) { if (title.move) title.move(1); else title.cycle(1); }
      let quick = null;
      for (const [code, id] of CONTRACT_KEYS) if (input.hit(code)) quick = id;
      if (input.hit('KeyF')) quick = 'free';
      if (quick) startFromBoard(quick);
      else if (input.hit('Enter', 'Space')) startFromBoard(titleSelected());
    } else if (g.mode === 'flying') {
      if (input.hit('Escape', 'KeyP')) {
        g.setPaused(true);
      } else {
        if (input.hit('KeyC')) {
          state.view = state.view === 'chase' ? 'cockpit' : 'chase';
          setStatus(state.view === 'cockpit' ? 'Cockpit camera' : 'Chase camera');
        }
        if (g.run && g.run.id === 'free' && input.hit('KeyT')) {
          g.cyclePreset(1);
        }
        if (input.hit('KeyR')) {
          g.restartMission();
          return;
        }
        if (input.hit('Enter') && g.run && g.run.id === 'free' && state.status === 'parked') {
          if (g.finishFreeFlight()) return;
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
        if (g.run && g.run.id === 'free') g.restartMission();
        else {
          const nid = debrief.nextId();
          g.startMission(nid || (g.run ? g.run.id : 'rings'));
        }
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
      flaps: state.flaps,
      airbrake: state.airbrake,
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
    const isFree = !!(r && r.id === 'free');
    return {
      mode: g.mode, time: g.time,
      preset: isFree ? r.presetId : ((r && r.def && r.def.preset) || 'day'),
      windScale: g.flightCtx.windScale,
      run: r ? {
        id: r.id, phase: r.phase, outcome: r.outcome, elapsed: r.elapsed,
        score: r.score, grade: r.grade, liveScore: r.liveScore,
        rings: r.rings ? { next: r.rings.next, passed: r.rings.passed, total: r.rings.total } : null,
        pads: r.pads ? { count: r.pads.count, next: r.pads.next, total: r.pads.delivered ? r.pads.delivered.length : null } : null,
        landing: r.landing ? { phase: r.landing.phase, touch: r.landing.touch } : null,
        timeLimit: r.timeLimit,
        timerRunning: r.timerRunning,
        takeoff: r.takeoff,
        landings: r.landings ?? (r.freeLog ? r.freeLog.landings : 0),
        objective: r.objective ? { label: r.objective.label, progress: r.objective.progress, total: r.objective.total, sub: r.objective.sub } : null,
        mapMarkers: r.mapMarkers ? r.mapMarkers.length : 0,
      } : null,
      free: isFree ? {
        active: free.active, freeEnded: !!r.freeEnded, preset: r.presetId, presetLabel: r.presetLabel,
        discovered: r.discovered.slice(), tokensCollected: r.tokensCollected.slice(),
        nearest: r.nearest ? { ...r.nearest } : null,
        log: { ...r.freeLog },
        bestLog: r.bestLog || free.store.getBestLog(),
        hasTarget: !!r.target,
        targetKind: r.target ? r.target.kind : null,
      } : null,
      state: {
        x: state.pos.x, y: state.pos.y, z: state.pos.z,
        heading: state.heading, pitch: state.pitch, bank: state.bank,
        speed: state.speed, throttle: state.throttle, fuel: state.fuel, fuelMax: state.fuelMax,
        hull: state.hull, cargo: state.cargo, status: state.status, grounded: state.grounded,
        lane: state.lane.kind, laneInfluence: state.lane.influence, topSpeed: state.topSpeed,
        brake: state.brake, parkingBrake: state.parkingBrake,
        flaps: state.flaps, airbrake: state.airbrake,
        takeoff: state.takeoff ? {
          phase: state.takeoff.phase,
          liftoffSpeed: state.takeoff.liftoffSpeed, rollDistance: state.takeoff.rollDistance,
          centerlineMax: state.takeoff.centerlineMax, tailStrike: state.takeoff.tailStrike,
          positiveRate: state.takeoff.positiveRate,
        } : null,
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
