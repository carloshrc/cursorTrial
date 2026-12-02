import { controlCPU } from "./ai.js";
import { createMatch, updateMatch, winnerOf } from "./combat.js";
import { drawFighter, drawStarProjectile } from "./fighter.js";
import {
  altAction,
  backPressed,
  endFrame,
  menuConfirm,
  menuDown,
  menuUp,
  p1Confirm,
  p1Left,
  p1Right,
  p2Confirm,
  p2Left,
  p2Right,
  playerOne,
  playerTwo,
} from "./input.js";
import { ROSTER } from "./roster.js";
import { drawStage, HEIGHT, WIDTH } from "./stage.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
ctx.imageSmoothingEnabled = false;

if (!CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function roundRect(x, y, w, h, radius) {
    const r = Math.min(radius, w / 2, h / 2);
    this.moveTo(x + r, y);
    this.arcTo(x + w, y, x + w, y + h, r);
    this.arcTo(x + w, y + h, x, y + h, r);
    this.arcTo(x, y + h, x, y, r);
    this.arcTo(x, y, x + w, y, r);
    this.closePath();
  };
}

let scene = "title";
let modeIndex = 0;
let mode = "cpu";
let i1 = 0;
let i2 = 1;
let ok1 = false;
let ok2 = false;
let selectStep = "player";
let match = null;
let time = 0;

const previews = ROSTER.map((def, index) => {
  const fighter = {
    def,
    player: index + 1,
    x: 0,
    y: 0,
    facing: 1,
    state: "idle",
    stateTime: 0,
    flash: 0,
    mirror: false,
    specialPhase: "",
    onGround: true,
  };
  return fighter;
});

function label(text, x, y, size, color, align = "center") {
  ctx.font = `700 ${size}px Trebuchet MS, Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.lineWidth = Math.max(3, size / 7);
  ctx.strokeStyle = "#1a120c";
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function panel(x, y, w, h) {
  ctx.fillStyle = "#121722";
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = "#e7d5a4";
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
}

function startMatch() {
  match = createMatch(ROSTER[i1], ROSTER[i2], mode === "cpu");
  scene = "fight";
}

function updateTitle() {
  if (menuConfirm() || p1Confirm() || p2Confirm()) scene = "mode";
}

function updateMode() {
  if (menuUp() || menuDown()) modeIndex = modeIndex === 0 ? 1 : 0;
  if (backPressed()) scene = "title";
  if (menuConfirm()) {
    mode = modeIndex === 0 ? "cpu" : "p2";
    ok1 = false;
    ok2 = false;
    selectStep = "player";
    scene = "select";
  }
}

function cycle(index, dir) {
  return (index + dir + ROSTER.length) % ROSTER.length;
}

function updateSelect() {
  if (backPressed()) {
    if (mode === "cpu" && selectStep === "rival") {
      selectStep = "player";
      return;
    }
    scene = "mode";
    return;
  }

  if (mode === "cpu") {
    if (selectStep === "player") {
      if (p1Left()) i1 = cycle(i1, -1);
      if (p1Right()) i1 = cycle(i1, 1);
      if (p1Confirm()) selectStep = "rival";
    } else {
      if (p1Left()) i2 = cycle(i2, -1);
      if (p1Right()) i2 = cycle(i2, 1);
      if (p1Confirm()) startMatch();
    }
    return;
  }

  if (!ok1) {
    if (p1Left()) i1 = cycle(i1, -1);
    if (p1Right()) i1 = cycle(i1, 1);
    if (p1Confirm()) ok1 = true;
  }
  if (!ok2) {
    if (p2Left()) i2 = cycle(i2, -1);
    if (p2Right()) i2 = cycle(i2, 1);
    if (p2Confirm()) ok2 = true;
  }
  if (ok1 && ok2) startMatch();
}

function updateFight(dt) {
  const inputA = playerOne();
  const inputB = match.b.cpu ? controlCPU(match.b, match.a, match.projectiles, dt) : playerTwo();
  updateMatch(match, inputA, inputB, dt);
  if (match.phase === "matchend") scene = "victory";
  if (backPressed()) scene = "mode";
}

function updateVictory() {
  if (menuConfirm() || p1Confirm()) {
    match = createMatch(match.a.def, match.b.def, match.b.cpu);
    scene = "fight";
    return;
  }
  if (altAction()) {
    ok1 = false;
    ok2 = false;
    selectStep = "player";
    scene = "select";
    return;
  }
  if (backPressed()) scene = "mode";
}

function update(dt) {
  time += dt;
  if (scene === "title") updateTitle();
  else if (scene === "mode") updateMode();
  else if (scene === "select") updateSelect();
  else if (scene === "fight") updateFight(dt);
  else if (scene === "victory") updateVictory();
}

function drawSplash(shot) {
  ctx.save();
  ctx.translate(shot.x, shot.y);
  ctx.fillStyle = "#8fdfff";
  ctx.beginPath();
  ctx.ellipse(0, 0, shot.w / 2, shot.h / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.beginPath();
  ctx.ellipse(-8, -3, 10, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawImpacts() {
  ctx.strokeStyle = "#fff4d2";
  ctx.lineWidth = 3;
  for (const impact of match.impacts) {
    ctx.globalAlpha = Math.max(0, impact.life / 0.16);
    ctx.beginPath();
    ctx.moveTo(impact.x - 8, impact.y - 8);
    ctx.lineTo(impact.x + 8, impact.y + 8);
    ctx.moveTo(impact.x + 8, impact.y - 8);
    ctx.lineTo(impact.x - 8, impact.y + 8);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function healthBar(x, y, w, h, ratio, flip) {
  ctx.fillStyle = "#1a120c";
  ctx.fillRect(x - 4, y - 4, w + 8, h + 8);
  ctx.fillStyle = "#3a241c";
  ctx.fillRect(x, y, w, h);
  const filled = Math.max(0, w * ratio);
  ctx.fillStyle = ratio > 0.5 ? "#6fce5d" : ratio > 0.25 ? "#e2b143" : "#d64545";
  if (flip) ctx.fillRect(x + w - filled, y, filled, h);
  else ctx.fillRect(x, y, filled, h);
  ctx.fillStyle = "rgba(255,255,255,0.25)";
  ctx.fillRect(x, y, w, 4);
}

function pips(x, y, count, alignRight) {
  for (let i = 0; i < 2; i += 1) {
    const px = alignRight ? x - i * 18 : x + i * 18;
    ctx.beginPath();
    ctx.arc(px, y, 6, 0, Math.PI * 2);
    ctx.fillStyle = i < count ? "#f0d48a" : "#3a241c";
    ctx.fill();
    ctx.strokeStyle = "#e7d5a4";
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function drawHud() {
  healthBar(36, 28, 340, 18, match.a.hp / match.a.maxHp, false);
  healthBar(584, 28, 340, 18, match.b.hp / match.b.maxHp, true);
  label(match.a.def.name, 40, 62, 18, "#f6e7c2", "left");
  label(match.b.cpu ? `${match.b.def.name}  CPU` : match.b.def.name, 920, 62, 18, "#f6e7c2", "right");
  pips(40, 84, match.scores[0], false);
  pips(920, 84, match.scores[1], true);
  const seconds = Math.max(0, Math.ceil(match.time));
  label(String(seconds), WIDTH / 2, 40, 32, "#fff8ea");
  if (match.message) label(match.message, WIDTH / 2, 210, 54, "#ffe08a");
}

function drawArena() {
  drawStage(ctx, time);
  const bodies = [match.a, match.b].sort((a, b) => Number(a.state === "ko") - Number(b.state === "ko"));
  for (const fighter of bodies) drawFighter(ctx, fighter, time);
  for (const shot of match.projectiles) {
    if (shot.kind === "splash") drawSplash(shot);
    else drawStarProjectile(ctx, shot, time);
  }
  drawImpacts();
  drawHud();
}

function drawTitle() {
  drawStage(ctx, time);
  const left = previews[0];
  const right = previews[1];
  left.x = 180;
  left.y = 400;
  left.facing = 1;
  left.state = "idle";
  right.x = 780;
  right.y = 400;
  right.facing = -1;
  right.player = 2;
  drawFighter(ctx, left, time);
  drawFighter(ctx, right, time);
  label("CAPYNINJA", WIDTH / 2, 150, 72, "#f6e7c2");
  label("luta de capivaras", WIDTH / 2, 204, 22, "#9ad7ef");
  label("Enter para começar", WIDTH / 2, 470, 22, "#ffe08a");
  label("P1  A D  W  S  J K L     P2  setas  ↓  1 2 3", WIDTH / 2, 508, 16, "#f6e7c2");
}

function drawMode() {
  drawStage(ctx, time);
  panel(280, 120, 400, 280);
  label("Modo", WIDTH / 2, 160, 36, "#f6e7c2");
  const options = ["Vs CPU", "2 jogadores"];
  options.forEach((option, index) => {
    const active = index === modeIndex;
    label(option, WIDTH / 2, 230 + index * 58, 28, active ? "#ffe08a" : "#cbbfa6");
  });
  label("W/S escolhe  ·  Enter confirma", WIDTH / 2, 360, 16, "#f6e7c2");
}

function cardRect(index) {
  const w = 168;
  const gap = 18;
  const total = ROSTER.length * w + (ROSTER.length - 1) * gap;
  const x = (WIDTH - total) / 2 + index * (w + gap);
  return { x, y: 146, w, h: 286 };
}

function drawSelect() {
  drawStage(ctx, time);
  const cpuRival = mode === "cpu" && selectStep === "rival";
  const title = mode === "cpu"
    ? (cpuRival ? "Escolha o rival" : "Escolha seu lutador")
    : "Escolham os lutadores";
  label(title, WIDTH / 2, 58, 32, "#f6e7c2");
  if (mode === "p2") label("P1 confirma com J  ·  P2 confirma com 1", WIDTH / 2, 96, 16, "#9ad7ef");
  else label("A/D escolhe  ·  J confirma", WIDTH / 2, 96, 16, "#9ad7ef");

  ROSTER.forEach((def, index) => {
    const card = cardRect(index);
    const p1on = index === i1 && !cpuRival;
    const p2on = index === i2 && (mode === "p2" || cpuRival);
    ctx.fillStyle = "#121722";
    ctx.fillRect(card.x, card.y, card.w, card.h);
    ctx.lineWidth = 4;
    ctx.strokeStyle = p1on ? "#f0d48a" : "rgba(231, 213, 164, 0.35)";
    ctx.strokeRect(card.x, card.y, card.w, card.h);
    if (p2on) {
      ctx.strokeStyle = "#7ec8e3";
      ctx.strokeRect(card.x + 6, card.y + 6, card.w - 12, card.h - 12);
    }
    const preview = previews[index];
    preview.x = card.x + card.w / 2;
    preview.y = card.y + 188;
    preview.facing = 1;
    preview.state = "idle";
    preview.player = index + 1;
    drawFighter(ctx, preview, time);
    label(def.name, card.x + card.w / 2, card.y + 28, 22, "#f6e7c2");
    const words = def.blurb.split(". ");
    words.forEach((word, line) => {
      label(word.replace(/\.$/, ""), card.x + card.w / 2, card.y + 248 + line * 18, 13, "#d9d0c0");
    });
    if (mode === "p2" && ok1 && index === i1) label("P1", card.x + 28, card.y + 58, 14, "#f0d48a");
    if (mode === "p2" && ok2 && index === i2) label("P2", card.x + card.w - 28, card.y + 58, 14, "#7ec8e3");
  });
}

function drawVictory() {
  drawArena();
  ctx.fillStyle = "rgba(6, 8, 14, 0.62)";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  const winner = winnerOf(match);
  panel(230, 140, 500, 250);
  label(`${winner.def.name} vence!`, WIDTH / 2, 200, 40, "#ffe08a");
  label(`${match.scores[0]}  ×  ${match.scores[1]}`, WIDTH / 2, 250, 24, "#f6e7c2");
  label("Enter — revanche", WIDTH / 2, 310, 20, "#f6e7c2");
  label("K — trocar lutadores", WIDTH / 2, 344, 20, "#f6e7c2");
}

function draw() {
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  if (scene === "title") drawTitle();
  else if (scene === "mode") drawMode();
  else if (scene === "select") drawSelect();
  else if (scene === "fight" || scene === "victory") {
    if (scene === "fight") drawArena();
    else drawVictory();
  }
}

let last = 0;
function frame(now) {
  const dt = Math.min(0.033, last ? (now - last) / 1000 : 0.016);
  last = now;
  update(dt);
  draw();
  endFrame();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
