// The Kestrel Isles: eight hand-placed islands, plus the airstrip plateau cut into Kestrel Cay.
// Coordinates are metres; x is east, z is south, y is up. Heading 0 is north (-z).
export const ISLANDS = [
  { id: 'kestrel', name: 'Kestrel Cay', cx: 0, cz: 0, rx: 560, rz: 800, h: 66, seed: 11,
    plateau: { x: 40, z: 110, w: 150, l: 820, y: 46, blend: 95 } },
  { id: 'tallow', name: 'Tallow Reach', cx: -1250, cz: -700, rx: 390, rz: 310, h: 72, seed: 23 },
  { id: 'mango', name: 'Mango Shoal', cx: 950, cz: -900, rx: 350, rz: 430, h: 62, seed: 37 },
  { id: 'palmwick', name: 'Palmwick', cx: 1350, cz: 350, rx: 310, rz: 350, h: 56, seed: 41 },
  { id: 'halcyon', name: 'Halcyon Atoll', cx: 500, cz: 1250, rx: 430, rz: 270, h: 42, seed: 53 },
  { id: 'driftwood', name: 'Driftwood Key', cx: -900, cz: 1050, rx: 340, rz: 310, h: 58, seed: 67 },
  { id: 'beacon', name: 'Beacon Rock', cx: -1620, cz: 320, rx: 190, rz: 230, h: 96, seed: 71, spires: true },
  { id: 'coral', name: 'Coral Rest', cx: 50, cz: -1660, rx: 260, rz: 240, h: 50, seed: 83 },
];

export const RUNWAY = {
  id: 'kestrel-runway',
  label: 'Runway 18 · Kestrel Cay',
  x: 40, z: 110, y: 46.28, heading: 180,
  length: 680, width: 46, halfW: 23, halfL: 340,
  startZ: -230, endZ: 450,
};

export function islandById(id) {
  return ISLANDS.find((i) => i.id === id);
}
