// HUD render orchestrator: clears the overlay canvas and draws every instrument card in a fixed order.
import { HUD_W, HUD_H } from './hud-canvas.js';
import { drawCompassTape } from './hud-compass.js';
import { drawMissionCard } from './hud-mission-card.js';
import { drawFreeCard } from './hud-free-card.js';
import { drawWindCard } from './hud-wind-card.js';
import { drawInstruments } from './hud-instruments.js';
import { drawMinimap } from './hud-minimap.js';
import { drawGuidanceBack, drawGuidanceFront } from './hud-guidance.js';
import { drawCockpitFrame } from './hud-cockpit.js';

export function createHudRenderer(canvas) {
  canvas.width = HUD_W;
  canvas.height = HUD_H;
  const ctx = canvas.getContext('2d');

  function render({ state, run, camera, world, time, showHint = true }) {
    ctx.clearRect(0, 0, HUD_W, HUD_H);
    if (state.view === 'cockpit') drawCockpitFrame(ctx, state, time);
    drawGuidanceBack(ctx, state, run, camera, time);
    drawCompassTape(ctx, state, run, time);
    if (run && run.id === 'free') drawFreeCard(ctx, state, run, time);
    else drawMissionCard(ctx, state, run, time);
    drawWindCard(ctx, state, run, time);
    drawInstruments(ctx, state, run, time);
    drawMinimap(ctx, state, run, world, time);
    drawGuidanceFront(ctx, state, run, time, showHint);
  }

  function clear() {
    ctx.clearRect(0, 0, HUD_W, HUD_H);
  }

  return { canvas, ctx, render, clear };
}
