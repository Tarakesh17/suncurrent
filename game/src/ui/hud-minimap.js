// Bottom-right isles plot: stylised chart of the eight islands, wind lanes, runway, targets and aircraft.
import { drawGlassPanel, drawText, DISPLAY } from './hud-canvas.js';
import { ISLANDS, RUNWAY } from '../data/islands.js';
import { RING_COURSE } from '../data/ring-course.js';
import { COURIER_PADS } from '../data/courier-pads.js';
import { POIS } from '../data/pois.js';
import { FREE_TOKENS } from '../data/wind-tokens.js';

const LANE_CSS = { gold: '#ffd257', lift: '#aef4ff', head: '#8fa6c6' };

function poiFound(run, poi, fallbackIndex) {
  const d = run.discovered;
  if (Array.isArray(d)) {
    let idx = fallbackIndex;
    if (poi && poi.id) {
      const k = POIS.findIndex((q) => q.id === poi.id);
      if (k >= 0) idx = k;
    }
    return !!d[idx];
  }
  if (d && typeof d.has === 'function') return !!(poi && poi.id && d.has(poi.id));
  return false;
}

function countPoisFound(run) {
  if (Array.isArray(run.discovered)) {
    let n = 0;
    for (let i = 0; i < POIS.length; i += 1) if (run.discovered[i]) n += 1;
    return n;
  }
  const pois = Array.isArray(run.pois) && run.pois.length ? run.pois : POIS;
  let n = 0;
  pois.forEach((p, i) => { if (poiFound(run, p, i)) n += 1; });
  return n;
}

function tokenCollected(run, tk, i) {
  const c = run.tokensCollected;
  if (Array.isArray(c)) return c[i] === true;
  if (c && typeof c.has === 'function') return !!(c.has(i) || (tk && tk.id && c.has(tk.id)));
  return false;
}

function countTokensCollected(run, total) {
  let n = 0;
  for (let i = 0; i < total; i += 1) {
    if (tokenCollected(run, null, i)) n += 1;
  }
  return n;
}

export function drawMinimap(ctx, state, run, world, time) {
  const t = Number.isFinite(time) ? time : 0;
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
    const hasMarkers = Array.isArray(run.mapMarkers) && run.mapMarkers.length > 0;
    if (hasMarkers) {
      // generic markers supplied by the mission runner: { x, z, kind, done, next }
      for (const m of run.mapMarkers) {
        if (!m || !Number.isFinite(m.x) || !Number.isFinite(m.z)) continue;
        const done = !!m.done;
        const next = !!m.next && !done;
        const px = toX(m.x);
        const py = toY(m.z);
        const fill = done ? '#67e7a6' : next ? '#ffd257' : '#fff3c4';
        if (m.kind === 'pad') {
          const s = next ? 7.6 + Math.sin(t * 5) * 0.9 : 7;
          ctx.fillStyle = fill;
          ctx.fillRect(px - s / 2, py - s / 2, s, s);
          ctx.strokeStyle = 'rgba(6, 38, 50, 0.85)';
          ctx.lineWidth = 1.2;
          ctx.strokeRect(px - s / 2, py - s / 2, s, s);
        } else if (m.kind === 'runway') {
          // short thick strip along the runway heading (optionally explicit endpoints)
          const half = Number.isFinite(m.halfLength) ? m.halfLength : 140;
          const ax = Number.isFinite(m.x1) ? toX(m.x1) : px;
          const az = Number.isFinite(m.z1) ? toY(m.z1) : py - half * scale;
          const bx = Number.isFinite(m.x2) ? toX(m.x2) : px;
          const bz = Number.isFinite(m.z2) ? toY(m.z2) : py + half * scale;
          ctx.save();
          ctx.lineCap = 'round';
          ctx.strokeStyle = 'rgba(6, 38, 50, 0.9)';
          ctx.lineWidth = 8;
          ctx.beginPath();
          ctx.moveTo(ax, az);
          ctx.lineTo(bx, bz);
          ctx.stroke();
          if (next) {
            ctx.shadowColor = 'rgba(255, 210, 87, 0.9)';
            ctx.shadowBlur = 7 + Math.sin(t * 5) * 3;
          }
          ctx.strokeStyle = fill;
          ctx.lineWidth = next ? 5.2 + Math.sin(t * 5) * 0.5 : 4.6;
          ctx.beginPath();
          ctx.moveTo(ax, az);
          ctx.lineTo(bx, bz);
          ctx.stroke();
          ctx.restore();
        } else {
          // ring (default)
          ctx.beginPath();
          ctx.arc(px, py, next ? 4 + Math.sin(t * 5) * 0.8 : done ? 2.6 : 2.4, 0, Math.PI * 2);
          ctx.fillStyle = fill;
          ctx.fill();
          ctx.lineWidth = 1.1;
          ctx.strokeStyle = 'rgba(6, 38, 50, 0.8)';
          ctx.stroke();
        }
      }
    } else if (run.id === 'rings') {
      RING_COURSE.forEach((r, i) => {
        const done = i < (run.rings ? run.rings.passed : 0);
        const next = run.rings && i === run.rings.next && run.phase === 'flying';
        ctx.beginPath();
        ctx.arc(toX(r.x), toY(r.z), next ? 4 + Math.sin(t * 5) * 0.8 : 2.4, 0, Math.PI * 2);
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

    // free flight: POI diamonds + uncollected wind-token dots
    if (run.id === 'free') {
      const pois = Array.isArray(run.pois) && run.pois.length ? run.pois : POIS;
      const targetPos = run.target && run.target.pos ? run.target.pos : null;
      pois.forEach((p, i) => {
        if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.z)) return;
        const found = poiFound(run, p, i);
        const px = toX(p.x);
        const py = toY(p.z);
        const isTarget = !!targetPos && Math.abs(targetPos.x - p.x) < 1 && Math.abs(targetPos.z - p.z) < 1;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(Math.PI / 4);
        if (found) {
          ctx.fillStyle = '#67e7a6';
          ctx.fillRect(-2.9, -2.9, 5.8, 5.8);
          ctx.strokeStyle = 'rgba(6, 38, 50, 0.85)';
          ctx.lineWidth = 1.1;
          ctx.strokeRect(-2.9, -2.9, 5.8, 5.8);
        } else {
          ctx.fillStyle = 'rgba(8, 46, 62, 0.6)';
          ctx.fillRect(-3.2, -3.2, 6.4, 6.4);
          ctx.strokeStyle = isTarget ? '#ffd257' : '#c4ecf2';
          ctx.lineWidth = 1.7;
          ctx.strokeRect(-3.2, -3.2, 6.4, 6.4);
        }
        ctx.restore();
        if (isTarget) {
          ctx.beginPath();
          ctx.arc(px, py, 8 + Math.sin(t * 4.2) * 2.2, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(255, 210, 87, 0.92)';
          ctx.lineWidth = 1.8;
          ctx.stroke();
        }
      });
      const tokens = Array.isArray(run.tokenSpecs) && run.tokenSpecs.length ? run.tokenSpecs : FREE_TOKENS;
      tokens.forEach((tk, i) => {
        if (!tk || !Number.isFinite(tk.x) || !Number.isFinite(tk.z)) return;
        if (tokenCollected(run, tk, i)) return;
        const px = toX(tk.x);
        const py = toY(tk.z);
        ctx.beginPath();
        ctx.arc(px, py, 2.0, 0, Math.PI * 2);
        ctx.fillStyle = '#ffd257';
        ctx.fill();
        ctx.lineWidth = 1;
        ctx.strokeStyle = 'rgba(84, 52, 6, 0.9)';
        ctx.stroke();
      });
    }

    if (run.target && run.target.pos) {
      const px = toX(run.target.pos.x);
      const py = toY(run.target.pos.z);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(Math.PI / 4 + Math.sin(t * 3) * 0.15);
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

  // right column: legend + target (or free-flight counters)
  const lx = x + 262;
  const rx = lx + 90;
  const isFree = !!(run && run.id === 'free');
  drawText(ctx, 'ISLES PLOT', lx, y + 30, 12, '#ffd257', { weight: 900, spacing: 1.3 });
  const legend = [
    ['gold', 'GOLD TRADE', 'SURGE + FUEL'],
    ['lift', 'UPDRAFT', 'FREE CLIMB'],
    ['head', 'HEADWIND', 'DRAG + BURN'],
  ];
  legend.forEach(([kind, name, sub], i) => {
    const ly = y + (isFree ? 49 : 54) + i * (isFree ? 27 : 34);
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
    drawText(ctx, sub, lx + 24, ly + (isFree ? 10 : 12), isFree ? 8.2 : 8.5, '#a9e3ee', { weight: 800, spacing: 0.3 });
  });

  if (isFree) {
    const totalPois = POIS.length;
    const found = countPoisFound(run);
    const totalTokens = Array.isArray(run.tokenSpecs) && run.tokenSpecs.length ? run.tokenSpecs.length : FREE_TOKENS.length;
    const got = countTokensCollected(run, totalTokens);
    // hairline divider above the counters
    ctx.save();
    ctx.strokeStyle = 'rgba(196, 240, 250, 0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(lx, y + 121);
    ctx.lineTo(rx, y + 121);
    ctx.stroke();
    ctx.restore();
    const drawCount = (label, value, yy, color) => {
      drawText(ctx, label, lx, yy, 9, '#a9e3ee', { weight: 900, spacing: 0.2 });
      drawText(ctx, value, rx, yy, 11, color, { font: DISPLAY, weight: 900, align: 'right' });
    };
    drawCount('LANDMARKS', `${found}/${totalPois}`, y + 138, found >= totalPois ? '#67e7a6' : '#fff7e3');
    drawCount('TOKENS', `${got}/${totalTokens}`, y + 155, got >= totalTokens ? '#67e7a6' : '#ffd257');
    if (run.target && run.target.pos && state && state.pos) {
      const d = Math.round(state.pos.distanceTo(run.target.pos));
      drawText(ctx, 'NEAREST', lx, y + 178, 9, '#9fd3dc', { weight: 900, spacing: 1.1 });
      drawText(ctx, `${d} m`, rx, y + 178, 13, '#ffd257', { font: DISPLAY, weight: 900, align: 'right' });
    } else if (found >= totalPois) {
      // Only claim all landmarks are found when the count agrees; all labels fit the 90 px column.
      drawText(ctx, 'ALL FOUND', lx, y + 178, 8.5, '#67e7a6', { weight: 900, spacing: 0.3 });
    } else if (state && (state.status === 'parked' || state.status === 'stopped')) {
      drawText(ctx, 'TAKE OFF · EXPLORE', lx, y + 178, 8, '#ffd257', { weight: 900, spacing: 0.2 });
    } else {
      drawText(ctx, 'EXPLORE THE ISLES', lx, y + 178, 8, '#e8fbf8', { weight: 900, spacing: 0.2 });
    }
  } else if (run && run.target && run.target.pos) {
    const d = Math.round(state.pos.distanceTo(run.target.pos));
    drawText(ctx, 'TARGET', lx, y + 168, 9.5, '#9fd3dc', { weight: 900, spacing: 1.2 });
    drawText(ctx, `${d} m`, lx, y + 186, 17, '#ffd257', { font: DISPLAY, weight: 900 });
  } else if (run) {
    drawText(ctx, run.id === 'landing' && state.grounded ? 'BRAKE TO STOP' : 'EN ROUTE', lx, y + 178, 12, '#ffd257', { weight: 900, spacing: 0.6 });
  }
}
