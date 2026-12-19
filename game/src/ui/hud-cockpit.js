// Cockpit overlay drawn behind the HUD when the player switches to the nose view: cowl, bow frame and prop blur.
export function drawCockpitFrame(ctx, state, time) {
  const w = 1280;
  const h = 720;
  ctx.save();
  // canopy bow frames
  ctx.strokeStyle = 'rgba(11, 56, 72, 0.88)';
  ctx.lineWidth = 26;
  ctx.beginPath();
  ctx.moveTo(180, 0);
  ctx.quadraticCurveTo(250, 220, 150, 520);
  ctx.moveTo(1100, 0);
  ctx.quadraticCurveTo(1030, 220, 1130, 520);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 247, 227, 0.35)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(194, 0);
  ctx.quadraticCurveTo(264, 220, 164, 520);
  ctx.moveTo(1086, 0);
  ctx.quadraticCurveTo(1016, 220, 1116, 520);
  ctx.stroke();

  // dashboard cowl
  const grad = ctx.createLinearGradient(0, 470, 0, 720);
  grad.addColorStop(0, 'rgba(10, 52, 66, 0.94)');
  grad.addColorStop(0.4, 'rgba(8, 42, 56, 0.97)');
  grad.addColorStop(1, 'rgba(6, 32, 44, 0.98)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, 560);
  ctx.quadraticCurveTo(200, 470, 420, 492);
  ctx.quadraticCurveTo(640, 520, 860, 492);
  ctx.quadraticCurveTo(1080, 470, 1280, 560);
  ctx.lineTo(1280, 720);
  ctx.lineTo(0, 720);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 210, 87, 0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 560);
  ctx.quadraticCurveTo(200, 470, 420, 492);
  ctx.quadraticCurveTo(640, 520, 860, 492);
  ctx.quadraticCurveTo(1080, 470, 1280, 560);
  ctx.stroke();

  // nose cowl bump + spinning propeller blur ahead
  ctx.fillStyle = 'rgba(255, 247, 227, 0.92)';
  ctx.beginPath();
  ctx.ellipse(640, 552, 150, 46, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 95, 77, 0.9)';
  ctx.beginPath();
  ctx.ellipse(640, 552, 74, 22, 0, Math.PI, 0);
  ctx.fill();
  const spin = 0.35 + state.throttle * 0.55;
  ctx.translate(640, 496);
  ctx.rotate(time * (8 + spin * 20));
  for (let i = 0; i < 2; i += 1) {
    ctx.rotate(Math.PI / 2);
    const blade = ctx.createLinearGradient(0, 0, 280, 0);
    blade.addColorStop(0, 'rgba(18, 34, 42, 0.08)');
    blade.addColorStop(0.55, 'rgba(18, 34, 42, 0.42)');
    blade.addColorStop(1, 'rgba(18, 34, 42, 0.06)');
    ctx.fillStyle = blade;
    ctx.beginPath();
    ctx.ellipse(150, 0, 150, 15, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
