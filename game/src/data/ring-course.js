// Ring Run course: ten gates threaded through the archipelago and along the gold / lift lanes.
// start is where the Kestrel climbs out on mission start; rings carry position and facing point.
export const RING_START = { x: 60, z: 640, y: 112, heading: 345, speed: 64, throttle: 0.72 };

export const RING_COURSE = [
  { id: 1, name: 'South Bank', x: 0, y: 104, z: 420, face: { x: 60, z: 640 } },
  { id: 2, name: 'Kestrel Ridge', x: 120, y: 122, z: -260, face: { x: 0, z: 420 } },
  { id: 3, name: 'Mango Gate', x: 520, y: 135, z: -640, face: { x: 120, z: -260 } },
  { id: 4, name: 'Mango Shoal', x: 960, y: 140, z: -560, face: { x: 520, z: -640 } },
  { id: 5, name: 'Palmwick Rise', x: 1310, y: 128, z: -80, face: { x: 960, z: -560 } },
  { id: 6, name: 'Palmwick South', x: 1120, y: 118, z: 520, face: { x: 1310, z: -80 } },
  { id: 7, name: 'Halcyon Entry', x: 760, y: 128, z: 1040, face: { x: 1120, z: 520 } },
  { id: 8, name: 'Halcyon Atoll', x: 420, y: 165, z: 1320, face: { x: 760, z: 1040 } },
  { id: 9, name: 'Tallow Crossing', x: -160, y: 152, z: 1300, face: { x: 420, z: 1320 } },
  { id: 10, name: 'Driftwood Gate', x: -520, y: 140, z: 1180, face: { x: -160, z: 1300 } },
];

export const RING_RADIUS = 18;
export const RING_PASS_RADIUS = 20;
export const RING_TIME_LIMIT = 160;
