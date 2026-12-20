// Six-contract campaign table: unlock chain, course/pad set keys, fuel/time limits, grade cuts and
// display copy. Everything else (missions list, board, debrief, scoring) derives from this file.
// Grade scale stays S/A/B/C; the board maps it to Gold/Silver/Bronze/Cleared via medalFor().
export const CONTRACTS = [
  {
    id: 'rings', num: '01', title: 'Ring Run', short: 'Ring Run',
    tagline: 'Thread ten gold rings across the isles on the trade lanes.',
    brief: 'Thread ten gold rings across the isles on the trade lanes.',
    goal: '10 rings · 2:40 limit · ride gold lanes for speed',
    accent: '#ffd257', preset: 'day', kind: 'rings', ringSet: 'normal', rings: 10,
    unlock: null, fuelMax: 32, timeLimit: 160, scoreRate: 12,
    cuts: [2650, 2300, 1900],
  },
  {
    id: 'courier', num: '02', title: 'Courier Run', short: 'Courier',
    tagline: 'Haul four mail crates to the hilltop island pads before the tank runs dry.',
    brief: 'Haul four mail crates to the hilltop island pads before the tank runs dry.',
    goal: '4 pads · 4 crates · cargo weight costs thrust and fuel',
    accent: '#ffb26b', preset: 'day', kind: 'courier', padSet: 'courier', cargo: 4,
    unlock: 'rings', fuelMax: 60, timeLimit: 210, scoreRate: 8,
    cuts: [2400, 2050, 1700],
  },
  {
    id: 'landing', num: '03', title: 'Crosswind Landing', short: 'Landing',
    tagline: 'Bring her home to Kestrel runway 18 in a crosswind and roll to a stop.',
    brief: 'Bring her home to Kestrel runway 18 in a crosswind and roll to a stop.',
    goal: 'Take off · fly the pattern · land gently · stop',
    accent: '#7fe7ff', preset: 'day', kind: 'landing', crosswind: 3.2,
    unlock: 'courier', fuelMax: 50, timeLimit: 140, scoreRate: 6,
    cuts: [3100, 2750, 2350],
  },
  {
    id: 'dawn-post', num: '04', title: 'Dawn Post', short: 'Dawn Post',
    tagline: 'Five mail drops across the isles in a rose-gold dawn; wind runs stronger.',
    brief: 'Five mail drops across the isles in a rose-gold dawn; wind runs stronger.',
    goal: '5 pads · 5 crates · rose-gold dawn wind ×1.15 · 68 l tank · 4:10 limit',
    accent: '#ffb7a0', preset: 'dawn', kind: 'courier', padSet: 'dawn', cargo: 5, windScale: 1.15,
    unlock: 'landing', fuelMax: 68, timeLimit: 250, scoreRate: 8,
    cuts: [2880, 2550, 2200],
  },
  {
    id: 'squall-line', num: '05', title: 'Squall Line', short: 'Squall Line',
    tagline: 'Eight rings through the storm shear — hard gusts and a thirsty tank.',
    brief: 'Eight rings through the storm shear — hard gusts and a thirsty tank.',
    goal: '8 rings · 2:20 limit · storm shear ×1.35',
    accent: '#9fd0ff', preset: 'squall', kind: 'rings', ringSet: 'squall', rings: 8, windScale: 1.35,
    unlock: 'dawn-post', fuelMax: 54, timeLimit: 140, scoreRate: 12,
    cuts: [2400, 2050, 1750],
  },
  {
    id: 'island-hop', num: '06', title: 'Island Hop', short: 'Island Hop',
    tagline: 'Three hilltop drops, then bring her home to runway 18 in golden light.',
    brief: 'Three hilltop drops, then bring her home to runway 18 in golden light.',
    goal: '3 drops · then land runway 18 and stop',
    accent: '#ffcf7a', preset: 'golden', kind: 'hybrid', padSet: 'hop', cargo: 3, windScale: 1.0,
    unlock: 'squall-line', fuelMax: 54, timeLimit: 240, scoreRate: 7,
    cuts: [3000, 2650, 2250],
  },
];

export const CONTRACT_ORDER = CONTRACTS.map((c) => c.id);
export const CONTRACT_BY_ID = Object.fromEntries(CONTRACTS.map((c) => [c.id, c]));

// A contract is unlocked when its `unlock` prerequisite has a best entry (free flight is always open).
export function isUnlocked(id, getBest) {
  if (id === 'free') return true;
  const def = CONTRACT_BY_ID[id];
  if (!def) return false;
  if (!def.unlock) return true;
  return typeof getBest === 'function' && !!getBest(def.unlock);
}

export function nextContract(id) {
  const idx = CONTRACT_ORDER.indexOf(id);
  if (idx < 0 || idx + 1 >= CONTRACTS.length) return null;
  return CONTRACTS[idx + 1];
}

const MEDAL_LABELS = { S: 'GOLD', A: 'SILVER', B: 'BRONZE', C: 'CLEARED' };

export function medalFor(grade) {
  const g = typeof grade === 'string' ? grade.toUpperCase() : '';
  return { label: MEDAL_LABELS[g] || 'CLEARED', grade: g || '—' };
}
