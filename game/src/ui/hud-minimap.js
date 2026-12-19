// Bottom-right isles plot: stylised chart of the eight islands, wind lanes, runway, targets and aircraft.
import { drawGlassPanel, drawText, DISPLAY } from './hud-canvas.js';
import { ISLANDS, RUNWAY } from '../data/islands.js';
import { RING_COURSE } from '../data/ring-course.js';
import { COURIER_PADS } from '../data/courier-pads.js';

const LANE_CSS = { gold: '#ffd257', lift: '#aef4ff', head: '#8fa6c6' };

export function drawMinimap(ctx, state, run, world, time) {
  const x = 894;
  const y = 506;
  const w = 362;
  const h = 196;
  drawGlassPanel(ctx, x, y, w, h);

  const mx = x + 12;
  const my = y + 12;
  const mw = 234;
  const mh = 172;
  const cx = mx + mw / 2;
  const cy = my + mh / 2;
  const scale = 166 / 4400;
  const toX = (wx) => cx + wx * scale;
  const toY = (wz) => cy + wz * scale;

  ctx.save();
  ctx.beginPath();
  ctx.rect(mx, my, mw, mh);
  ctx.clip();
  const sea = ctx.createLinearGradient(mx, my, mx + mw, my + mh);
  sea.addColorStop(0, '#0e5872');
  sea.addColorStop(1, '#187e95');
  ctx.fillStyle = sea;
  ctx.fillRect(mx, my, mw, mh);

  // faint latitude / longitude graticule
  ctx.strokeStyle = 'rgba(180, 235, 245, 0.12)';
  ctx.lineWidth = 1;
  for (let g = -2000; g <= 2000; g += 1000) {
    ctx.beginPath();
    ctx.moveTo(toX(g), my);
    ctx.lineTo(toX(g), my + mh);
    ctx.moveTo(mx, toY(g));
    ctx.lineTo(mx + mw, toY(g));
    ctx.stroke();
  }

  // islands
  for (const isl of ISLANDS) {
    ctx.beginPath();
    ctx.ellipse(toX(isl.cx), toY(isl.cz), isl.rx * scale, isl.rz * scale, 0, 0, Math.PI * 2);
    ctx.fillStyle = isl.id === 'beacon' ? '#8fa98d' : '#63c167';
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = 'rgba(250, 236, 196, 0.9)';
    ctx.stroke();
    if (isl.id === 'kestrel') {
      // plateau + runway
      ctx.strokeStyle = 'rgba(255, 247, 227, 0.95)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(toX(RUNWAY.x), toY(RUNWAY.startZ));
      ctx.lineTo(toX(RUNWAY.x), toY(RUNWAY.endZ));
      ctx.stroke();
    }
  }

  // wind lanes
  if (world && world.lanePaths) {
    for (const lane of world.lanePaths) {
      ctx.beginPath();
      lane.points.forEach((p, i) => {
        const px = toX(p.x);
        const py = toY(p.z);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.strokeStyle = LANE_CSS[lane.kind] || '#fff';
      ctx.globalAlpha = lane.kind === 'head' ? 0.65 : 0.9;
      ctx.lineWidth = lane.kind === 'head' ? 2.2 : 2.4;
      ctx.setLineDash(lane.kind === 'head' ? [5, 4] : []);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
  }

  // mission markers
  if (run) {
    if (run.id === 'rings') {
      RING_COURSE.forEach((r, i) => {
        const done = i < (run.rings ? run.rings.passed : 0);
        const next = run.rings && i === run.rings.next && run.phase === 'flying';
        ctx.beginPath();
        ctx.arc(toX(r.x), toY(r.z), next ? 4 + Math.sin(time * 5) * 0.8 : 2.4, 0, Math.PI * 2);
        ctx.fillStyle = done ? '#67e7a6' : next ? '#ffd257' : '#fff3c4';
        ctx.fill();
      });
    } else if (run.id === 'courier') {
      COURIER_PADS.forEach((p, i) => {
        const done = run.pads && run.pads.delivered[i];
        const next = run.pads && i === run.pads.next;
        const px = toX(p.x);
        const py = toY(p.z);
        ctx.fillStyle = done ? '#67e7a6' : next ? '#ffd257' : '#bfe8f2';
        ctx.fillRect(px - 3.5, py - 3.5, 7, 7);
        ctx.strokeStyle = 'rgba(6, 38, 50, 0.85)';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(px - 3.5, py - 3.5, 7, 7);
      });
    } else if (run.id === 'landing') {
      // extended centreline ticks
      ctx.strokeStyle = 'rgba(255, 210, 87, 0.75)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(toX(RUNWAY.x), toY(-900));
      ctx.lineTo(toX(RUNWAY.x), toY(RUNWAY.startZ));
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (run.target && run.target.pos) {
      const px = toX(run.target.pos.x);
      const py = toY(run.target.pos.z);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(Math.PI / 4 + Math.sin(time * 3) * 0.15);
      ctx.strokeStyle = '#ffd257';
      ctx.lineWidth = 2.2;
      ctx.strokeRect(-6, -6, 12, 12);
      ctx.restore();
    }
  }

  // own aircraft triangle
  const px = toX(state.pos.x);
  const py = toY(state.pos.z);
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(state.heading * Math.PI / 180);
  ctx.beginPath();
  ctx.moveTo(0, -9);
  ctx.lineTo(6.5, 7);
  ctx.lineTo(0, 3.6);
  ctx.lineTo(-6.5, 7);
  ctx.closePath();
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#0a3f4f';
  ctx.stroke();
  ctx.restore();
  ctx.restore();

  // map frame + north marker
  ctx.save();
  ctx.strokeStyle = 'rgba(196, 240, 250, 0.42)';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(mx, my, mw, mh);
  drawText(ctx, 'N', mx + 12, my + 18, 12, '#fff7e3', { font: DISPLAY, weight: 900, align: 'center' });
  ctx.fillStyle = '#ffd257';
  ctx.beginPath();
  ctx.moveTo(mx + 12, my + 23);
  ctx.lineTo(mx + 7, my + 31);
  ctx.lineTo(mx + 17, my + 31);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // right column: legend + target
  const lx = x + 262;
  drawText(ctx, 'ISLES PLOT', lx, y + 30, 12, '#ffd257', { weight: 900, spacing: 1.3 });
  const legend = [
    ['gold', 'GOLD TRADE', 'SURGE + FUEL'],
    ['lift', 'UPDRAFT', 'FREE CLIMB'],
    ['head', 'HEADWIND', 'DRAG + BURN'],
  ];
  legend.forEach(([kind, name, sub], i) => {
    const ly = y + 54 + i * 34;
    ctx.save();
    ctx.strokeStyle = LANE_CSS[kind];
    ctx.lineWidth = 3;
    ctx.setLineDash(kind === 'head' ? [4, 3] : []);
    ctx.beginPath();
    ctx.moveTo(lx, ly - 4);
    ctx.lineTo(lx + 18, ly - 4);
    ctx.stroke();
    ctx.restore();
    drawText(ctx, name, lx + 24, ly, 10.5, '#fff7e3', { weight: 900, spacing: 0.4 });
    drawText(ctx, sub, lx + 24, ly + 12, 8.5, '#a9e3ee', { weight: 800, spacing: 0.3 });
  });

  if (run && run.target && run.target.pos) {
    const d = Math.round(state.pos.distanceTo(run.target.pos));
    drawText(ctx, 'TARGET', lx, y + 168, 9.5, '#9fd3dc', { weight: 900, spacing: 1.2 });
    drawText(ctx, `${d} m`, lx, y + 186, 17, '#ffd257', { font: DISPLAY, weight: 900 });
  } else if (run) {
    drawText(ctx, run.id === 'landing' && state.grounded ? 'BRAKE TO STOP' : 'EN ROUTE', lx, y + 178, 12, '#ffd257', { weight: 900, spacing: 0.6 });
  }
}
