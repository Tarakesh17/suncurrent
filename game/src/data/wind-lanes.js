// The trade winds: nine lanes that cross the Kestrel Isles. Gold = tailwind gust, lift = updraft,
// head = headwind shear. "points" are [x, z, altitude] control points for the mapped ribbon.
export const WIND_LANES = [
  { id: 'gold-east', kind: 'gold', name: 'Mango Trade', strength: 17, radius: 58,
    points: [[230, -360, 128], [520, -640, 135], [960, -560, 140], [1230, -380, 138]] },
  { id: 'gold-south', kind: 'gold', name: 'Halcyon Trade', strength: 16, radius: 58,
    points: [[760, 1040, 128], [420, 1320, 165], [-160, 1300, 152], [-520, 1180, 140]] },
  { id: 'gold-west', kind: 'gold', name: 'Driftwood Trade', strength: 15, radius: 56,
    points: [[-520, 1180, 140], [-900, 900, 126], [-1020, 560, 120], [-1120, 120, 116]] },
  { id: 'lift-coral', kind: 'lift', name: 'Coral Updraft', strength: 9, radius: 54,
    points: [[-200, -1750, 58], [60, -1620, 74], [360, -1400, 104], [520, -1180, 132]] },
  { id: 'lift-palm', kind: 'lift', name: 'Palmwick Lift', strength: 8, radius: 54,
    points: [[1180, 640, 72], [1180, 300, 98], [940, -20, 120]] },
  { id: 'lift-tallow', kind: 'lift', name: 'Tallow Updraft', strength: 8, radius: 52,
    points: [[-1420, -1260, 70], [-1250, -900, 96], [-900, -480, 118]] },
  { id: 'head-belt', kind: 'head', name: 'Kestrel Shear', strength: 15, radius: 62,
    points: [[-380, -520, 130], [-120, -120, 126], [220, 260, 128], [520, 700, 132]] },
  { id: 'head-channel', kind: 'head', name: 'Tallow Shear', strength: 14, radius: 58,
    points: [[-1000, -200, 124], [-1250, -700, 130], [-1300, -1100, 128]] },
  { id: 'head-north', kind: 'head', name: 'Coral Headwind', strength: 13, radius: 58,
    points: [[700, -1400, 130], [100, -1520, 128], [-500, -1300, 124]] },
];

export const LANE_KIND_INFO = {
  gold: { label: 'GOLD TRADE', effect: 'SURGE + FUEL RECOVERY', color: '#ffd257' },
  lift: { label: 'UPDRAFT', effect: 'LIFT + CLIMB', color: '#aef4ff' },
  head: { label: 'HEADWIND', effect: 'SLOW + FUEL BURN', color: '#9db4cf' },
  none: { label: 'OPEN AIR', effect: 'NO LANE', color: '#9fd3dc' },
};
