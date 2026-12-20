// Top-left mission card: mission name, big countdown, live score, progress markers and objective line.
import { drawGlassPanel, drawText, drawPill, DISPLAY } from './hud-canvas.js';
import { formatTime } from '../core/math-helpers.js';

function drawDots(ctx, run, state, x, y, time) {
  const obj = run.objective || {};
  const total = obj.total || 1;
  const done = run.phase === 'won' ? total : obj.progress || 0;
  // Run objects without the field (older callers) keep the legacy always-running timer look.
  const timerRunning = run.timerRunning ?? true;
  if (run.id === 'landing') {
    // two wide step pills: TAKEOFF / LAND (the clock arms at liftoff)
    const steps = ['TAKEOFF', 'LAND'];
    const activeFlags = [!timerRunning, timerRunning && !state.grounded];
    const completeFlags = [timerRunning, timerRunning && !!state.grounded];
    steps.forEach((label, i) => {
      const sx = x + 22 + i * 164;
      const active = activeFlags[i];
      const complete = completeFlags[i];
      const fill = complete ? 'rgba(103, 231, 166, 0.32)' : active ? 'rgba(255, 210, 87, 0.28)' : 'rgba(8, 40, 52, 0.5)';
      const border = complete ? '#67e7a6' : active ? '#ffd257' : 'rgba(196, 240, 250, 0.32)';
      drawPill(ctx, sx, y - 15, 154, 24, fill, border, { radius: 12, lineWidth: 1.8 });
      drawText(ctx, label, sx + 77, y + 2, 12, complete ? '#b9ffd8' : active ? '#ffe59b' : '#bfe4ec', { align: 'center', weight: 900, spacing: 1.4 });
    });
    return;
  }
  const totalW = 326;
  const gap = totalW / total;
  for (let i = 0; i < total; i += 1) {
    const cx = x + gap * i + gap / 2;
    const isDone = i < done;
    const isNext = i === done && run.phase === 'flying';
    if (run.id === 'courier') {
      const s = 15;
      const pulse = isNext ? 1 + 0.1 * Math.sin(time * 5) : 1;
      ctx.save();
      ctx.translate(cx, y);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = isDone ? '#67e7a6' : isNext ? '#ffd257' : 'rgba(9, 44, 58, 0.7)';
      ctx.fillRect(-s / 2, -s / 2, s, s);
      ctx.lineWidth = 2;
      ctx.strokeStyle = isDone ? '#d6ffe6' : isNext ? '#fff3c4' : 'rgba(196, 238, 246, 0.55)';
      ctx.strokeRect(-s / 2, -s / 2, s, s);
      if (isDone) {
        ctx.strokeStyle = '#0a3f4f';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(-4, 0);
        ctx.lineTo(-1, 3.5);
        ctx.lineTo(4.5, -3.5);
        ctx.stroke();
      }
      ctx.restore();
    } else {
      ctx.save();
      const r = isNext ? 7.5 + 1.2 * Math.sin(time * 5) : 6;
      ctx.beginPath();
      ctx.arc(cx, y, r, 0, Math.PI * 2);
      ctx.fillStyle = isDone ? '#67e7a6' : isNext ? '#ffd257' : 'rgba(9, 46, 60, 0.72)';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = isDone ? '#d6ffe6' : isNext ? '#fff3c4' : 'rgba(196, 238, 246, 0.55)';
      ctx.stroke();
      ctx.restore();
    }
  }
}

export function drawMissionCard(ctx, state, run, time) {
  if (!run) return;
  const x = 24;
  const y = 18;
  const w = 362;
  const h = 148;
  drawGlassPanel(ctx, x, y, w, h);
  const def = run.def;
  drawText(ctx, `MISSION ${def.num} · ${def.title.toUpperCase()}`, x + 22, y + 28, 13, '#ffd257', { weight: 900, spacing: 1.4 });

  const timerRunning = run.timerRunning ?? true;
  const remaining = Math.max(0, (run.timeLimit ?? 0) - (run.elapsed ?? 0));
  const low = timerRunning && remaining <= 20 && run.phase === 'flying';
  const blink = low ? 0.72 + 0.28 * Math.abs(Math.sin(time * 5.5)) : 1;
  drawText(ctx, !timerRunning ? 'CLOCK ARMED' : low ? 'TIME LEFT — HURRY' : 'TIME LEFT', x + 22, y + 50, 11, low ? '#ffb09f' : '#9fd3dc', { weight: 800, spacing: 1.2 });
  ctx.save();
  ctx.globalAlpha = blink;
  drawText(ctx, formatTime(remaining), x + 22, y + 94, 46, low ? '#ff8a76' : '#fff7e3', { font: DISPLAY, weight: 900 });
  ctx.restore();

  const score = run.phase === 'won' || run.phase === 'lost' ? run.score : (run.liveScore || 0);
  drawText(ctx, 'SCORE', x + w - 22, y + 50, 11, '#9fd3dc', { weight: 800, spacing: 1.2, align: 'right' });
  drawText(ctx, run.phase === 'lost' ? '—' : Math.round(score).toLocaleString('en-US'), x + w - 22, y + 88, 31, '#ffd257', { font: DISPLAY, weight: 900, align: 'right' });

  drawDots(ctx, run, state, x + 24, y + 112, time);

  const obj = run.objective || {};
  const label = run.id === 'courier'
    ? `${obj.label ?? ''} · ${obj.progress ?? 0}/${obj.total ?? 1} · ${obj.sub ?? ''}`
    : run.id === 'rings'
      ? `${obj.label ?? ''} · ${obj.progress ?? 0}/${obj.total ?? 1} CLEARED`
      : `${obj.label ?? ''} · ${obj.sub ?? ''}`;
  // Parked objective copy ("RUNWAY 18 · TAKEOFF · RELEASE PARK (B) · ROTATE AT 45", 404 px at 12.5)
  // is longer than the 318 px line; shrink the font instead of condensing glyphs via fillText maxWidth.
  drawText(ctx, label, x + 22, y + 141, timerRunning ? 12.5 : 9.6, '#a9e8f2', {
    weight: 800, spacing: timerRunning ? 0.5 : 0.35, maxWidth: w - 44,
  });
}
