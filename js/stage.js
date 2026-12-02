export const WIDTH = 960;
export const HEIGHT = 540;
export const GROUND_Y = 452;

function bamboo(ctx, x, top, scale, color) {
  ctx.save();
  ctx.translate(x, 0);
  ctx.scale(scale, scale);
  ctx.fillStyle = color;
  ctx.fillRect(-6, top, 12, GROUND_Y - top + 8);
  ctx.fillStyle = "rgba(255,255,255,0.08)";
  ctx.fillRect(-2, top, 3, GROUND_Y - top);
  for (let y = top + 28; y < GROUND_Y - 10; y += 46) {
    ctx.fillStyle = color;
    ctx.fillRect(-8, y, 16, 5);
  }
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(16, top + 36, 22, 7, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(-18, top + 78, 20, 6, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function lantern(ctx, x, y, time) {
  const sway = Math.sin(time * 1.4 + x) * 5;
  ctx.strokeStyle = "#2a2118";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, 0);
  ctx.lineTo(x + sway, y);
  ctx.stroke();
  ctx.fillStyle = "#e25a45";
  ctx.beginPath();
  ctx.ellipse(x + sway, y + 16, 11, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffd89a";
  ctx.beginPath();
  ctx.ellipse(x + sway, y + 16, 5, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255, 196, 110, 0.28)";
  ctx.beginPath();
  ctx.ellipse(x + sway, y + 36, 26, 10, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function drawStage(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  sky.addColorStop(0, "#10182e");
  sky.addColorStop(0.55, "#1b3a5c");
  sky.addColorStop(1, "#24484a");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.fillStyle = "#f6e7c2";
  ctx.beginPath();
  ctx.arc(900, 236, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(196, 176, 130, 0.45)";
  ctx.beginPath();
  ctx.arc(892, 230, 6, 0, Math.PI * 2);
  ctx.arc(910, 242, 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#fffaf0";
  for (let i = 0; i < 28; i += 1) {
    const x = (i * 137) % WIDTH;
    const y = (i * 61) % 210;
    ctx.globalAlpha = 0.35 + (i % 4) * 0.15;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;

  for (let i = 0; i < 12; i += 1) {
    const x = 40 + i * 78;
    bamboo(ctx, x, 150 + (i % 4) * 18, 0.55, "#0d2c2a");
  }
  bamboo(ctx, 36, 70, 1, "#143f38");
  bamboo(ctx, 108, 110, 0.82, "#184a42");
  bamboo(ctx, 850, 60, 1.05, "#143f38");
  bamboo(ctx, 920, 120, 0.78, "#184a42");

  lantern(ctx, 220, 112, time);
  lantern(ctx, 740, 112, time);

  ctx.fillStyle = "#6b412c";
  ctx.fillRect(0, GROUND_Y, WIDTH, HEIGHT - GROUND_Y);
  ctx.fillStyle = "#e7d5a4";
  ctx.fillRect(70, GROUND_Y - 4, WIDTH - 140, 5);

  for (let x = 0; x < WIDTH; x += 64) {
    ctx.fillStyle = x % 128 === 0 ? "#7c4d34" : "#8d5a3e";
    ctx.fillRect(x, GROUND_Y + 8, 64, HEIGHT - GROUND_Y);
    ctx.strokeStyle = "#4a2c1c";
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, GROUND_Y + 8, 63, HEIGHT - GROUND_Y);
  }
}
