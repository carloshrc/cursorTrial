import { GROUND_Y, WIDTH } from "./stage.js";

const GRAVITY = 2300;
const PAD = 48;

export function createFighter(def, x, facing, player) {
  return {
    def,
    player,
    x,
    y: GROUND_Y,
    vx: 0,
    vy: 0,
    facing,
    onGround: true,
    state: "idle",
    stateTime: 0,
    hp: def.hp,
    maxHp: def.hp,
    specialCd: 0,
    hitLanded: false,
    flash: 0,
    invuln: 0,
    cpu: false,
    aiTimer: 0,
    plan: null,
    specialPhase: "",
    spawnProjectile: false,
  };
}

function setState(fighter, state) {
  if (fighter.state === state) return;
  fighter.state = state;
  fighter.stateTime = 0;
  fighter.hitLanded = false;
  if (state !== "special") fighter.specialPhase = "";
}

function finishAction(fighter) {
  if (fighter.onGround) fighter.vx = 0;
  fighter.specialPhase = "";
  setState(fighter, fighter.onGround ? "idle" : "jump");
}

function startAttack(fighter, kind) {
  if (fighter.onGround) fighter.vx = 0;
  fighter.hitLanded = false;
  setState(fighter, kind);
}

function startSpecial(fighter) {
  const special = fighter.def.special;
  fighter.specialCd = special.cooldown;
  fighter.hitLanded = false;
  fighter.spawnProjectile = special.type === "shuriken" || special.type === "splash";
  setState(fighter, "special");
  if (special.type === "charge") {
    fighter.specialPhase = "dash";
    fighter.vx = fighter.facing * special.speed;
    if (fighter.onGround) fighter.vy = 0;
  } else if (special.type === "dive") {
    fighter.vx = fighter.facing * special.diveVx * (fighter.onGround ? 0.35 : 1);
    if (fighter.onGround) {
      fighter.specialPhase = "hop";
      fighter.vy = -special.hop;
      fighter.onGround = false;
    } else {
      fighter.specialPhase = "dive";
      fighter.vy = special.diveVy * 0.25;
    }
  } else {
    fighter.specialPhase = "cast";
    if (fighter.onGround) fighter.vx = 0;
  }
}

function updateSpecial(fighter) {
  const special = fighter.def.special;
  if (special.type === "charge") {
    fighter.vx = fighter.facing * special.speed;
    fighter.vy = Math.min(fighter.vy, 0);
    if (fighter.stateTime >= special.duration) finishAction(fighter);
    return;
  }
  if (special.type === "dive") {
    if (fighter.specialPhase === "hop" && (fighter.stateTime >= 0.14 || fighter.vy > 0)) {
      fighter.specialPhase = "dive";
      fighter.hitLanded = false;
      fighter.vx = fighter.facing * special.diveVx;
      fighter.vy = special.diveVy;
    }
    if (fighter.specialPhase === "dive") {
      fighter.vx = fighter.facing * special.diveVx;
      fighter.vy = special.diveVy;
    }
    if (fighter.specialPhase === "land" && fighter.stateTime >= 0.2) finishAction(fighter);
    return;
  }
  if (fighter.stateTime >= 0.28) finishAction(fighter);
}

export function updateFighter(fighter, input, dt, locked) {
  const control = locked ? {
    left: false, right: false, up: false, down: false, punch: false, kick: false, special: false,
  } : input;

  fighter.stateTime += dt;
  fighter.specialCd = Math.max(0, fighter.specialCd - dt);
  fighter.flash = Math.max(0, fighter.flash - dt);
  fighter.invuln = Math.max(0, fighter.invuln - dt);

  if (fighter.state === "ko") {
    fighter.vx *= 0.92;
  } else {
    const busy = fighter.state === "punch" || fighter.state === "kick" || fighter.state === "special" || fighter.state === "hit";
    if (!busy) {
      let move = 0;
      if (control.left) move -= 1;
      if (control.right) move += 1;
      const blocking = control.down && fighter.onGround && move === 0;

      if (blocking) {
        fighter.vx = 0;
        setState(fighter, "block");
      } else if (fighter.onGround) {
        fighter.vx = move * fighter.def.speed;
        if (fighter.state === "block" || fighter.state === "idle" || fighter.state === "walk") {
          setState(fighter, move === 0 ? "idle" : "walk");
        }
      } else {
        fighter.vx = move * fighter.def.speed * 0.9;
      }

      if (control.up && fighter.onGround && !blocking) {
        fighter.vy = -fighter.def.jump;
        fighter.onGround = false;
        setState(fighter, "jump");
      } else if (fighter.state !== "block") {
        if (control.punch) startAttack(fighter, "punch");
        else if (control.kick) startAttack(fighter, "kick");
        else if (control.special && fighter.specialCd <= 0) startSpecial(fighter);
      }
    }

    if (fighter.state === "punch" || fighter.state === "kick") {
      const spec = fighter.def[fighter.state];
      if (fighter.stateTime >= spec.duration) finishAction(fighter);
    } else if (fighter.state === "hit" && fighter.stateTime >= 0.3) {
      finishAction(fighter);
    } else if (fighter.state === "special") {
      updateSpecial(fighter);
    }
  }

  if (fighter.state !== "special" || fighter.def.special.type !== "dive" || fighter.specialPhase === "land") {
    fighter.vy += GRAVITY * dt;
  } else if (fighter.specialPhase === "hop") {
    fighter.vy += GRAVITY * dt;
  }

  fighter.x += fighter.vx * dt;
  fighter.y += fighter.vy * dt;

  if (fighter.y >= GROUND_Y) {
    const landed = !fighter.onGround;
    fighter.y = GROUND_Y;
    fighter.vy = 0;
    fighter.onGround = true;
    if (landed && fighter.state === "jump") setState(fighter, "idle");
    if (landed && fighter.state === "special" && fighter.def.special.type === "dive" && fighter.specialPhase === "dive") {
      fighter.specialPhase = "land";
      fighter.stateTime = 0;
      fighter.vx = 0;
    }
  } else {
    fighter.onGround = false;
  }

  if (fighter.x < PAD) fighter.x = PAD;
  if (fighter.x > WIDTH - PAD) fighter.x = WIDTH - PAD;
}

export function hurtBox(fighter) {
  const scale = fighter.def.scale || 1;
  const crouched = fighter.state === "block";
  const w = 50 * scale;
  const h = (crouched ? 56 : 76) * scale;
  return { x: fighter.x - w / 2, y: fighter.y - h, w, h };
}

export function attackBox(fighter) {
  if (fighter.hitLanded || fighter.state === "ko") return null;
  const scale = fighter.def.scale || 1;
  if (fighter.state === "punch" || fighter.state === "kick") {
    const spec = fighter.def[fighter.state];
    if (fighter.stateTime < spec.activeStart || fighter.stateTime > spec.activeEnd) return null;
    const w = spec.reach * scale;
    const h = fighter.state === "kick" ? 22 : 24;
    const y = fighter.y - (fighter.state === "kick" ? 30 : 48) * scale;
    const x = fighter.facing === 1 ? fighter.x + 16 * scale : fighter.x - 16 * scale - w;
    return { x, y, w, h, damage: spec.damage, knockback: spec.knockback, fromX: fighter.x, owner: fighter };
  }
  if (fighter.state === "special" && fighter.def.special.type === "charge" && fighter.specialPhase === "dash") {
    const w = 78 * scale;
    const h = 64 * scale;
    const y = fighter.y - 70 * scale;
    const x = fighter.facing === 1 ? fighter.x - 10 : fighter.x - w + 10;
    return {
      x, y, w, h,
      damage: fighter.def.special.damage,
      knockback: fighter.def.special.knockback,
      fromX: fighter.x,
      owner: fighter,
    };
  }
  if (fighter.state === "special" && fighter.def.special.type === "dive" && fighter.specialPhase === "dive") {
    const w = 52 * scale;
    const h = 36 * scale;
    const x = fighter.facing === 1 ? fighter.x - 8 : fighter.x - w + 8;
    const y = fighter.y - 28 * scale;
    return {
      x, y, w, h,
      damage: fighter.def.special.damage,
      knockback: fighter.def.special.knockback,
      fromX: fighter.x,
      owner: fighter,
    };
  }
  return null;
}

export function receiveHit(fighter, attack) {
  if (fighter.invuln > 0 || fighter.state === "ko") return false;
  const blocking = fighter.state === "block" && fighter.onGround;
  const damage = blocking ? Math.max(1, Math.round(attack.damage * 0.2)) : attack.damage;
  fighter.hp = Math.max(0, fighter.hp - damage);
  fighter.flash = 0.1;
  const dir = Math.sign(fighter.x - attack.fromX) || -attack.owner.facing || 1;
  fighter.invuln = 0.14;
  if (fighter.hp <= 0) {
    fighter.vx = dir * attack.knockback;
    fighter.vy = -360;
    fighter.onGround = false;
    setState(fighter, "ko");
  } else if (blocking) {
    fighter.x += dir * 16;
    if (fighter.x < 48) fighter.x = 48;
    if (fighter.x > 912) fighter.x = 912;
  } else {
    fighter.vx = dir * attack.knockback;
    fighter.vy = Math.min(fighter.vy, -170);
    fighter.onGround = false;
    setState(fighter, "hit");
  }
  return true;
}

export function faceEachOther(a, b) {
  for (const fighter of [a, b]) {
    if (["punch", "kick", "special", "hit", "ko"].includes(fighter.state)) continue;
    const other = fighter === a ? b : a;
    const dir = Math.sign(other.x - fighter.x);
    if (dir) fighter.facing = dir;
  }
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function limb(ctx, x, y, length, angle, width, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(0, -width / 2, length, width, width / 2);
  ctx.fill();
  ctx.restore();
}

export function drawFighter(ctx, fighter, time) {
  const scale = fighter.def.scale || 1;
  const colors = fighter.def.colors;
  const bob = fighter.state === "idle" ? Math.sin(time * 4 + fighter.player) * 1.5 : 0;
  const walk = fighter.state === "walk" ? Math.sin(fighter.stateTime * 14) : 0;
  const lift = GROUND_Y - fighter.y;
  const portrait = lift > 220;
  const shadowY = portrait ? fighter.y + 6 : GROUND_Y + 4;
  const shadowW = portrait ? 26 * scale : Math.max(12, 30 * scale - Math.max(0, lift) * 0.05);

  ctx.save();
  ctx.fillStyle = "rgba(0, 0, 0, 0.32)";
  ctx.beginPath();
  ctx.ellipse(fighter.x, shadowY, shadowW, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(fighter.x, fighter.y + bob);
  ctx.scale(fighter.facing * scale, scale);
  if (fighter.state === "ko") {
    const fallsInward = (fighter.x < WIDTH / 2) === (fighter.facing === 1);
    ctx.rotate(fallsInward ? 1.05 : -1.05);
  }
  else if (fighter.state === "hit") ctx.rotate(-0.35);
  else if (fighter.state === "special" && fighter.def.special.type === "charge") ctx.rotate(0.28);
  else if (fighter.state === "special" && fighter.specialPhase === "dive") ctx.rotate(0.9);
  if (fighter.state === "block") ctx.scale(1.04, 0.78);

  const guard = fighter.state === "block";
  const punching = fighter.state === "punch" || fighter.specialPhase === "cast";
  const kicking = fighter.state === "kick";
  const backLeg = Math.PI / 2 + 0.42 + walk * 0.55;
  const frontLeg = kicking ? -0.12 : Math.PI / 2 - 0.22 - walk * 0.55;
  const backArm = guard ? -1.15 : Math.PI / 2 + 0.35;
  const frontArm = guard ? -0.7 : punching ? -0.08 : Math.PI / 2 - 0.05;

  limb(ctx, -10, -16, 16, backLeg, 8, colors.dark);
  limb(ctx, 8, -16, kicking ? 28 : 16, frontLeg, 8, colors.body);

  ctx.fillStyle = colors.scarf;
  ctx.beginPath();
  ctx.moveTo(-4, -40);
  ctx.quadraticCurveTo(-34 - Math.sin(time * 8) * 3, -36, -26, -18 + Math.sin(time * 6) * 2);
  ctx.quadraticCurveTo(-16, -30, 0, -34);
  ctx.fill();

  ctx.fillStyle = colors.body;
  ellipse(ctx, -2, -30, 32, 18);
  ctx.fillStyle = colors.belly;
  ellipse(ctx, 6, -26, 16, 11);

  if (fighter.def.accessory === "band") {
    ctx.fillStyle = colors.accent;
    ctx.fillRect(-16, -32, 32, 5);
    ctx.fillRect(-14, -24, 28, 4);
  }

  limb(ctx, -4, -36, 16, backArm, 7, colors.dark);
  limb(ctx, 8, -36, punching ? 30 : 16, frontArm, 7, colors.body);

  if (fighter.mirror && fighter.player === 2) {
    ctx.fillStyle = "#d7ecff";
    ellipse(ctx, 22, -48, 23, 18);
  }
  ctx.fillStyle = colors.body;
  ellipse(ctx, 22, -48, 20, 15);
  ctx.fillStyle = colors.dark;
  ellipse(ctx, 12, -62, 5, 7);
  ellipse(ctx, 24, -64, 5, 7);
  ctx.fillStyle = colors.body;
  ellipse(ctx, 38, -44, 12, 8);
  ctx.fillStyle = colors.dark;
  ellipse(ctx, 46, -46, 1.5, 1.5);
  ellipse(ctx, 46, -41, 1.5, 1.5);

  ctx.fillStyle = colors.band;
  ctx.fillRect(14, -58, 26, 5);
  ctx.fillStyle = colors.scarf;
  ctx.fillRect(24, -58, 8, 5);

  ctx.fillStyle = "#22180f";
  ellipse(ctx, 30, -50, 3, 3.2);
  ctx.fillStyle = "#fff";
  ellipse(ctx, 31, -51, 1.1, 1.1);

  if (fighter.def.accessory === "star") {
    drawStar(ctx, -18, -24, 6, colors.accent);
  } else if (fighter.def.accessory === "drop") {
    ctx.fillStyle = colors.accent;
    ctx.beginPath();
    ctx.moveTo(20, -74);
    ctx.quadraticCurveTo(28, -64, 20, -60);
    ctx.quadraticCurveTo(12, -64, 20, -74);
    ctx.fill();
  } else if (fighter.def.accessory === "leaf") {
    ctx.fillStyle = colors.accent;
    ctx.beginPath();
    ctx.ellipse(14, -70, 8, 4, -0.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = colors.band;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(10, -68);
    ctx.lineTo(18, -73);
    ctx.stroke();
  }

  if (fighter.flash > 0) {
    ctx.globalCompositeOperation = "source-atop";
    ctx.fillStyle = "rgba(255,255,255,0.7)";
    ctx.fillRect(-80, -120, 160, 140);
  }

  ctx.restore();
}

function drawStar(ctx, x, y, r, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const radius = i % 2 === 0 ? r : r * 0.4;
    const angle = -Math.PI / 2 + (i * Math.PI) / 4;
    const px = Math.cos(angle) * radius;
    const py = Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawStarProjectile(ctx, projectile, time) {
  ctx.save();
  ctx.translate(projectile.x, projectile.y);
  ctx.rotate(time * 14);
  drawStar(ctx, 0, 0, 9, "#e8eef5");
  ctx.restore();
}
