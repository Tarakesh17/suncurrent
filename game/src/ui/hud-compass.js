// Top-centre heading tape with compass ticks, cardinal names and a target bearing diamond.
import { drawGlassPanel, drawText, DISPLAY } from './hud-canvas.js';
import { angleDiffDeg } from '../core/math-helpers.js';

const CARDINALS = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };

export function drawCompassTape(ctx, state, run, time) {
  const x = 404;
  const y = 14;
  const w = 472;
  const h = 52;
  drawGlassPanel(ctx, x, y, w, h, { radius: 16, top: 'rgba(14, 68, 86, 0.7)', bottom: 'rgba(8, 46, 62, 0.7)' });
  const cx = x + w / 2;
  const ppd = 3.5;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x + 12, y + 2, w - 24, h - 4);
  ctx.clip();
  const heading = state.heading;
  const start = Math.floor((heading - 74) / 15) * 15;
  for (let d = start; d <= heading + 74; d += 15) {
    const off = angleDiffDeg(d, heading);
    const px = cx + off * ppd;
    const norm = ((d % 360) + 360) % 360;
    const major = norm % 45 === 0;
    const mid = norm % 30 === 0;
    ctx.strokeStyle = major ? 'rgba(255, 247, 227, 0.95)' : 'rgba(200, 238, 246, 0.55)';
    ctx.lineWidth = major ? 2.2 : 1.4;
    ctx.beginPath();
    ctx.moveTo(px, y + 9);
    ctx.lineTo(px, y + (major ? 19 : mid ? 16 : 14));
    ctx.stroke();
    if (major) {
      const label = CARDINALS[norm];
      drawText(ctx, label, px, y + 37, label.length === 1 ? 16 : 12, label === 'N' ? '#ffd257' : '#fff7e3', {
        font: DISPLAY, align: 'center', weight: 900, shadow: true,
      });
    } else if (mid) {
      drawText(ctx, String(norm), px, y + 34, 10, 'rgba(200,236,244,0.75)', { align: 'center', weight: 700 });
    }
  }
  ctx.restore();

  // centre caret and heading readout box
  ctx.save();
  ctx.fillStyle = '#ffd257';
  ctx.beginPath();
  ctx.moveTo(cx, y + h - 2);
  ctx.lineTo(cx - 7, y + h - 13);
  ctx.lineTo(cx + 7, y + h - 13);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 210, 87, 0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx, y + 4);
  ctx.lineTo(cx, y + h - 12);
  ctx.stroke();
  ctx.restore();

  // target bearing diamond on the tape
  if (run && run.target && run.target.pos) {
    const t = run.target.pos;
    const bearing = (Math.atan2(t.x - state.pos.x, -(t.z - state.pos.z)) * 180 / Math.PI + 360) % 360;
    const off = angleDiffDeg(bearing, heading);
    const px = Math.max(x + 20, Math.min(x + w - 20, cx + off * ppd));
    ctx.save();
    ctx.translate(px, y + h - 7);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#ffd257';
    ctx.fillRect(-4.5, -4.5, 9, 9);
    ctx.strokeStyle = 'rgba(6, 38, 50, 0.9)';
    ctx.lineWidth = 2;
    ctx.strokeRect(-4.5, -4.5, 9, 9);
    ctx.restore();
  }
  // small tick pulse at centre when inside a gold lane
  if (state.lane.inside && state.lane.kind === 'gold') {
    const a = 0.35 + 0.25 * Math.sin(time * 6);
    ctx.save();
    ctx.strokeStyle = `rgba(255, 210, 87, ${a})`;
    ctx.lineWidth = 3;
    ctx.strokeRect(x + 2, y + 2, w - 4, h - 4);
    ctx.restore();
  }
}
