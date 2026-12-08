// Opponent and teammate brains for Beach Volley Soccer.
// Each AI player picks a target spot every frame and steers toward it;
// the chaser goes for the ball, the keeper guards the goal, and the
// teammate supports whichever side of the ball needs them.

import { PITCH } from './config.js';
import { steerPlayer, jumpPlayer, kickBall } from './physics.js';

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

// Where the ball will be in a moment, so chasers run to meet it.
function predictBall(ball, seconds) {
  return {
    x: ball.x + ball.vx * seconds,
    y: ball.y + ball.vy * seconds,
  };
}

function moveToward(player, tx, ty, dt, sprint) {
  const dx = tx - player.x;
  const dy = ty - player.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 6) {
    steerPlayer(player, 0, 0, false, dt);
    return;
  }
  steerPlayer(player, dx / dist, dy / dist, sprint, dt);
}

// The opponent chaser hunts the ball and shoots at your goal when close.
// A high ball nearby is volleyed: the AI jumps to meet it.
export function updateChaser(player, ball, state, dt) {
  const goal = { x: PITCH.left, y: (PITCH.mouthTop + PITCH.mouthBottom) / 2 };
  const target = predictBall(ball, 0.22);
  const nearBall = distance(player, ball) < 46;
  const ballComingHigh = ball.z > 40 && ball.vz < 0 && distance(player, ball) < 90;

  if (ballComingHigh && player.onGround) jumpPlayer(player);

  if (nearBall) {
    // Shoot low and toward the far corner of your goal.
    const aimY = ball.y < 360 ? PITCH.mouthBottom - 14 : PITCH.mouthTop + 14;
    kickBall(player, ball, goal.x, aimY);
  }
  moveToward(player, target.x, target.y, dt, distance(player, ball) > 240);
}

// The opponent keeper shuffles along the goal line tracking the ball and
// rushes out when the ball gets close to the box.
export function updateKeeper(player, ball, state, dt) {
  const goalX = PITCH.right - 34;
  const ballNear = ball.x > PITCH.right - 260;
  if (ballNear && distance(player, ball) < 130) {
    const target = predictBall(ball, 0.15);
    moveToward(player, target.x, target.y, dt, true);
    if (distance(player, ball) < 46) {
      // Clear it up the beach, away from the goal.
      kickBall(player, ball, PITCH.left + 320, ball.y < 360 ? 200 : 560);
    }
    return;
  }
  const guardY = ball.y * 0.55 + 377 * 0.45;
  moveToward(player, goalX, guardY, dt, false);
  if (distance(player, ball) < 44) {
    kickBall(player, ball, PITCH.left + 320, 377);
  }
}

// Your AI teammate: chase the ball only when they are clearly closest to
// it, otherwise hold a supporting spot up the pitch so a pass has somewhere
// to go. They shoot when they win the ball near the opponent goal.
export function updateTeammate(player, ball, you, state, dt) {
  const iAmClosest = distance(player, ball) < distance(you, ball) - 30;
  const nearGoal = ball.x < PITCH.left + 300;

  if (iAmClosest) {
    const target = predictBall(ball, 0.2);
    moveToward(player, target.x, target.y, dt, distance(player, ball) > 200);
    if (distance(player, ball) < 46 && nearGoal) {
      const aimY = ball.y < 360 ? PITCH.mouthBottom - 14 : PITCH.mouthTop + 14;
      kickBall(player, ball, PITCH.right, aimY);
    } else if (distance(player, ball) < 46 && ball.z > 30 && player.onGround) {
      jumpPlayer(player);
    }
    return;
  }

  // Support spot: ahead of the ball on your half, in the open lane.
  const supportX = Math.min(ball.x + 190, PITCH.right - 120);
  const supportY = ball.y < 377 ? 520 : 240;
  moveToward(player, supportX, supportY, dt, false);
}
