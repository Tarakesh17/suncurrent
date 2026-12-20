// Assemble the whole Kestrel Isles scene: sky, sea, islands, groves, rocks, runway, clouds and wind lanes.
import * as THREE from 'three';
import { buildSky } from './sky-dome.js';
import { buildSea } from './sea-surface.js';
import { buildArchipelago } from './archipelago.js';
import { buildPalmGroves } from './palm-groves.js';
import { buildRockOutcrops } from './rock-outcrops.js';
import { buildClouds } from './clouds.js';
import { buildRunway } from './runway-strip.js';
import { buildLanePaths } from '../lanes/lane-path.js';
import { createLaneField } from '../lanes/lane-field.js';
import { buildLaneRibbons } from '../lanes/lane-ribbons.js';
import { buildLaneStreaks } from '../lanes/lane-streaks.js';
import { buildLandmarks } from './landmarks.js';

export function buildWorld(scene, seed = 1) {
  scene.background = new THREE.Color(0x9fd8f2);
  scene.fog = new THREE.Fog(0xd4f0f6, 1100, 6800);

  const timeUniform = { value: 0 };
  const sky = buildSky(scene);
  const sea = buildSea(scene, timeUniform);
  const islands = buildArchipelago(scene);
  const palms = buildPalmGroves(scene, seed);
  const rocks = buildRockOutcrops(scene, seed);
  const clouds = buildClouds(scene, seed);
  const runway = buildRunway(scene);
  const landmarks = buildLandmarks(scene);

  const lanePaths = buildLanePaths();
  const laneField = createLaneField(lanePaths);
  const laneRibbons = buildLaneRibbons(scene, lanePaths, timeUniform);
  const laneStreaks = buildLaneStreaks(scene, lanePaths, seed);

  return {
    seed, timeUniform, sky, sea, islands, palms, rocks, clouds, runway, landmarks,
    lanePaths, laneField, laneRibbons, laneStreaks,
    update(time) {
      const t = Number.isFinite(time) ? time : 0;
      timeUniform.value = t;
      clouds.update(t);
      laneStreaks.update(t);
      landmarks.update(t);
    },
  };
}
