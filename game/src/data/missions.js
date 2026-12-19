// Mission select cards shown on the title screen and in the debrief flow.
export const MISSIONS = [
  {
    id: 'rings', num: '01', title: 'Ring Run', short: 'Ring Run',
    tagline: 'Thread ten gold rings across the isles on the trade lanes.',
    goal: '10 rings · 2:30 limit · ride gold lanes for speed',
    accent: '#ffd257',
  },
  {
    id: 'courier', num: '02', title: 'Courier Run', short: 'Courier',
    tagline: 'Haul four mail crates to the hilltop island pads before the tank runs dry.',
    goal: '4 pads · 4 crates · cargo weight costs thrust and fuel',
    accent: '#ffb26b',
  },
  {
    id: 'landing', num: '03', title: 'Crosswind Landing', short: 'Landing',
    tagline: 'Bring her home to Kestrel runway 18 in a crosswind and roll to a stop.',
    goal: 'Line up · flare · touch down gently · stop on the strip',
    accent: '#7fe7ff',
  },
];

export const MISSION_BY_ID = Object.fromEntries(MISSIONS.map((m) => [m.id, m]));
