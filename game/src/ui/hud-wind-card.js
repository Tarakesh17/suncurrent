// Top-right wind lane card: current lane name, effect, in-lane state and nearest-lane pointer.
import { drawGlassPanel, drawText, drawPill, drawBar, laneColor, DISPLAY } from './hud-canvas.js';
import { LANE_KIND_INFO } from '../data/wind-lanes.js';
import { angleDiffDeg } from '../core/math-helpers.js';

function chevrons(ctx, x, y, color, time, active) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 0; i < 3; i += 1) {
    const phase = active ? (time * 2.2 + i * 0.35) % 1 : 0;
    const alpha = active ? 0.45 + 0.55 * Math.sin(Math.PI * phase) : 0.55;
    ctx.globalAlpha = alpha;
    const ox = x + i * 15 + (active ? phase * 4 : 0);
    ctx.beginPath();
    ctx.moveTo(ox, y - 8);
    ctx.lineTo(ox + 8, y);
    ctx.lineTo(ox, y + 8);
    ctx.stroke();
  }
  ctx.restore();
}

function laneDirText(state, run) {
  const lane = state.lane;
  if (!lane || lane.dist === Infinity || lane.dist > 900) return '';
  // nearest lane centre came back in state.lane.cx/cz when sampled
  const dx = (lane.cx ?? state.pos.x) - state.pos.x;
  const dz = (lane.cz ?? state.pos.z) - state.pos.z;
  if (Math.hypot(dx, dz) < 6) return 'HERE';
  const bearing = (Math.atan2(dx, -dz) * 180 / Math.PI + 360) % 360;
  const rel = angleDiffDeg(bearing, state.heading);
  if (Math.abs(rel) < 38) return 'AHEAD';
  return rel > 0 ? 'TO THE RIGHT' : 'TO THE LEFT';
}

export function drawWindCard(ctx, state, run, time) {
  const x = 894;
  const y = 18;
  const w = 362;
  const h = 148;
  const lane = state.lane || { kind: 'none', inside: false, dist: Infinity };
  const inside = !!lane.inside;
  const info = LANE_KIND_INFO[inside ? lane.kind : 'none'];
  const nearKind = lane.kind && lane.kind !== 'none' ? lane.kind : 'none';
  const nearInfo = LANE_KIND_INFO[nearKind];
  const color = inside ? laneColor(lane.kind) : '#9fd3dc';
  drawGlassPanel(ctx, x, y, w, h, { accent: inside ? color : null });

  drawText(ctx, 'WIND LANE', x + 22, y + 28, 12.5, '#9fd3dc', { weight: 900, spacing: 1.5 });
  if (inside) {
    const pulse = 0.8 + 0.2 * Math.sin(time * 7);
    drawPill(ctx, x + w - 132, y + 12, 112, 24, 'rgba(255, 210, 87, 0.22)', color, { radius: 12, lineWidth: 1.6 });
    drawText(ctx, 'IN LANE', x + w - 76, y + 29, 11.5, color, { weight: 900, spacing: 1.2, align: 'center' });
    ctx.save();
    ctx.globalAlpha = pulse;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x + w - 118, y + 24, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else {
    drawText(ctx, lane.dist < 900 ? `${Math.round(lane.dist)} m AWAY` : 'CLEAR SKIES', x + w - 22, y + 28, 11.5, '#bfe4ec', { weight: 800, spacing: 1.0, align: 'right' });
  }

  const near = nearKind !== 'none' && lane.dist < 640;
  const title = inside ? info.label : (near ? nearInfo.label + ' NEAR' : 'OPEN AIR');
  const titleColor = inside ? color : (near ? laneColor(nearKind) : '#fff7e3');
  chevrons(ctx, x + 22, y + 62, titleColor, time, inside && (lane.kind === 'gold' || lane.kind === 'lift'));
  drawText(ctx, title, x + 74, y + 72, inside ? 28 : 26, titleColor, { font: DISPLAY, weight: 900, maxWidth: w - 96 });

  const effect = inside
    ? info.effect + (lane.kind === 'gold' ? ` · ${Math.round(lane.strength * lane.influence)} kt push` : lane.kind === 'lift' ? ` · +${Math.round(lane.strength * lane.influence)} m/s` : ` · ${Math.round(lane.strength * lane.influence)} kt`)
    : near
      ? `${nearInfo.effect} · ${laneDirText(state, run)}`
      : 'Gold = surge, blue = lift, dark = headwind';
  drawText(ctx, effect, x + 22, y + 94, 12.5, inside ? '#fff3c4' : '#c9edf4', { weight: 800, spacing: 0.3, maxWidth: w - 44 });

  // proximity / strength bar
  let fill = 0;
  let barColor = '#5af0dc';
  if (inside) {
    fill = Math.max(0.18, lane.influence);
    barColor = color;
  } else if (lane.dist < 600) {
    fill = Math.max(0, 1 - lane.dist / 600);
    barColor = laneColor(lane.kind);
  }
  drawBar(ctx, x + 22, y + 108, w - 44, 11, fill, barColor, { border: 'rgba(196,240,250,0.3)' });

  const sub = inside
    ? `RIDE IT · ${Math.round((lane.radius - lane.dist))} m INSIDE THE CURRENT`
    : lane.dist < 900 && nearKind !== 'none'
      ? `NEAREST · ${nearInfo.label} ${Math.round(lane.dist)} m`
      : 'CLIMB TOWARD A COLOURED LANE';
  drawText(ctx, sub, x + 22, y + 138, 10.5, '#9fd3dc', { weight: 800, spacing: 1.1 });
}
