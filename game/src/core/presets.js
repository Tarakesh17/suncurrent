// Time-of-day and weather looks for Suncurrent. Each preset mutates the live sky, lights, sea,
// clouds, fog and background so switching back to Day restores the exact baseline scene.
export const PRESET_ORDER = ['dawn', 'day', 'golden', 'squall'];
export const DEFAULT_PRESET = 'day';

export const PRESETS = {
  day: {
    id: 'day',
    label: 'Day',
    windScale: 1,
    sky: { zenith: '#1870c8', mid: '#5fb4ea', horizon: '#e4f4f7', warm: '#ffe0a0', sunDir: [0.42, 0.62, 0.36] },
    hemi: { sky: 0xcfeaff, ground: 0x699f86, intensity: 1.15 },
    sun: { color: 0xfff2d4, intensity: 2.25 },
    fill: { color: 0x9fdcff, intensity: 0.45 },
    sea: { deep: '#0a8298', shallow: '#36cfc6', foam: '#f1fffb', horizon: '#cfeef5' },
    cloud: { color: 0xffffff, emissive: 0xfff1da, emissiveIntensity: 0.4 },
    fog: { color: 0xd4f0f6, near: 1100, far: 6800 },
    background: 0x9fd8f2,
  },
  dawn: {
    id: 'dawn',
    label: 'Dawn',
    windScale: 1.15,
    sky: { zenith: '#5568b0', mid: '#d99cb8', horizon: '#ffd2b8', warm: '#ffb27a', sunDir: [0.75, 0.22, 0.45] },
    hemi: { sky: 0xe6d4f2, ground: 0x8a6f7a, intensity: 1.05 },
    sun: { color: 0xffd2a0, intensity: 2.35 },
    fill: { color: 0xb9b2ff, intensity: 0.5 },
    sea: { deep: '#34487a', shallow: '#b987a4', foam: '#fff3ec', horizon: '#f7d2c8' },
    cloud: { color: 0xfff0f5, emissive: 0xffb98f, emissiveIntensity: 0.5 },
    fog: { color: 0xe6c4d0, near: 1000, far: 6200 },
    background: 0xecc6d0,
  },
  golden: {
    id: 'golden',
    label: 'Golden Hour',
    windScale: 1.0,
    sky: { zenith: '#1d3578', mid: '#d98b4a', horizon: '#ffd27a', warm: '#ffb347', sunDir: [0.72, 0.16, 0.52] },
    hemi: { sky: 0xffd9a8, ground: 0x7a5a40, intensity: 0.95 },
    sun: { color: 0xffbf62, intensity: 3.0 },
    fill: { color: 0x7f9fe0, intensity: 0.4 },
    sea: { deep: '#12406a', shallow: '#e7a35c', foam: '#fff4d6', horizon: '#ffcf86' },
    cloud: { color: 0xffe3bd, emissive: 0xffb35c, emissiveIntensity: 0.55 },
    fog: { color: 0xf2c58e, near: 900, far: 5800 },
    background: 0xf2bb78,
  },
  squall: {
    id: 'squall',
    label: 'Squall',
    windScale: 1.35,
    sky: { zenith: '#263a48', mid: '#4b6a74', horizon: '#93a9a8', warm: '#8fa3a0', sunDir: [0.35, 0.35, 0.87] },
    hemi: { sky: 0x8ea4b0, ground: 0x3f5650, intensity: 0.9 },
    sun: { color: 0xc7d6e0, intensity: 0.95 },
    fill: { color: 0x7f95a8, intensity: 0.35 },
    sea: { deep: '#16383f', shallow: '#4f7a74', foam: '#d7e6e3', horizon: '#8aa3a4' },
    cloud: { color: 0x9aa9b4, emissive: 0x5f7382, emissiveIntensity: 0.15 },
    fog: { color: 0x8ea3a8, near: 500, far: 3800 },
    background: 0x7f979d,
  },
};

export function getPreset(id) {
  return PRESETS[id] || PRESETS[DEFAULT_PRESET];
}

export function applyPreset(world, scene, id) {
  const preset = getPreset(id);
  const { sky, sea, clouds } = world;

  const su = sky.mesh.material.uniforms;
  su.uZenith.value.set(preset.sky.zenith);
  su.uMid.value.set(preset.sky.mid);
  su.uHorizon.value.set(preset.sky.horizon);
  su.uWarm.value.set(preset.sky.warm);
  su.uSunDir.value.set(preset.sky.sunDir[0], preset.sky.sunDir[1], preset.sky.sunDir[2]).normalize();
  sky.sun.position.copy(su.uSunDir.value).multiplyScalar(1400);
  sky.sun.color.set(preset.sun.color);
  sky.sun.intensity = preset.sun.intensity;
  sky.hemi.color.set(preset.hemi.sky);
  sky.hemi.groundColor.set(preset.hemi.ground);
  sky.hemi.intensity = preset.hemi.intensity;
  sky.fill.color.set(preset.fill.color);
  sky.fill.intensity = preset.fill.intensity;

  const seaU = sea.material.uniforms;
  seaU.uDeep.value.set(preset.sea.deep);
  seaU.uShallow.value.set(preset.sea.shallow);
  seaU.uFoam.value.set(preset.sea.foam);
  seaU.uHorizon.value.set(preset.sea.horizon);

  clouds.mesh.material.color.set(preset.cloud.color);
  clouds.mesh.material.emissive.set(preset.cloud.emissive);
  clouds.mesh.material.emissiveIntensity = preset.cloud.emissiveIntensity;

  if (scene) {
    if (scene.fog) {
      scene.fog.color.set(preset.fog.color);
      scene.fog.near = preset.fog.near;
      scene.fog.far = preset.fog.far;
    }
    if (scene.background && typeof scene.background.set === 'function') scene.background.set(preset.background);
  }
  return preset;
}
