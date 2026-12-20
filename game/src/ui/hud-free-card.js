// Top-left Free Flight card: preset, landmark/token counts, nearest POI, run stats and score.
// Mirrors the mission card slot (362x148 at 24,18) so the wind card and instruments stay clear.
import { drawGlassPanel, drawText, drawPill, drawBar, DISPLAY, FONT } from './hud-canvas.js';

function num(value, fallback = 0) {
  return Number.isFinite(value) ? value : fallback;
}

function countTrue(arr) {
  if (!Array.isArray(arr)) return 0;
  let n = 0;
  for (const v of arr) if (v) n += 1;
  return n;
}

export function drawFreeCard(ctx, state, run, time) {
  if (!ctx || !run) return;
  const t = Number.isFinite(time) ? time : 0;
  const log = run.freeLog || {};
  const totalPois = Array.isArray(run.pois) && run.pois.length ? run.pois.length : 10;
  const totalTokens = Array.isArray(run.tokenSpecs) && run.tokenSpecs.length ? run.tokenSpecs.length : 12;
  const discoveredRaw = Number.isFinite(log.discoveries) ? log.discoveries : countTrue(run.discovered);
  const discovered = Math.max(0, Math.min(totalPois, discoveredRaw));
  const tokens = Math.max(0, Number.isFinite(log.tokens) ? log.tokens : countTrue(run.tokensCollected));
  const ended = !!(run.phase && run.phase !== 'flying');
  const score = ended
    ? num(run.score, num(run.liveScore, num(log.score, 0)))
    : num(run.liveScore, num(run.score, num(log.score, 0)));
  const distance = num(log.distance, 0);
  const topSpeed = num(log.topSpeed, state && Number.isFinite(state.topSpeed) ? state.topSpeed : 0);
  const landings = num(log.landings, 0);
  const lanes = num(log.lanes, 0);
  const laneTotal = Number.isFinite(run.laneTotal) ? run.laneTotal : 9;
  const preset = String(run.presetLabel || 'DAY').toUpperCase();

  const x = 24;
  const y = 18;
  const w = 362;
  const h = 148;

  // subtle highlight while a message or event banner is live
  const bannerOn = !!(run.banner && t < run.bannerUntil);
  const messageOn = !!(run.message && t < run.messageUntil);
  const active = bannerOn || messageOn;
  const pulse = active ? 0.55 + 0.35 * Math.sin(t * 6) : 0;

  drawGlassPanel(ctx, x, y, w, h, {
    accent: '#5af0dc',
    border: active ? `rgba(150, 252, 240, ${(0.36 + 0.36 * pulse).toFixed(3)})` : 'rgba(196, 240, 250, 0.34)',
  });

  // header row: FREE FLIGHT · OPEN SKIES + preset pill
  drawText(ctx, 'FREE FLIGHT', x + 22, y + 29, 13, '#5af0dc', { weight: 900, spacing: 1.4 });
  ctx.save();
  ctx.font = `900 13px ${FONT}`;
  if ('letterSpacing' in ctx) ctx.letterSpacing = '1.4px';
  const headerW = ctx.measureText('FREE FLIGHT').width;
  ctx.restore();
  drawText(ctx, '· OPEN SKIES', x + 22 + headerW + 8, y + 29, 10, '#9fd3dc', { weight: 800, spacing: 1.0 });

  const pillW = Math.max(58, 26 + preset.length * 8);
  const pillX = x + w - 22 - pillW;
  drawPill(ctx, pillX, y + 11, pillW, 22, 'rgba(90, 240, 220, 0.14)', 'rgba(90, 240, 220, 0.7)', { radius: 11, lineWidth: 1.5 });
  drawText(ctx, preset, pillX + pillW / 2, y + 26.5, 10.5, '#c9fbf4', { weight: 900, spacing: 1.1, align: 'center', maxWidth: pillW - 10 });

  // big counts + score
  // counts use the same words as the minimap (LANDMARKS) and the title board ("10 landmarks").
  drawText(ctx, 'LANDMARKS', x + 22, y + 51, 10.5, '#9fd3dc', { weight: 900, spacing: 1.2 });
  drawText(ctx, `${discovered}/${totalPois}`, x + 22, y + 85, 27, '#5af0dc', { font: DISPLAY, weight: 900 });
  drawText(ctx, 'TOKENS', x + 138, y + 51, 10.5, '#9fd3dc', { weight: 900, spacing: 1.2 });
  drawText(ctx, `${tokens}/${totalTokens}`, x + 138, y + 85, 27, '#ffd257', { font: DISPLAY, weight: 900 });
  drawText(ctx, 'SCORE', x + w - 22, y + 51, 10.5, '#9fd3dc', { weight: 900, spacing: 1.2, align: 'right' });
  drawText(ctx, `${Math.round(score).toLocaleString('en-US')} PTS`, x + w - 22, y + 84, 19, '#ffd257', { font: DISPLAY, weight: 900, align: 'right', maxWidth: 116 });

  // divider
  ctx.save();
  ctx.strokeStyle = 'rgba(196, 240, 250, 0.16)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + 22, y + 94.5);
  ctx.lineTo(x + w - 22, y + 94.5);
  ctx.stroke();
  ctx.restore();

  // nearest landmark line (while parked, show the runway / end-flight prompt instead)
  const parked = !!(state && (state.status === 'parked' || state.status === 'stopped'));
  const allFound = discovered >= totalPois;
  let nearestLine = 'ALL LANDMARKS FOUND';
  let nearestColor = '#5af0dc';
  if (parked) {
    // Both prompts measure <= 318 px (card line width) at 12 px weight 800 spacing 0.5.
    nearestLine = landings > 0
      ? 'PARKED · ENTER ENDS FLIGHT · X TAKES OFF'
      : 'RUNWAY 18 · RELEASE PARK (B) · ROTATE AT 45';
    nearestColor = '#ffd257';
  } else if (!allFound) {
    const nearest = run.nearest;
    if (nearest && nearest.name) {
      const dist = Number.isFinite(nearest.dist) ? ` · ${Math.round(nearest.dist)} m` : '';
      nearestLine = `NEAREST · ${String(nearest.name).toUpperCase()}${dist}`;
    } else if (run.target && run.target.label) {
      nearestLine = `NEAREST · ${String(run.target.label).toUpperCase()}`;
    } else {
      nearestLine = 'EXPLORE THE ISLES';
    }
    nearestColor = '#e8fbf8';
  }
  drawText(ctx, nearestLine, x + 22, y + 111, 12, nearestColor, { weight: 800, spacing: 0.5, maxWidth: w - 44 });

  // compact stats row
  const statsLine = `DIST ${(distance / 1000).toFixed(1)} km · TOP ${Math.round(topSpeed)} kts · LDG ${landings} · LANES ${lanes}/${laneTotal}`;
  drawText(ctx, statsLine, x + 22, y + 129, 10.5, '#9fd3dc', { weight: 800, spacing: 0.4, maxWidth: w - 44 });

  // discovery progress bar
  drawBar(ctx, x + 22, y + 135, w - 44, 5, discovered / Math.max(1, totalPois), '#5af0dc', { border: 'rgba(190, 236, 246, 0.26)' });
}
