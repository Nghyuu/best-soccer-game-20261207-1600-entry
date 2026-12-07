// Alley Cup — brains: teammate support runs, opponent pressing, keeper play.
import { PITCH, TUNING } from './config.js';

export function createPlayer(team, role, x, y, skin, number) {
  return {
    team,
    role, // 'keeper' | 'out'
    x,
    y,
    vx: 0,
    vy: 0,
    face: team === 'home' ? 0 : Math.PI,
    stamina: 100,
    sprinting: false,
    tackleAt: -10,
    skin,
    number,
    aiTarget: null,
    aiTimer: 0,
  };
}

export function homeGoalX() {
  return PITCH.left;
}
export function awayGoalX() {
  return PITCH.right;
}

function moveToward(p, tx, ty, dt, speedScale = 1) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) return;
  const sp = TUNING.walkSpeed * speedScale;
  p.x += (dx / d) * sp * dt;
  p.y += (dy / d) * sp * dt;
  p.face = Math.atan2(dy, dx);
}

function clampPlayer(p) {
  p.x = Math.max(PITCH.left - 8, Math.min(PITCH.right + 8, p.x));
  p.y = Math.max(PITCH.top + 6, Math.min(PITCH.bottom - 6, p.y));
}

function attackGoalX(p) {
  return p.team === 'home' ? PITCH.right : PITCH.left;
}
function ownGoalX(p) {
  return p.team === 'home' ? PITCH.left : PITCH.right;
}

// Keeper: hug the goal line, track the ball's height, rush loose balls near the box.
export function stepKeeper(p, ball, dt) {
  const gx = ownGoalX(p) + (p.team === 'home' ? 14 : -14);
  const ty = Math.max(PITCH.goalTop + 18, Math.min(PITCH.goalBottom - 18, ball.y));
  const ballNear = Math.abs(ball.x - ownGoalX(p)) < 190 && !ball.owner;
  if (ballNear) {
    moveToward(p, ball.x, ball.y, dt, TUNING.keeperSpeed / TUNING.walkSpeed);
  } else {
    moveToward(p, gx, ty, dt, TUNING.keeperSpeed / TUNING.walkSpeed);
  }
  clampPlayer(p);
}

// Outfielder AI. `controlled` is the human's player (skipped); `mates` are teammates.
export function stepOutfielderAI(p, ball, mates, foes, dt, now) {
  p.aiTimer -= dt;
  const hasBall = ball.owner === p;
  const teamHasBall = ball.owner && ball.owner.team === p.team;
  const attackX = attackGoalX(p);

  if (p.aiTimer <= 0) {
    p.aiTimer = TUNING.aiReaction + Math.random() * 0.15;
    if (hasBall) {
      // Dribble at the goal, veering away from the nearest foe.
      const foe = nearestFoe(p, foes);
      let ty = 375;
      if (foe) ty = p.y + (p.y > foe.y ? 60 : -60);
      p.aiTarget = { x: attackX - (p.team === 'home' ? 60 : -60), y: ty };
    } else if (teamHasBall) {
      // Support run: push up the far side into space.
      const mate = ball.owner;
      const lane = p.y < 375 ? 190 : 560;
      p.aiTarget = {
        x: Math.min(Math.max(mate.x + (p.team === 'home' ? 130 : -130), PITCH.left + 40), PITCH.right - 40),
        y: lane,
      };
    } else if (!ball.owner) {
      // Loose ball: nearest outfielder chases, the other holds shape.
      const chaser = mates
        .filter((m) => m.role === 'out')
        .sort((a, b) => dist(a, ball) - dist(b, ball))[0];
      p.aiTarget = chaser === p
        ? { x: ball.x, y: ball.y }
        : { x: (ownGoalX(p) + attackX) / 2, y: p.y < 375 ? 230 : 520 };
    } else {
      // Opponents have it: press the carrier, or mark the goal side.
      const carrier = ball.owner;
      const presser = mates
        .filter((m) => m.role === 'out')
        .sort((a, b) => dist(a, carrier) - dist(b, carrier))[0];
      p.aiTarget = presser === p
        ? { x: carrier.x, y: carrier.y }
        : { x: carrier.x + (p.team === 'home' ? -70 : 70), y: 375 };
    }
  }

  const t = p.aiTarget || { x: p.x, y: p.y };
  let speed = 0.9;
  if (!teamHasBall && !ball.owner) speed = 1.05;
  if (hasBall) speed = 0.95;
  moveToward(p, t.x, t.y, dt, speed);

  // AI shoots when close to goal with a lane; AI passes when a foe is on top of it.
  if (hasBall) {
    const goalDist = Math.abs(attackX - p.x);
    if (goalDist < 260 && Math.abs(p.y - 375) < 110) {
      return { action: 'shoot' };
    }
    const foe = nearestFoe(p, foes);
    if (foe && dist(p, foe) < 42 && Math.random() < 0.3) {
      return { action: 'pass' };
    }
  }
  clampPlayer(p);
  return null;
}

function dist(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}
function nearestFoe(p, foes) {
  let best = null;
  let bd = Infinity;
  for (const f of foes) {
    const d = dist(p, f);
    if (d < bd) {
      bd = d;
      best = f;
    }
  }
  return best;
}

// Pick the teammate best placed to receive a pass from `from`.
export function pickPassTarget(from, mates) {
  const attackX = from.team === 'home' ? PITCH.right : PITCH.left;
  const candidates = mates.filter((m) => m !== from && m.role === 'out');
  if (!candidates.length) return null;
  candidates.sort((a, b) => {
    const sa = (a.team === 'home' ? a.x : -a.x) - (from.team === 'home' ? from.x : -from.x);
    const sb = (b.team === 'home' ? b.x : -b.x) - (from.team === 'home' ? from.x : -from.x);
    return sb - sa;
  });
  return candidates[0];
}
