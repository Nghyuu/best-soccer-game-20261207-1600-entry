// physics.js — the ball: movement, friction, bounces, goals.
// One job: pure ball physics. No players, no drawing, no sound.
import { PITCH, GOAL_Y, GOAL_H, GOAL_W, BALL_RADIUS, SPEED } from './config.js';

export function createBall() {
  return {
    x: PITCH.x + PITCH.w / 2,
    y: PITCH.y + PITCH.h / 2,
    z: 0,          // height above the pitch (a shot rises)
    vz: 0,
    vx: 0,
    vy: 0,
    spin: 0,
    owner: null,   // player currently dribbling, or null when loose
    lastTouch: null,
  };
}

export function resetBall(ball) {
  ball.x = PITCH.x + PITCH.w / 2;
  ball.y = PITCH.y + PITCH.h / 2;
  ball.z = 0; ball.vz = 0;
  ball.vx = 0; ball.vy = 0;
  ball.owner = null;
  ball.lastTouch = null;
}

// Kick the ball in a direction. power 0..1 scales speed; lift adds height (a shot rises).
export function kickBall(ball, dx, dy, power, lift = 0) {
  const len = Math.hypot(dx, dy) || 1;
  const speed = 260 + power * (SPEED.ballMax - 260);
  ball.vx = (dx / len) * speed;
  ball.vy = (dy / len) * speed;
  ball.vz = lift;
  ball.z = Math.max(ball.z, 2);
  ball.owner = null;
  ball.spin = (Math.random() - 0.5) * 12;
}

// Advance the ball one frame. Returns 'home' | 'away' | null when a goal is scored.
export function stepBall(ball, dt) {
  if (ball.owner) {
    // Dribbling: the ball rides just ahead of its owner.
    const o = ball.owner;
    ball.x = o.x + o.facingX * 22;
    ball.y = o.y + o.facingY * 22;
    ball.z = 0; ball.vz = 0;
    ball.vx = 0; ball.vy = 0;
    return null;
  }

  const decay = Math.exp(-SPEED.ballFriction * dt);
  ball.vx *= decay;
  ball.vy *= decay;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;

  // Height: gravity pulls the ball back down.
  if (ball.z > 0 || ball.vz !== 0) {
    ball.vz -= 620 * dt;
    ball.z += ball.vz * dt;
    if (ball.z <= 0) { ball.z = 0; ball.vz = 0; }
  }
  if (Math.hypot(ball.vx, ball.vy) < 8) { ball.vx = 0; ball.vy = 0; }

  const inMouth = ball.y > GOAL_Y + 4 && ball.y < GOAL_Y + GOAL_H - 4;
  const r = BALL_RADIUS;

  // Goal detection: the ball fully past the goal line inside the mouth, low enough to count.
  if (ball.x - r <= PITCH.x && inMouth && ball.z < 70) return 'away'; // home attacks right, so the left goal is away's score
  if (ball.x + r >= PITCH.x + PITCH.w && inMouth && ball.z < 70) return 'home';

  // Left / right walls: bounce, unless inside the goal mouth (then the net catches it).
  if (ball.x - r < PITCH.x) {
    if (inMouth && ball.x - r > PITCH.x - GOAL_W) {
      // Inside the net (a shot over the bar): the net damps the ball, never reverses it.
      if (ball.vx < 0) ball.vx *= 0.25;
    } else {
      ball.x = PITCH.x + r;
      ball.vx = Math.abs(ball.vx) * 0.55;
    }
  }
  if (ball.x + r > PITCH.x + PITCH.w) {
    if (inMouth && ball.x + r < PITCH.x + PITCH.w + GOAL_W) {
      if (ball.vx > 0) ball.vx *= 0.25;
    } else {
      ball.x = PITCH.x + PITCH.w - r;
      ball.vx = -Math.abs(ball.vx) * 0.55;
    }
  }

  // Top / bottom walls: bounce.
  if (ball.y - r < PITCH.y) { ball.y = PITCH.y + r; ball.vy = Math.abs(ball.vy) * 0.55; }
  if (ball.y + r > PITCH.y + PITCH.h) { ball.y = PITCH.y + PITCH.h - r; ball.vy = -Math.abs(ball.vy) * 0.55; }

  // Goal posts: small circles at the mouth corners bounce the ball.
  const posts = [
    { x: PITCH.x, y: GOAL_Y }, { x: PITCH.x, y: GOAL_Y + GOAL_H },
    { x: PITCH.x + PITCH.w, y: GOAL_Y }, { x: PITCH.x + PITCH.w, y: GOAL_Y + GOAL_H },
  ];
  for (const p of posts) {
    const dx = ball.x - p.x, dy = ball.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d > 0 && d < r + 5 && ball.z < 40) {
      const nx = dx / d, ny = dy / d;
      const dot = ball.vx * nx + ball.vy * ny;
      if (dot < 0) {
        ball.vx -= 2 * dot * nx; ball.vy -= 2 * dot * ny;
        ball.vx *= 0.7; ball.vy *= 0.7;
      }
      ball.x = p.x + nx * (r + 5);
      ball.y = p.y + ny * (r + 5);
    }
  }
  return null;
}
