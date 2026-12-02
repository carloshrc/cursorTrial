import {
  attackBox,
  createFighter,
  faceEachOther,
  hurtBox,
  receiveHit,
  updateFighter,
} from "./fighter.js";
import { GROUND_Y, WIDTH } from "./stage.js";

const PAD = 48;
const ROUND_WINS = 2;

export function createMatch(defA, defB, cpu) {
  const a = createFighter(defA, 250, 1, 1);
  const b = createFighter(defB, 710, -1, 2);
  b.cpu = cpu;
  return {
    a,
    b,
    cpu,
    projectiles: [],
    impacts: [],
    time: 60,
    scores: [0, 0],
    phase: "intro",
    phaseTime: 0,
    message: "LUTAR!",
    roundWinner: null,
    winner: null,
  };
}

function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function clampFighter(fighter) {
  if (fighter.x < PAD) fighter.x = PAD;
  if (fighter.x > WIDTH - PAD) fighter.x = WIDTH - PAD;
}

function separate(a, b) {
  const minDist = 62 * ((a.def.scale + b.def.scale) / 2);
  for (let pass = 0; pass < 2; pass += 1) {
    let delta = b.x - a.x;
    if (Math.abs(delta) < minDist) {
      if (delta === 0) delta = 1;
      const push = (minDist - Math.abs(delta)) / 2;
      const sign = Math.sign(delta);
      a.x -= sign * push;
      b.x += sign * push;
    }
    clampFighter(a);
    clampFighter(b);
  }
}

function restore(fighter, x, facing) {
  fighter.x = x;
  fighter.y = GROUND_Y;
  fighter.vx = 0;
  fighter.vy = 0;
  fighter.facing = facing;
  fighter.onGround = true;
  fighter.state = "idle";
  fighter.stateTime = 0;
  fighter.hp = fighter.maxHp;
  fighter.specialCd = 0;
  fighter.hitLanded = false;
  fighter.flash = 0;
  fighter.invuln = 0;
  fighter.specialPhase = "";
  fighter.spawnProjectile = false;
}

function resetRound(match) {
  restore(match.a, 250, 1);
  restore(match.b, 710, -1);
  match.projectiles = [];
  match.impacts = [];
  match.time = 60;
  match.phase = "intro";
  match.phaseTime = 0;
  match.message = "LUTAR!";
  match.roundWinner = null;
}

function endRound(match, winner, message) {
  if (match.phase !== "fight") return;
  match.phase = "ko";
  match.phaseTime = 0;
  match.message = message;
  match.roundWinner = winner;
  match.projectiles = [];
  if (winner === "a") match.scores[0] += 1;
  if (winner === "b") match.scores[1] += 1;
}

function spawnFrom(fighter, list) {
  if (!fighter.spawnProjectile) return;
  fighter.spawnProjectile = false;
  const special = fighter.def.special;
  list.push({
    x: fighter.x + fighter.facing * 48,
    y: fighter.y - 46 * (fighter.def.scale || 1),
    vx: fighter.facing * special.speed,
    w: special.width,
    h: special.height,
    damage: special.damage,
    knockback: special.knockback,
    fromX: fighter.x,
    owner: fighter,
    kind: special.type,
    life: 1.8,
  });
}

function noteImpact(match, box) {
  match.impacts.push({
    x: box.x + box.w / 2,
    y: box.y + box.h / 2,
    life: 0.16,
  });
}

function resolveStrike(match, box, target) {
  if (!box || box.owner === target || !overlaps(box, hurtBox(target))) return;
  const connected = receiveHit(target, box);
  box.owner.hitLanded = true;
  if (connected) noteImpact(match, box);
}

function updateProjectiles(match, dt) {
  const next = [];
  for (const shot of match.projectiles) {
    shot.life -= dt;
    shot.x += shot.vx * dt;
    shot.fromX = shot.x;
    const box = {
      x: shot.x - shot.w / 2,
      y: shot.y - shot.h / 2,
      w: shot.w,
      h: shot.h,
      damage: shot.damage,
      knockback: shot.knockback,
      fromX: shot.x - Math.sign(shot.vx) * 20,
      owner: shot.owner,
    };
    const target = shot.owner === match.a ? match.b : match.a;
    const hit = overlaps(box, hurtBox(target));
    if (hit) {
      if (receiveHit(target, box)) noteImpact(match, box);
      continue;
    }
    if (shot.life > 0 && shot.x > -40 && shot.x < WIDTH + 40) next.push(shot);
  }
  match.projectiles = next;
}

export function updateMatch(match, inputA, inputB, dt) {
  match.phaseTime += dt;
  for (const impact of match.impacts) impact.life -= dt;
  match.impacts = match.impacts.filter((impact) => impact.life > 0);
  const mirror = match.a.def.id === match.b.def.id;
  match.a.mirror = mirror;
  match.b.mirror = mirror;

  if (match.phase === "intro") {
    match.a.stateTime += dt;
    match.b.stateTime += dt;
    if (match.phaseTime >= 0.85) {
      match.phase = "fight";
      match.message = "";
    }
    return;
  }

  if (match.phase === "ko") {
    updateFighter(match.a, inputA, dt, true);
    updateFighter(match.b, inputB, dt, true);
    if (match.phaseTime >= 1.65) {
      if (match.scores[0] >= ROUND_WINS || match.scores[1] >= ROUND_WINS) {
        match.phase = "matchend";
        match.winner = match.scores[0] >= ROUND_WINS ? "a" : "b";
        match.message = "";
      } else {
        resetRound(match);
      }
    }
    return;
  }

  if (match.phase !== "fight") return;

  updateFighter(match.a, inputA, dt, false);
  updateFighter(match.b, inputB, dt, false);
  faceEachOther(match.a, match.b);
  separate(match.a, match.b);
  spawnFrom(match.a, match.projectiles);
  spawnFrom(match.b, match.projectiles);
  updateProjectiles(match, dt);
  resolveStrike(match, attackBox(match.a), match.b);
  resolveStrike(match, attackBox(match.b), match.a);

  match.time -= dt;
  if (match.a.hp <= 0 && match.b.hp <= 0) endRound(match, "draw", "DUPLO K.O.");
  else if (match.a.hp <= 0) endRound(match, "b", "K.O.");
  else if (match.b.hp <= 0) endRound(match, "a", "K.O.");
  else if (match.time <= 0) {
    match.time = 0;
    if (match.a.hp > match.b.hp) endRound(match, "a", "TEMPO");
    else if (match.b.hp > match.a.hp) endRound(match, "b", "TEMPO");
    else endRound(match, "draw", "EMPATE");
  }
}

export function winnerOf(match) {
  if (match.winner === "a") return match.a;
  if (match.winner === "b") return match.b;
  return null;
}
