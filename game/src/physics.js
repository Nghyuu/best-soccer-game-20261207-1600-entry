// Alley Cup — ball physics: friction, wall bounces, player nudges, goals.
import { PITCH, TUNING } from './config.js';

export function createBall() {
  return {
    x: 640,
    y: 375,
    vx: 0,
    vy: 0,
    owner: null, // player object currently dribbling, or null when loose
    lastTouch: null,
    spin: 0,
  };
}

export function resetBall(ball) {
  ball.x = 640;
  ball.y = 375;
  ball.vx = 0;
  ball.vy = 0;
  ball.owner = null;
  ball.lastTouch = null;
}

export function kickBall(ball, fromX, fromY, toX, toY, power) {
  const dx = toX - fromX;
  const dy = toY - fromY;
  const d = Math.hypot(dx, dy) || 1;
  ball.owner = null;
  ball.vx = (dx / d) * power;
  ball.vy = (dy / d) * power;
  ball.spin = (Math.random() - 0.5) * 6;
}

function clampToPitch(ball) {
  const r = TUNING.ballRadius;
  const inMouth =
    ball.y > PITCH.goalTop + 2 && ball.y < PITCH.goalBottom - 2;
  // Left / right walls: the goal mouth is open, the rest is brick.
  if (ball.x - r < PITCH.left && !inMouth) {
    ball.x = PITCH.left + r;
    ball.vx = Math.abs(ball.vx) * 0.82;
    return 'wall';
  }
  if (ball.x + r > PITCH.right && !inMouth) {
    ball.x = PITCH.right - r;
    ball.vx = -Math.abs(ball.vx) * 0.82;
    return 'wall';
  }
  if (ball.y - r < PITCH.top) {
    ball.y = PITCH.top + r;
    ball.vy = Math.abs(ball.vy) * 0.82;
    return 'wall';
  }
  if (ball.y + r > PITCH.bottom) {
    ball.y = PITCH.bottom - r;
    ball.vy = -Math.abs(ball.vy) * 0.82;
    return 'wall';
  }
  return null;
}

// Returns 'home' | 'away' when a goal is scored, 'wall' on a bounce, else null.
export function stepBall(ball, dt, onBounce) {
  if (ball.owner) {
    const o = ball.owner;
    const a = o.face;
    ball.x = o.x + Math.cos(a) * 24;
    ball.y = o.y + Math.sin(a) * 24;
    ball.vx = 0;
    ball.vy = 0;
    return null;
  }
  const damp = Math.pow(TUNING.ballFriction, dt * 60);
  ball.vx *= damp;
  ball.vy *= damp;
  if (Math.hypot(ball.vx, ball.vy) < TUNING.ballStop) {
    ball.vx = 0;
    ball.vy = 0;
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.spin += Math.hypot(ball.vx, ball.vy) * dt * 0.02;

  const inMouth =
    ball.y > PITCH.goalTop + 2 && ball.y < PITCH.goalBottom - 2;
  if (inMouth && ball.x < PITCH.left - PITCH.goalDepth) return 'away';
  if (inMouth && ball.x > PITCH.right + PITCH.goalDepth) return 'home';
  const hit = clampToPitch(ball);
  if (hit === 'wall' && onBounce) onBounce();
  return hit;
}

// A loose ball touching a player is trapped; a carrier can be tackled.
export function ballPlayerContact(ball, players, now, onSteal) {
  for (const p of players) {
    const d = Math.hypot(ball.x - p.x, ball.y - p.y);
    const reach = TUNING.playerRadius + TUNING.ballRadius + 4;
    if (d > reach) continue;
    if (!ball.owner) {
      ball.owner = p;
      ball.lastTouch = p;
      p.face = Math.atan2(ball.y - p.y, ball.x - p.x);
      return;
    }
    if (ball.owner.team !== p.team && now - p.tackleAt > TUNING.tackleCooldown) {
      p.tackleAt = now;
      if (Math.random() < TUNING.stealChance) {
        ball.owner = p;
        ball.lastTouch = p;
        if (onSteal) onSteal(p);
      }
    }
  }
}

export function ballSpeed(ball) {
  return Math.hypot(ball.vx, ball.vy);
}
