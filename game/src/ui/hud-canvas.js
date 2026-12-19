// Shared 2D canvas toolkit for the HUD: crisp fonts, rounded glass panels and text helpers.
export const HUD_W = 1280;
export const HUD_H = 720;
export const FONT = '"Avenir Next", "Helvetica Neue", "Segoe UI", Arial, sans-serif';
export const DISPLAY = '"Arial Black", "Avenir Next", "Helvetica Neue", Impact, sans-serif';

export function createHudCanvas(canvas) {
  canvas.width = HUD_W;
  canvas.height = HUD_H;
  const ctx = canvas.getContext('2d');
  return { canvas, ctx, W: HUD_W, H: HUD_H };
}

export function roundRectPath(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

export function drawGlassPanel(ctx, x, y, w, h, opts = {}) {
  const radius = opts.radius ?? 18;
  const accent = opts.accent || null;
  ctx.save();
  ctx.shadowColor = 'rgba(2, 22, 32, 0.35)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  roundRectPath(ctx, x, y, w, h, radius);
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, opts.top || 'rgba(16, 74, 92, 0.74)');
  grad.addColorStop(1, opts.bottom || 'rgba(8, 46, 62, 0.72)');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.lineWidth = 2;
  ctx.strokeStyle = opts.border || 'rgba(196, 240, 250, 0.34)';
  ctx.stroke();
  if (accent) {
    ctx.save();
    roundRectPath(ctx, x, y, w, h, radius);
    ctx.clip();
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.95;
    ctx.fillRect(x, y, 7, h);
    ctx.restore();
  }
  ctx.restore();
}

export function drawPill(ctx, x, y, w, h, fill, stroke, opts = {}) {
  ctx.save();
  roundRectPath(ctx, x, y, w, h, opts.radius ?? h / 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.lineWidth = opts.lineWidth ?? 2;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
  ctx.restore();
}

export function drawText(ctx, str, x, y, size, color, opts = {}) {
  ctx.save();
  ctx.font = `${opts.weight ?? 800} ${size}px ${opts.font ?? FONT}`;
  ctx.textAlign = opts.align ?? 'left';
  ctx.textBaseline = opts.baseline ?? 'alphabetic';
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${opts.spacing ?? 0}px`;
  if (opts.shadow !== false) {
    ctx.shadowColor = opts.shadowColor || 'rgba(2, 20, 30, 0.82)';
    ctx.shadowBlur = opts.shadowBlur ?? 5;
    ctx.shadowOffsetY = opts.shadowY ?? 2;
  }
  ctx.fillStyle = color;
  if (opts.maxWidth) ctx.fillText(str, x, y, opts.maxWidth);
  else ctx.fillText(str, x, y);
  ctx.restore();
}

export function drawBar(ctx, x, y, w, h, frac, color, opts = {}) {
  const f = Math.max(0, Math.min(1, frac));
  ctx.save();
  roundRectPath(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = opts.bg || 'rgba(5, 28, 38, 0.62)';
  ctx.fill();
  if (f > 0.001) {
    roundRectPath(ctx, x, y, Math.max(h * 0.75, w * f), h, h / 2);
    ctx.fillStyle = color;
    ctx.fill();
    const sheen = ctx.createLinearGradient(0, y, 0, y + h);
    sheen.addColorStop(0, 'rgba(255,255,255,0.42)');
    sheen.addColorStop(0.5, 'rgba(255,255,255,0.05)');
    sheen.addColorStop(1, 'rgba(0,0,0,0.16)');
    ctx.fillStyle = sheen;
    ctx.fill();
  }
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = opts.border || 'rgba(190, 236, 246, 0.34)';
  roundRectPath(ctx, x, y, w, h, h / 2);
  ctx.stroke();
  ctx.restore();
}

export function laneColor(kind) {
  if (kind === 'gold') return '#ffd257';
  if (kind === 'lift') return '#aef4ff';
  if (kind === 'head') return '#c2d2e8';
  return '#9fd3dc';
}
