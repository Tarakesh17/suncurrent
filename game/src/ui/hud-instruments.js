// Bottom-left instrument panel: big airspeed, altitude, heading, plus throttle, fuel and hull bars.
import { drawGlassPanel, drawText, drawBar, DISPLAY } from './hud-canvas.js';
import { SETTINGS } from '../core/settings.js';

const CARDINAL_8 = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

function cardinal(hdg) {
  return CARDINAL_8[Math.round(((hdg % 360) + 360) % 360 / 45) % 8];
}

function barColor(frac, kind) {
  if (kind === 'fuel') {
    if (frac < 0.15) return '#ff6f5b';
    if (frac < 0.3) return '#ffb84d';
    return '#5af0dc';
  }
  if (kind === 'hull') {
    if (frac < 0.3) return '#ff6f5b';
    if (frac < 0.6) return '#ffb84d';
    return '#7be495';
  }
  return '#ffd257';
}

export function drawInstruments(ctx, state, run, time) {
  const x = 24;
  const y = 506;
  const w = 362;
  const h = 196;
  drawGlassPanel(ctx, x, y, w, h);

  const speed = Math.round(state.speed);
  const alt = Math.max(0, Math.round(state.pos.y));
  const hdg = Math.round(((state.heading % 360) + 360) % 360) % 360;

  // AIRSPEED
  drawText(ctx, 'AIRSPEED', x + 22, y + 26, 11, '#9fd3dc', { weight: 900, spacing: 1.4 });
  const spColor = state.stalled ? '#ffb84d' : state.overspeed ? '#ff8a76' : '#fff7e3';
  drawText(ctx, String(speed), x + 22, y + 72, 46, spColor, { font: DISPLAY, weight: 900 });
  drawText(ctx, 'kts', x + 24 + String(speed).length * 29, y + 72, 14, '#9fd3dc', { weight: 800 });
  drawText(ctx, `STALL ${SETTINGS.flight.stallSpeed}`, x + 22, y + 88, 10, state.stalled ? '#ffb84d' : 'rgba(190, 232, 242, 0.72)', { weight: 800, spacing: 0.8 });

  // ALTITUDE
  const altX = x + 166;
  drawText(ctx, 'ALTITUDE', altX, y + 26, 11, '#9fd3dc', { weight: 900, spacing: 1.4 });
  drawText(ctx, String(alt), altX, y + 70, 35, '#fff7e3', { font: DISPLAY, weight: 900 });
  drawText(ctx, 'm', altX + 2 + String(alt).length * 22, y + 70, 14, '#9fd3dc', { weight: 800 });
  const vs = Math.round(state.verticalSpeed || 0);
  // climb arrow + vertical speed hint
  const climb = vs > 0.5 ? '▲' : vs < -0.5 ? '▼' : '•';
  drawText(ctx, `${climb} ${Math.abs(vs)} m/s`, altX, y + 88, 10.5, vs < -7 ? '#ffb84d' : '#bfe8f2', { weight: 800, spacing: 0.4 });

  // HEADING
  const hdgX = x + w - 22;
  drawText(ctx, 'HEADING', hdgX, y + 26, 11, '#9fd3dc', { weight: 900, spacing: 1.4, align: 'right' });
  drawText(ctx, `${String(hdg).padStart(3, '0')}°`, hdgX, y + 70, 31, '#fff7e3', { font: DISPLAY, weight: 900, align: 'right' });
  drawText(ctx, `${cardinal(state.heading)} · WIND ${state.crosswind ? `→ ${state.crosswind.toFixed(1)}` : 'CALM'}`, hdgX, y + 88, 10.5, '#bfe8f2', { weight: 800, spacing: 0.4, align: 'right' });

  // bars
  const bx = x + 66;
  const bw = 222;
  const rows = [
    { label: 'THR', frac: state.throttle, text: `${Math.round(state.throttle * 100)}%`, color: barColor(state.throttle, 'thr') },
    { label: 'FUEL', frac: state.fuel / Math.max(1, state.fuelMax), text: `${Math.round((state.fuel / Math.max(1, state.fuelMax)) * 100)}%`, color: barColor(state.fuel / Math.max(1, state.fuelMax), 'fuel') },
    { label: 'HULL', frac: state.hull / 100, text: `${Math.round(state.hull)}%`, color: barColor(state.hull / 100, 'hull') },
  ];
  rows.forEach((row, i) => {
    const by = y + 111 + i * 27;
    const danger = (i === 1 && row.frac < 0.22) || (i === 2 && row.frac < 0.3);
    drawText(ctx, row.label, x + 22, by + 11, 11.5, danger ? '#ffb09f' : '#c9edf4', { weight: 900, spacing: 1.0 });
    drawBar(ctx, bx, by, bw, 12, row.frac, row.color);
    // tick marks at quarters
    ctx.save();
    ctx.fillStyle = 'rgba(7, 38, 50, 0.55)';
    for (let q = 1; q < 4; q += 1) ctx.fillRect(bx + (bw * q) / 4 - 0.7, by + 1, 1.4, 10);
    ctx.restore();
    drawText(ctx, row.text, x + w - 22, by + 11, 12.5, danger ? '#ffb09f' : '#fff7e3', { weight: 900, align: 'right' });
    if (i === 1 && state.boost) {
      drawText(ctx, 'BOOST', bx + bw - 26, by - 3, 10, '#ffd257', { weight: 900, spacing: 1.0, align: 'right' });
    }
  });

  // status chips for stall / overspeed / low fuel inside the panel header
  if (state.stalled) {
    const a = 0.65 + 0.35 * Math.abs(Math.sin(time * 8));
    ctx.save();
    ctx.globalAlpha = a;
    drawText(ctx, 'STALL', x + 112, y + 26, 12, '#ffb84d', { weight: 900, spacing: 1.4 });
    ctx.restore();
  }
  if (state.overspeed) {
    drawText(ctx, 'OVERSPEED', x + 166, y + 26, 12, '#ff8a76', { weight: 900, spacing: 1.2 });
  }
  void run;
}
