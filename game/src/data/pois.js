// Ten discoverable landmarks for Free Flight. Coordinates are in world metres;
// focus is the point in the air where the discovery check is measured.
export const POIS = [
  {
    id: 'lighthouse', name: 'Kestrel Light', kind: 'lighthouse',
    x: 420, z: 140, focusY: 48, radius: 120, island: 'kestrel',
    blurb: 'The old keeper\u2019s lamp on the Kestrel headland still turns every dusk.',
  },
  {
    id: 'old-fort', name: 'Kestrel Old Fort', kind: 'old-fort',
    x: -150, z: -180, focusY: 76, radius: 120, island: 'kestrel',
    blurb: 'Battered stone walls the first settlers raised against the trade winds.',
  },
  {
    id: 'waterfall-cove', name: 'Tallow Falls', kind: 'waterfall',
    x: -1080, z: -860, focusY: 62, radius: 120, island: 'tallow',
    blurb: 'A high jungle fall spilling into a turquoise cove.',
  },
  {
    id: 'lagoon', name: 'Mango Lagoon', kind: 'lagoon',
    x: 720, z: -1080, focusY: 46, radius: 120, island: 'mango',
    blurb: 'Shallow turquoise water ringed by pale sand and leaning palms.',
  },
  {
    id: 'observatory', name: 'Palmwick Observatory', kind: 'observatory',
    x: 1350, z: 350, focusY: 78, radius: 120, island: 'palmwick',
    blurb: 'A white dome on the ridge, pointed at the night trades.',
  },
  {
    id: 'wind-farm', name: 'Halcyon Wind Farm', kind: 'wind-farm',
    x: 500, z: 1250, focusY: 66, radius: 120, island: 'halcyon',
    blurb: 'Five great turbines combing the ridge wind.',
  },
  {
    id: 'shipwreck', name: 'Driftwood Wreck', kind: 'shipwreck',
    x: -1040, z: 820, focusY: 28, radius: 120, island: 'driftwood',
    blurb: 'The ribs of an old trader left on the Driftwood shore.',
  },
  {
    id: 'volcano', name: 'Beacon Firepeak', kind: 'volcano',
    x: -1620, z: 320, focusY: 156, radius: 160, island: 'beacon',
    blurb: 'The smoking summit that gave Beacon isle its name.',
  },
  {
    id: 'sea-arch', name: 'Coral Gate', kind: 'sea-arch',
    x: 40, z: -1920, focusY: 16, radius: 120, island: 'coral', flyThrough: true,
    blurb: 'A natural rock arch in open water \u2014 thread it low and level.',
  },
  {
    id: 'radio-mast', name: 'Coral Relay Mast', kind: 'radio-mast',
    x: 50, z: -1660, focusY: 86, radius: 130, island: 'coral',
    blurb: 'A banded mast blinking over the southern reef.',
  },
];

export const POI_BY_ID = Object.fromEntries(POIS.map((p) => [p.id, p]));
