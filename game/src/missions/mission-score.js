// Scoring rules: live projected score, final grade and the stats grid shown on the debrief panel.
// Behaviour is driven by each contract's kind/cuts/scoreRate (data/contracts.js); the original
// three contracts keep their exact formulas, cuts, titles, blurbs and stats.
import { formatTime } from '../core/math-helpers.js';
import { CONTRACTS, CONTRACT_BY_ID } from '../data/contracts.js';

// Per-contract S/A/B cuts, e.g. { rings: [2650, 2300, 1900], ... } (kept for compatibility).
export const GRADE_CUTS = Object.fromEntries(CONTRACTS.map((c) => [c.id, c.cuts]));

export function gradeFor(score, cuts) {
  if (score >= cuts[0]) return 'S';
  if (score >= cuts[1]) return 'A';
  if (score >= cuts[2]) return 'B';
  return 'C';
}

const DEFAULT_RATE = { rings: 12, courier: 8, landing: 6, hybrid: 7 };

function defFor(run) {
  if (!run) return null;
  return run.def || CONTRACT_BY_ID[run.id] || null;
}

function kindFor(run) {
  const def = defFor(run);
  if (def && def.kind) return def.kind;
  if (run && (run.id === 'rings' || run.id === 'squall-line')) return 'rings';
  if (run && (run.id === 'courier' || run.id === 'dawn-post')) return 'courier';
  if (run && run.id === 'island-hop') return 'hybrid';
  return 'landing';
}

function rateFor(run, kind) {
  const def = defFor(run);
  return def && Number.isFinite(def.scoreRate) ? def.scoreRate : DEFAULT_RATE[kind];
}

function cutsFor(run) {
  const def = defFor(run);
  if (def && Array.isArray(def.cuts)) return def.cuts;
  return GRADE_CUTS[run && run.id] || GRADE_CUTS.rings;
}

export function liveScore(run, state) {
  const remaining = Math.max(0, run.timeLimit - run.elapsed);
  const kind = kindFor(run);
  const rate = rateFor(run, kind);
  if (kind === 'rings') {
    // Ring Run / Squall Line: remaining*12 + hull*5 + gold*4 + 1000.
    return Math.round(1000 + remaining * rate + state.hull * 5 + run.goldTime * 4);
  }
  if (kind === 'courier') {
    // Courier Run / Dawn Post: remaining*8 + hull*5 + gold*3 + 1000.
    return Math.round(1000 + remaining * rate + state.hull * 5 + run.goldTime * 3);
  }
  // Crosswind Landing / Island Hop: 1000 + tdScore + remaining*rate + hull*4 + gold*2.
  const td = run.landing && run.landing.touch ? run.landing.touch.score : 0;
  return Math.round(1000 + td + remaining * rate + state.hull * 4 + run.goldTime * 2);
}

export function finalizeRun(run, state) {
  run.score = liveScore(run, state);
  run.grade = gradeFor(run.score, cutsFor(run));
  const timeUsed = formatTime(run.elapsed);
  const kind = kindFor(run);

  if (kind === 'rings') {
    if (run.id === 'squall-line') {
      run.winTitle = 'Squall Line threaded!';
      run.blurb = `Eight storm rings threaded in ${timeUsed}, with ${run.goldTime.toFixed(1)} s spent riding the gold trade through the shear.`;
      run.stats = [
        { label: 'TIME', value: timeUsed },
        { label: 'RINGS', value: '8 / 8' },
        { label: 'TOP SPEED', value: `${Math.round(state.topSpeed)} kts` },
        { label: 'GOLD LANE', value: `${run.goldTime.toFixed(1)} s` },
        { label: 'HULL', value: `${Math.round(state.hull)}%` },
        { label: 'FUEL LEFT', value: `${Math.round(state.fuel)} l` },
      ];
    } else {
      run.winTitle = 'Archipelago cleared!';
      run.blurb = `Ten rings threaded in ${timeUsed}, with ${run.goldTime.toFixed(1)} s spent riding the gold trade.`;
      run.stats = [
        { label: 'TIME', value: timeUsed },
        { label: 'RINGS', value: '10 / 10' },
        { label: 'TOP SPEED', value: `${Math.round(state.topSpeed)} kts` },
        { label: 'GOLD LANE', value: `${run.goldTime.toFixed(1)} s` },
        { label: 'HULL', value: `${Math.round(state.hull)}%` },
        { label: 'FUEL LEFT', value: `${Math.round(state.fuel)} l` },
      ];
    }
  } else if (kind === 'courier') {
    if (run.id === 'dawn-post') {
      run.winTitle = 'Dawn Post delivered';
      run.blurb = `Every dawn post got its mail before the wind built, with ${Math.round(state.fuel)} litres still in the tank.`;
      run.stats = [
        { label: 'TIME', value: timeUsed },
        { label: 'CRATES', value: '5 / 5' },
        { label: 'TOP SPEED', value: `${Math.round(state.topSpeed)} kts` },
        { label: 'GOLD LANE', value: `${run.goldTime.toFixed(1)} s` },
        { label: 'HULL', value: `${Math.round(state.hull)}%` },
        { label: 'FUEL LEFT', value: `${Math.round(state.fuel)} l` },
      ];
    } else {
      run.winTitle = 'All four crates delivered';
      run.blurb = `Every island post got its mail, with ${Math.round(state.fuel)} litres still in the tank.`;
      run.stats = [
        { label: 'TIME', value: timeUsed },
        { label: 'CRATES', value: '4 / 4' },
        { label: 'TOP SPEED', value: `${Math.round(state.topSpeed)} kts` },
        { label: 'GOLD LANE', value: `${run.goldTime.toFixed(1)} s` },
        { label: 'HULL', value: `${Math.round(state.hull)}%` },
        { label: 'FUEL LEFT', value: `${Math.round(state.fuel)} l` },
      ];
    }
  } else if (kind === 'hybrid') {
    const td = (run.landing && run.landing.touch) || { quality: 'Smooth', sink: 0, centerOffset: 0 };
    run.winTitle = 'Island Hop complete!';
    run.blurb = `Three hilltop drops, then a ${td.quality.toLowerCase()} touchdown on runway 18 at ${td.sink.toFixed(1)} m/s with ${Math.round(state.fuel)} litres still in the tank.`;
    run.stats = [
      { label: 'DROPS', value: '3 / 3' },
      { label: 'TOUCHDOWN', value: `${td.quality} · ${td.sink.toFixed(1)} m/s` },
      { label: 'CENTRELINE', value: `${td.centerOffset.toFixed(1)} m off` },
      { label: 'TIME', value: timeUsed },
      { label: 'HULL', value: `${Math.round(state.hull)}%` },
      { label: 'FUEL LEFT', value: `${Math.round(state.fuel)} l` },
    ];
  } else {
    const td = run.landing.touch;
    run.winTitle = 'Welcome home to Kestrel Cay';
    run.blurb = `${td.quality} touchdown at ${td.sink.toFixed(1)} m/s, ${td.centerOffset.toFixed(1)} m off the centreline.`;
    run.stats = [
      { label: 'TOUCHDOWN', value: `${td.quality} · ${td.sink.toFixed(1)} m/s` },
      { label: 'CENTRELINE', value: `${td.centerOffset.toFixed(1)} m off` },
      { label: 'TIME', value: timeUsed },
      { label: 'CROSSWIND', value: `${state.crosswind.toFixed(1)} m/s →` },
      { label: 'HULL', value: `${Math.round(state.hull)}%` },
      { label: 'FUEL LEFT', value: `${Math.round(state.fuel)} l` },
    ];
  }
}
