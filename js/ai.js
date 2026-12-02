import { blankInput } from "./input.js";

export function controlCPU(fighter, other, projectiles, dt) {
  if (!fighter.cpu) return blankInput();
  fighter.aiTimer -= dt;
  const decide = fighter.aiTimer <= 0;
  if (decide) {
    fighter.aiTimer = 0.18 + Math.random() * 0.24;
    fighter.willBlock = Math.random() < 0.78;
    fighter.willJump = Math.random() < 0.12;
    fighter.willJumpShot = Math.random() < 0.5;
  }

  const ai = blankInput();
  if (["punch", "kick", "special", "hit", "ko"].includes(fighter.state)) return ai;

  const dist = other.x - fighter.x;
  const abs = Math.abs(dist);
  const dir = Math.sign(dist) || fighter.facing;
  const threat = ["punch", "kick", "special"].includes(other.state) && abs < 125;

  let incoming = false;
  for (const shot of projectiles) {
    if (shot.owner === fighter || shot.vx === 0) continue;
    const toward = Math.sign(fighter.x - shot.x) === Math.sign(shot.vx);
    const close = Math.abs(shot.x - fighter.x) < 180;
    const aligned = Math.abs(shot.y - (fighter.y - 46)) < 40;
    if (toward && close && aligned) incoming = true;
  }

  if (incoming && fighter.onGround) {
    if (fighter.willJumpShot) ai.up = true;
    else ai.down = true;
    return ai;
  }

  if (threat && fighter.onGround && fighter.willBlock) {
    ai.down = true;
    return ai;
  }

  if (abs > 74) {
    if (dir < 0) ai.left = true;
    else ai.right = true;
  }

  if (decide) {
    const special = fighter.def.special;
    const wantSpecial = fighter.specialCd <= 0 && (
      ((special.type === "shuriken" || special.type === "splash") && abs > 96 && abs < 460)
      || (special.type === "charge" && abs > 46 && abs < 240)
      || (special.type === "dive" && abs < 220)
    );
    if (wantSpecial && Math.random() < 0.62) ai.special = true;
    else if (abs < 148) {
      if (Math.random() < 0.58) ai.punch = true;
      else ai.kick = true;
    } else if (fighter.willJump && fighter.onGround) {
      ai.up = true;
    }
  }

  return ai;
}
