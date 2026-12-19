// Scoring rules: live projected score, final grade and the stats grid shown on the debrief panel.
import { formatTime } from '../core/math-helpers.js';

export const GRADE_CUTS = {
  rings: [2650, 2300, 1900],
  courier: [2400, 2050, 1700],
  landing: [3100, 2750, 2350],
};

export function gradeFor(score, cuts) {
  if (score >= cuts[0]) return 'S';
  if (score >= cuts[1]) return 'A';
  if (score >= cuts[2]) return 'B';
  return 'C';
}

export function liveScore(run, state) {
  const remaining = Math.max(0, run.timeLimit - run.elapsed);
  if (run.id === 'rings') {
    return Math.round(1000 + remaining * 12 + state.hull * 5 + run.goldTime * 4);
  }
  if (run.id === 'courier') {
    return Math.round(1000 + remaining * 8 + state.hull * 5 + run.goldTime * 3);
  }
  const td = run.landing && run.landing.touch ? run.landing.touch.score : 0;
  return Math.round(1000 + td + remaining * 6 + state.hull * 4 + run.goldTime * 2);
}

export function finalizeRun(run, state) {
  run.score = liveScore(run, state);
  run.grade = gradeFor(run.score, GRADE_CUTS[run.id]);
  const timeUsed = formatTime(run.elapsed);
  if (run.id === 'rings') {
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
  } else if (run.id === 'courier') {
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
