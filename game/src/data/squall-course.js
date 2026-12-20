// Squall Line course: eight storm rings threaded along the Tallow / Halcyon shear.
// Squall start mirrors Ring Run's climb-out, placed on the first shear leg; rings face the previous point.
export const SQUALL_START = { x: 120, z: 380, y: 116, heading: 305, speed: 66, throttle: 0.78 };

export const SQUALL_COURSE = [
  { id: 1, name: 'Kestrel Shear', x: -120, y: 126, z: -120, face: { x: 120, z: 380 } },
  { id: 2, name: 'Tallow Gate', x: -760, y: 130, z: -430, face: { x: -120, z: -120 } },
  { id: 3, name: 'Tallow Shear', x: -1180, y: 132, z: -560, face: { x: -760, z: -430 } },
  { id: 4, name: 'Tallow Ridge', x: -1230, y: 138, z: -820, face: { x: -1180, z: -560 } },
  { id: 5, name: 'Driftwood Run', x: -1040, y: 130, z: 820, face: { x: -1230, z: -820 } },
  { id: 6, name: 'Driftwood Trade', x: -760, y: 128, z: 1120, face: { x: -1040, z: 820 } },
  { id: 7, name: 'Halcyon West', x: -120, y: 145, z: 1280, face: { x: -760, z: 1120 } },
  { id: 8, name: 'Kestrel Return', x: 520, y: 132, z: 720, face: { x: -120, z: 1280 } },
];

export const SQUALL_TIME_LIMIT = 140;
export const SQUALL_RING_RADIUS = 18;
export const SQUALL_RING_PASS_RADIUS = 20;
