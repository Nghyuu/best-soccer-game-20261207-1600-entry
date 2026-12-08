// Ball and player physics for Beach Volley Soccer.
// Positions live on the ground plane (x, y) with a height (z) above it,
// so volleys, headers and bicycle kicks are just a ball with z > 0.

import { PITCH, PHYSICS } from './config.js';

export function makeBall() {
  return { x: 640, y: 377, z: 0, vx: 0, vy: 0, vz: 0, spin: 0 };
}

export function makePlayer(team, role, x, y) {
  return {
    team, role, x, y, z: 0,
    vx: 0, vy: 0, vz: 0,
    stamina: 100,
    // Facing angle, used to draw the player's shoulders and number.
    facing: team === 'home' ? 0 : Math.PI,
    onGround: true,
    kickCooldown: 0,
  };
}

function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

// One physics step for the ball. Returns 'home' when the ball crosses the
// away goal line inside the mouth (a home goal), 'away' for the other end,
// or null when no goal happened.
export function stepBall(ball, dt) {
  ball.vz -= PHYSICS.gravityZ * dt;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;

  if (ball.z <= 0) {
    if (ball.vz < -60) {
      // A bounce on the sand: low, dead, and it scrubs speed off.
      ball.vz = -ball.vz * PHYSICS.ballBounce;
      ball.vx *= 0.72;
      ball.vy *= 0.72;
    } else {
      ball.z = 0;
      ball.vz = 0;
    }
    const drag = Math.max(0, 1 - PHYSICS.ballGroundFriction * dt);
    ball.vx *= drag;
    ball.vy *= drag;
  } else {
    const drag = Math.max(0, 1 - PHYSICS.ballAirDrag * dt);
    ball.vx *= drag;
    ball.vy *= drag;
  }

  ball.spin += (Math.abs(ball.vx) + Math.abs(ball.vy)) * dt * 0.02;

  const r = PHYSICS.ballRadius;
  const inMouth = ball.y > PITCH.mouthTop && ball.y < PITCH.mouthBottom;

  // Top and bottom boards keep the ball in play like a beach arena.
  if (ball.y < PITCH.top + r) { ball.y = PITCH.top + r; ball.vy = Math.abs(ball.vy) * 0.6; }
  if (ball.y > PITCH.bottom - r) { ball.y = PITCH.bottom - r; ball.vy = -Math.abs(ball.vy) * 0.6; }

  // Goal lines: inside the mouth and under the crossbar the ball goes in.
  if (ball.x < PITCH.left - r) {
    if (inMouth && ball.z < PITCH.crossbarZ) return 'away';
    ball.x = PITCH.left - r;
    ball.vx = Math.abs(ball.vx) * 0.55;
  }
  if (ball.x > PITCH.right + r) {
    if (inMouth && ball.z < PITCH.crossbarZ) return 'home';
    ball.x = PITCH.right + r;
    ball.vx = -Math.abs(ball.vx) * 0.55;
  }
  return null;
}

// One physics step for a player: velocity, jump arc, and pitch bounds.
export function stepPlayer(player, dt) {
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  player.z += player.vz * dt;

  if (player.z <= 0) {
    player.z = 0;
    player.vz = 0;
    player.onGround = true;
  } else {
    player.vz -= PHYSICS.gravityZ * 0.9 * dt;
    player.onGround = false;
  }

  const r = PHYSICS.playerRadius;
  player.x = clamp(player.x, PITCH.left - 26, PITCH.right + 26);
  player.y = clamp(player.y, PITCH.top + r, PITCH.bottom - r);
  if (player.kickCooldown > 0) player.kickCooldown -= dt;
}

// Steering: accelerate a player toward a direction, with sprint draining
// stamina and a tired player unable to sprint.
export function steerPlayer(player, dirX, dirY, wantSprint, dt) {
  const sprinting = wantSprint && player.stamina > 1 && (dirX !== 0 || dirY !== 0);
  const speed = sprinting ? PHYSICS.playerSprint : PHYSICS.playerSpeed;
  if (sprinting) {
    player.stamina = Math.max(0, player.stamina - PHYSICS.staminaDrain * dt);
  } else {
    player.stamina = Math.min(100, player.stamina + PHYSICS.staminaRegen * dt);
  }
  const targetVx = dirX * speed;
  const targetVy = dirY * speed;
  const blend = Math.min(1, PHYSICS.playerAccel * dt / speed);
  player.vx += (targetVx - player.vx) * blend;
  player.vy += (targetVy - player.vy) * blend;
  if (dirX !== 0 || dirY !== 0) player.facing = Math.atan2(dirY, dirX);
}

export function jumpPlayer(player) {
  if (!player.onGround) return false;
  player.vz = PHYSICS.jumpVelocity;
  player.onGround = false;
  return true;
}

// Soft body contact between a player and the ball: the ball is pushed out
// of the player and picks up some of the player's momentum.
export function collidePlayerBall(player, ball) {
  const dx = ball.x - player.x;
  const dy = ball.y - player.y;
  const dist = Math.hypot(dx, dy);
  const minDist = PHYSICS.playerRadius + PHYSICS.ballRadius;
  if (dist >= minDist || dist === 0) return;
  if (ball.z > 46 && player.z < 10) return; // ball sails over a grounded player
  const nx = dx / dist;
  const ny = dy / dist;
  ball.x = player.x + nx * minDist;
  ball.y = player.y + ny * minDist;
  const push = 60 + Math.hypot(player.vx, player.vy) * 0.45;
  ball.vx += nx * push;
  ball.vy += ny * push;
}

// A kick: the ball flies toward (aimX, aimY). Airborne players volley it
// harder and higher — the bicycle-kick reward for timing a jump.
export function kickBall(player, ball, aimX, aimY) {
  if (player.kickCooldown > 0) return false;
  const dx = aimX - player.x;
  const dy = aimY - player.y;
  const dist = Math.hypot(dx, dy);
  if (dist > 62) return false;
  const airborne = player.z > 12;
  const power = airborne ? PHYSICS.volleyPower : PHYSICS.kickPower;
  const lift = airborne ? PHYSICS.volleyLift : PHYSICS.kickLift;
  const nx = dist === 0 ? 1 : dx / dist;
  const ny = dist === 0 ? 0 : dy / dist;
  ball.vx = nx * power + player.vx * 0.3;
  ball.vy = ny * power + player.vy * 0.3;
  ball.vz = Math.max(ball.vz, lift);
  ball.z = Math.max(ball.z, 2);
  player.kickCooldown = 0.28;
  return true;
}
