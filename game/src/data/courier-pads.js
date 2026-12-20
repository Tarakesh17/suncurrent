// Courier Run: four island hilltop pads (A-D) for the four mail crates aboard at take-off.
export const COURIER_START = { x: 40, z: 520, y: 118, heading: 250, speed: 62, throttle: 0.75 };

export const COURIER_PADS = [
  { id: 'A', name: 'Kestrel Post', x: -170, z: 240, padRadius: 30, dropCeiling: 40 },
  { id: 'B', name: 'Tallow Reach', x: -1230, z: -680, padRadius: 32, dropCeiling: 44 },
  { id: 'C', name: 'Palmwick', x: 1340, z: 340, padRadius: 32, dropCeiling: 44 },
  { id: 'D', name: 'Driftwood Key', x: -900, z: 1030, padRadius: 32, dropCeiling: 44 },
];

export const COURIER_CARGO = COURIER_PADS.length;

// Dawn Post: five mail drops in a rose-gold dawn (Mango Shoal replaces Palmwick, Driftwood Key is Pad E).
export const DAWN_PADS = [
  { id: 'A', name: 'Kestrel Post', x: -170, z: 240, padRadius: 30, dropCeiling: 40 },
  { id: 'B', name: 'Tallow Reach', x: -1230, z: -680, padRadius: 32, dropCeiling: 44 },
  { id: 'C', name: 'Mango Shoal', x: 880, z: -850, padRadius: 32, dropCeiling: 44 },
  { id: 'D', name: 'Palmwick', x: 1340, z: 340, padRadius: 32, dropCeiling: 44 },
  { id: 'E', name: 'Driftwood Key', x: -900, z: 1030, padRadius: 32, dropCeiling: 44 },
];

export const DAWN_CARGO = DAWN_PADS.length;

// Island Hop: three hilltop drops (A Kestrel Post, B Tallow Reach, C Driftwood Key), then land runway 18.
export const HOP_PADS = [
  { id: 'A', name: 'Kestrel Post', x: -170, z: 240, padRadius: 30, dropCeiling: 40 },
  { id: 'B', name: 'Tallow Reach', x: -1230, z: -680, padRadius: 32, dropCeiling: 44 },
  { id: 'C', name: 'Driftwood Key', x: -900, z: 1030, padRadius: 32, dropCeiling: 44 },
];

export const HOP_CARGO = HOP_PADS.length;
