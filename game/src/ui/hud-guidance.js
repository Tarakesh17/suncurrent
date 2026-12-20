// Centre-screen guidance: reticle, on-screen target brackets, off-screen arrow, message pill, lane tint and hints.
import { drawText, drawPill, laneColor, FONT } from './hud-canvas.js';
import { formatTime } from '../core/math-helpers.js';

const TONE = {
  info: '#9fe8f2',
  gold: '#ffd257',
  lift: '#aef4ff',
  head: '#c8d6ea',
  good: '#6fe7a6',
  warn: '#ffb84d',
  bad: '#ff6f5b',
};

function projectTarget(state, run, camera) {
  if (!run || !run.target || !run.target.pos) return null;
  const tp = run.target.pos;
  const v = tp.clone().project(camera);
  const sx = 640 + v.x * 640;
  const sy = 360 - v.y * 360;
  const dist = state.pos.distanceTo(tp);
  const altDelta = Math.round(tp.y - state.pos.y);
  let onScreen = v.z > -1 && v.z < 1 && v.x > -0.86 && v.x < 0.86 && v.y > -0.82 && v.y < 0.84;
  if (onScreen) {
    const blocked = (sy < 172 && (sx < 402 || sx > 884)) || (sy > 470 && (sx < 396 || sx > 884)) || (sy < 128 && Math.abs(sx - 640) < 250);
    if (blocked) onScreen = false;
  }
  let dx = 0;
  let dy = 0;
  if (!onScreen) {
    const local = tp.clone().applyMatrix4(camera.matrixWorldInverse);
    if (local.z > 0) { dx = -local.x; dy = -local.y; }
    else { dx = local.x; dy = local.y; }
    if (Math.hypot(dx, dy) < 1e-4) { dx = 0; dy = 1; }
  }
  return { onScreen, sx, sy, dx, dy, dist, altDelta };
}

export function drawGuidanceBack(ctx, state, run, camera, time) {
  // subtle lane tint at top/bottom when riding a current
  if (state.lane && state.lane.inside) {
    const c = laneColor(state.lane.kind);
    const strength = 0.14 + 0.08 * state.lane.influence;
    ctx.save();
    const top = ctx.createLinearGradient(0, 0, 0, 46);
    top.addColorStop(0, c);
    top.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = strength;
    ctx.fillStyle = top;
    ctx.fillRect(0, 0, 1280, 46);
    const bot = ctx.createLinearGradient(0, 674, 0, 720);
    bot.addColorStop(0, 'rgba(0,0,0,0)');
    bot.addColorStop(1, c);
    ctx.fillStyle = bot;
    ctx.fillRect(0, 674, 1280, 46);
    ctx.restore();
  }

  // reticle
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(640 - 12, 360); ctx.lineTo(640 - 4, 360);
  ctx.moveTo(640 + 4, 360); ctx.lineTo(640 + 12, 360);
  ctx.moveTo(640, 360 - 12); ctx.lineTo(640, 360 - 4);
  ctx.moveTo(640, 360 + 4); ctx.lineTo(640, 360 + 12);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(640, 360, 2.2, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.fill();
  ctx.restore();

  const t = projectTarget(state, run, camera);
  if (!t) return;
  const label = `${run.target.label} · ${Math.round(t.dist)} m${Math.abs(t.altDelta) > 8 ? ` · ${t.altDelta > 0 ? '▲' : '▼'} ${Math.abs(t.altDelta)} m` : ''}`;
  if (t.onScreen) {
    const { sx, sy } = t;
    const pulse = 1 + 0.06 * Math.sin(time * 5);
    ctx.save();
    ctx.translate(sx, sy);
    ctx.strokeStyle = '#ffd257';
    ctx.lineWidth = 3;
    ctx.shadowColor = 'rgba(4, 30, 40, 0.8)';
    ctx.shadowBlur = 6;
    const s = 22 * pulse;
    const c = 9;
    ctx.beginPath();
    for (const [sxSign, sySign] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      ctx.moveTo(sxSign * s, sySign * (s - c));
      ctx.lineTo(sxSign * s, sySign * s);
      ctx.lineTo(sxSign * (s - c), sySign * s);
    }
    ctx.stroke();
    ctx.shadowColor = 'transparent';
    ctx.rotate(Math.PI / 4 + Math.sin(time * 2.4) * 0.12);
    ctx.strokeStyle = 'rgba(255, 210, 87, 0.9)';
    ctx.lineWidth = 2;
    ctx.strokeRect(-8, -8, 16, 16);
    ctx.restore();
    drawPill(ctx, 640 - 132, 118, 264, 28, 'rgba(7, 42, 56, 0.7)', 'rgba(255, 210, 87, 0.42)', { radius: 14, lineWidth: 1.4 });
    drawText(ctx, label, 640, 137, 13.5, '#fff3c4', { weight: 800, align: 'center', spacing: 0.4 });
    return;
  }
  // off-screen arrow on an ellipse around the reticle
  const ang = Math.atan2(t.dy, t.dx);
  const ax = 640 + Math.cos(ang) * 250;
  const ay = 356 + Math.sin(ang) * 142;
  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(ang);
  ctx.shadowColor = 'rgba(4, 26, 36, 0.85)';
  ctx.shadowBlur = 10;
  ctx.fillStyle = '#ffd257';
  ctx.beginPath();
  ctx.moveTo(24, 0);
  ctx.lineTo(-8, -17);
  ctx.lineTo(-1, 0);
  ctx.lineTo(-8, 17);
  ctx.closePath();
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = 'rgba(6, 38, 50, 0.9)';
  ctx.stroke();
  ctx.restore();
  // label near arrow, nudged toward centre
  const lx = Math.max(438, Math.min(842, ax - Math.cos(ang) * 72));
  const ly = Math.max(134, Math.min(690, ay - Math.sin(ang) * 34));
  const tw = Math.max(168, label.length * 8.6 + 30);
  drawPill(ctx, lx - tw / 2, ly - 14, tw, 28, 'rgba(7, 42, 56, 0.76)', 'rgba(255, 210, 87, 0.48)', { radius: 14, lineWidth: 1.5 });
  drawText(ctx, label, lx, ly + 5, 13.5, '#fff3c4', { weight: 800, align: 'center', spacing: 0.3 });
}

export function drawGuidanceFront(ctx, state, run, time, showHint) {
  if (!run) return;
  // top-centre message pill
  if (run.message && time < run.messageUntil) {
    const tone = TONE[run.messageTone] || TONE.info;
    const fade = Math.min(1, (run.messageUntil - time) / 0.4);
    ctx.save();
    ctx.globalAlpha = fade;
    // Measure at the normal 17 px weight 800 / 0.3 tracking so a long message (Free Flight parked
    // line, 543 px) shrinks its font instead of being condensed by drawText's maxWidth.
    const baseSize = 17;
    let size = baseSize;
    ctx.font = `800 ${size}px ${FONT}`;
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0.3px';
    let natural = ctx.measureText(run.message).width;
    for (let pass = 0; pass < 2 && natural > 416 && size > 12; pass += 1) {
      size = Math.max(12, size * 416 / natural);
      ctx.font = `800 ${size}px ${FONT}`;
      natural = ctx.measureText(run.message).width;
    }
    const tw = Math.min(480, Math.max(300, natural + 64));
    drawPill(ctx, 640 - tw / 2, 76, tw, 40, 'rgba(7, 42, 56, 0.78)', tone, { radius: 20, lineWidth: 2 });
    ctx.fillStyle = tone;
    ctx.beginPath();
    ctx.arc(640 - tw / 2 + 20, 96, 5, 0, Math.PI * 2);
    ctx.fill();
    drawText(ctx, run.message, 640 + 8, 101, size, '#fff9ea', { weight: 800, align: 'center', spacing: 0.3, maxWidth: tw - 64 });
    ctx.restore();
  }

  // short-lived big event banner (ring pass / lane surge)
  if (run.banner && time < run.bannerUntil) {
    const b = run.banner;
    const t = (run.bannerUntil - time) / (run.bannerUntil - run.bannerAt);
    const alpha = Math.min(1, Math.max(0, t * 2.4));
    const rise = (1 - Math.min(1, t)) * 14;
    ctx.save();
    ctx.globalAlpha = alpha;
    drawText(ctx, b.text, 640, 186 - rise, 30, b.color || '#ffd257', { weight: 900, align: 'center', spacing: 2.4, shadowBlur: 12 });
    if (b.sub) drawText(ctx, b.sub, 640, 212 - rise, 14, '#fff7e3', { weight: 800, align: 'center', spacing: 1.4 });
    ctx.restore();
  }

  if (showHint) {
    // Keep this pill inside the gap between the instruments (x<=386) and minimap (x>=894) panels.
    // Two lines at 10 px 800 + 0.1 tracking: axes line ~393 px, mode keys ~280 px (~348 free), inside the 466 px inner width.
    const keys = run && run.id === 'free'
      ? 'B BRAKE · F FLAPS · V AIRBRK · C CAM · R RESTART · T SKY'
      : 'B BRAKE · F FLAPS · V AIRBRK · C CAM · R RESTART';
    ctx.save();
    ctx.globalAlpha = 0.86;
    drawPill(ctx, 390, 666, 500, 40, 'rgba(7, 42, 56, 0.6)', 'rgba(190, 236, 246, 0.26)', { radius: 13, lineWidth: 1.2 });
    drawText(ctx, 'W/S PITCH · A/D ←/→ BANK · Q/E RUDDER · X/Z THROTTLE · SHIFT BOOST', 640, 682, 10, '#d7f2f7', { weight: 800, align: 'center', spacing: 0.1 });
    drawText(ctx, keys, 640, 698, 10, '#d7f2f7', { weight: 800, align: 'center', spacing: 0.1 });
    ctx.restore();
  }
}

export function banner(run, text, sub, color, time, dur = 1.6) {
  run.banner = { text, sub, color };
  run.bannerAt = time;
  run.bannerUntil = time + dur;
}

export { formatTime };
