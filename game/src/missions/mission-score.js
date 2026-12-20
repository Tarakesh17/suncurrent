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

// Takeoff quality: Vr accuracy (46 kt ideal), centreline discipline and positive-rate delay.
export function gradeTakeoff(rec) {
  if (!rec) return null;
  const delay = rec.positiveRateAt > 0 ? Math.max(0, rec.positiveRateAt - rec.liftoffAt) : 99;
  const score = Math.max(0, Math.min(100, Math.round(
    40 - Math.abs(rec.liftoffSpeed - 46) * 6
    + Math.max(0, 30 - rec.centerlineMax * 3)
    + Math.max(0, 30 - Math.max(0, delay - 1.5) * 6))));
  const grade = score >= 85 ? 'S' : score >= 70 ? 'A' : score >= 50 ? 'B' : 'C';
  rec.score = score;
  rec.positiveRateDelay = delay;
  rec.grade = rec.tailStrike && (grade === 'S' || grade === 'A') ? 'B' : grade;
  return rec;
}

const DEFAULT_RATE = { rings: 12, courier: 8, landing: 6, hybrid: 7 };

// TAKEOFF stat cell: `S · 46 kt`, or a dash when the run never left the runway.
function takeoffStat(run) {
  const tk = run && run.takeoff;
  if (!tk) return { label: 'TAKEOFF', value: '—' };
  return { label: 'TAKEOFF', value: `${tk.grade || '—'} · ${Math.round(tk.liftoffSpeed || 0)} kt` };
}

// Blurb lead-in: "Takeoff S at 46 kt" (empty when there is no takeoff record).
function takeoffLead(run) {
  const tk = run && run.takeoff;
  if (!tk) return '';
  return `Takeoff ${tk.grade || '—'} at ${Math.round(tk.liftoffSpeed || 0)} kt`;
}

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
  gradeTakeoff(run.takeoff);
  run.score = liveScore(run, state);
  run.grade = gradeFor(run.score, cutsFor(run));
  const timeUsed = formatTime(run.elapsed);
  const kind = kindFor(run);
  const tkCell = takeoffStat(run);
  const lead = takeoffLead(run);

  if (kind === 'rings') {
    if (run.id === 'squall-line') {
      run.winTitle = 'Squall Line threaded!';
      run.blurb = `${lead ? `${lead}. ` : ''}Eight storm rings threaded in ${timeUsed}, with ${run.goldTime.toFixed(1)} s spent riding the gold trade through the shear.`;
      run.stats = [
        { label: 'TIME', value: timeUsed },
        { label: 'RINGS', value: '8 / 8' },
        tkCell,
        { label: 'TOP SPEED', value: `${Math.round(state.topSpeed)} kts` },
        { label: 'HULL', value: `${Math.round(state.hull)}%` },
        { label: 'FUEL LEFT', value: `${Math.round(state.fuel)} l` },
      ];
    } else {
      run.winTitle = 'Archipelago cleared!';
      run.blurb = `${lead ? `${lead}. ` : ''}Ten rings threaded in ${timeUsed}, with ${run.goldTime.toFixed(1)} s spent riding the gold trade.`;
      run.stats = [
        { label: 'TIME', value: timeUsed },
        { label: 'RINGS', value: '10 / 10' },
        tkCell,
        { label: 'TOP SPEED', value: `${Math.round(state.topSpeed)} kts` },
        { label: 'HULL', value: `${Math.round(state.hull)}%` },
        { label: 'FUEL LEFT', value: `${Math.round(state.fuel)} l` },
      ];
    }
  } else if (kind === 'courier') {
    if (run.id === 'dawn-post') {
      run.winTitle = 'Dawn Post delivered';
      run.blurb = `${lead ? `${lead}. ` : ''}Every dawn post got its mail before the wind built, with ${Math.round(state.fuel)} litres still in the tank.`;
      run.stats = [
        { label: 'TIME', value: timeUsed },
        { label: 'CRATES', value: '5 / 5' },
        tkCell,
        { label: 'TOP SPEED', value: `${Math.round(state.topSpeed)} kts` },
        { label: 'HULL', value: `${Math.round(state.hull)}%` },
        { label: 'FUEL LEFT', value: `${Math.round(state.fuel)} l` },
      ];
    } else {
      run.winTitle = 'All four crates delivered';
      run.blurb = `${lead ? `${lead}. ` : ''}Every island post got its mail, with ${Math.round(state.fuel)} litres still in the tank.`;
      run.stats = [
        { label: 'TIME', value: timeUsed },
        { label: 'CRATES', value: '4 / 4' },
        tkCell,
        { label: 'TOP SPEED', value: `${Math.round(state.topSpeed)} kts` },
        { label: 'HULL', value: `${Math.round(state.hull)}%` },
        { label: 'FUEL LEFT', value: `${Math.round(state.fuel)} l` },
      ];
    }
  } else if (kind === 'hybrid') {
    const td = (run.landing && run.landing.touch) || { quality: 'Smooth', sink: 0, centerOffset: 0 };
    run.winTitle = 'Island Hop complete!';
    const tdText = `${td.quality.toLowerCase()} touchdown on runway 18 at ${td.sink.toFixed(1)} m/s with ${Math.round(state.fuel)} litres still in the tank`;
    run.blurb = lead
      ? `${lead}, then three hilltop drops and a ${tdText}.`
      : `Three hilltop drops, then a ${tdText}.`;
    run.stats = [
      { label: 'DROPS', value: '3 / 3' },
      tkCell,
      { label: 'TOUCHDOWN', value: `${td.quality} · ${td.sink.toFixed(1)} m/s` },
      { label: 'CENTRELINE', value: `${td.centerOffset.toFixed(1)} m off` },
      { label: 'TIME', value: timeUsed },
      { label: 'FUEL LEFT', value: `${Math.round(state.fuel)} l` },
    ];
  } else {
    // A landing-contract win normally has a touchdown record; fall back cleanly if a rollout
    // reaches a stop without one (staged/harness rollouts, spec §6.3).
    const td = (run.landing && run.landing.touch) || { quality: 'Smooth', sink: 0, centerOffset: 0 };
    run.winTitle = 'Welcome home to Kestrel Cay';
    const tdText = `${td.quality.toLowerCase()} touchdown at ${td.sink.toFixed(1)} m/s, ${td.centerOffset.toFixed(1)} m off the centreline`;
    run.blurb = lead ? `${lead}, then a ${tdText}.` : `${td.quality} touchdown at ${td.sink.toFixed(1)} m/s, ${td.centerOffset.toFixed(1)} m off the centreline.`;
    run.stats = [
      tkCell,
      { label: 'TOUCHDOWN', value: `${td.quality} · ${td.sink.toFixed(1)} m/s` },
      { label: 'CENTRELINE', value: `${td.centerOffset.toFixed(1)} m off` },
      { label: 'TIME', value: timeUsed },
      { label: 'HULL', value: `${Math.round(state.hull)}%` },
      { label: 'FUEL LEFT', value: `${Math.round(state.fuel)} l` },
    ];
  }
}
