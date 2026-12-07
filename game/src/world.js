// world.js — teams, players and AI: support runs, pressing, keepers.
// One job: where every player is and where they want to go. No drawing, no sound.
import { PITCH, TEAMS, FORMATION, PLAYER_NAMES, PLAYER_RADIUS, SPEED, STAMINA } from './config.js';

export function createPlayer(team, index, x, y) {
  return {
    team, index,
    name: PLAYER_NAMES[team.key][index],
    number: index + 1,
    role: index === 0 ? 'keeper' : index <= 2 ? 'defender' : index === 3 ? 'midfielder' : 'forward',
    x, y, vx: 0, vy: 0,
    facingX: team.attackDir, facingY: 0,
    stamina: STAMINA.max,
    sprinting: false,
    controlled: false,
    homeX: x, homeY: y,
  };
}

export function createTeams() {
  const teams = {};
  for (const key of ['home', 'away']) {
    const t = TEAMS[key];
    const players = FORMATION.map((spot, i) => {
      const x = t.attackDir === 1
        ? PITCH.x + spot.fx * PITCH.w
        : PITCH.x + PITCH.w - spot.fx * PITCH.w;
      const y = PITCH.y + spot.fy * PITCH.h;
      return createPlayer(t, i, x, y);
    });
    teams[key] = { ...t, players };
  }
  return teams;
}

export function resetPositions(teams, kickoffTeam) {
  for (const key of ['home', 'away']) {
    const t = teams[key];
    t.players.forEach((p, i) => {
      const spot = FORMATION[i];
      p.x = t.attackDir === 1 ? PITCH.x + spot.fx * PITCH.w : PITCH.x + PITCH.w - spot.fx * PITCH.w;
      p.y = PITCH.y + spot.fy * PITCH.h;
      p.vx = 0; p.vy = 0;
      p.facingX = t.attackDir; p.facingY = 0;
      p.stamina = STAMINA.max;
    });
  }
  // The kickoff team's forward starts on the ball at centre.
  const kicker = teams[kickoffTeam].players[4];
  kicker.x = PITCH.x + PITCH.w / 2 - teams[kickoffTeam].attackDir * 30;
  kicker.y = PITCH.y + PITCH.h / 2;
  return kicker;
}

function clampToPitch(p) {
  p.x = Math.max(PITCH.x + PLAYER_RADIUS, Math.min(PITCH.x + PITCH.w - PLAYER_RADIUS, p.x));
  p.y = Math.max(PITCH.y + PLAYER_RADIUS, Math.min(PITCH.y + PITCH.h - PLAYER_RADIUS, p.y));
}

function moveToward(p, tx, ty, speed, dt) {
  const dx = tx - p.x, dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 2) { p.vx = 0; p.vy = 0; return; }
  const s = Math.min(speed, d / Math.max(dt, 0.001));
  p.vx = (dx / d) * s;
  p.vy = (dy / d) * s;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  if (d > 4) { p.facingX = dx / d; p.facingY = dy / d; }
  clampToPitch(p);
}

// Keeper: track the ball along the goal line and dive (burst of speed) when a shot is close.
function keeperAI(p, ball, dt) {
  const goalX = p.team.attackDir === 1 ? PITCH.x + 26 : PITCH.x + PITCH.w - 26;
  const ballComing = ball.owner === null && Math.hypot(ball.vx, ball.vy) > 320;
  const distToGoal = p.team.attackDir === 1
    ? Math.abs(ball.x - PITCH.x) : Math.abs(ball.x - (PITCH.x + PITCH.w));
  if (ballComing && distToGoal < 320) {
    moveToward(p, ball.x * 0.4 + goalX * 0.6, ball.y, SPEED.keeper * 1.35, dt);
    return;
  }
  const targetY = PITCH.y + PITCH.h / 2 + (ball.y - (PITCH.y + PITCH.h / 2)) * 0.45;
  moveToward(p, goalX, targetY, SPEED.keeper, dt);
}

// Outfield AI for one team. ballCarrierTeam: which side has the ball (or null).
function outfieldAI(p, ball, ownTeam, ballCarrierTeam, dt) {
  const hasBall = ball.owner && ball.owner.team === ownTeam;
  const i = p.index;
  const spot = FORMATION[i];
  const baseX = p.team.attackDir === 1
    ? PITCH.x + spot.fx * PITCH.w : PITCH.x + PITCH.w - spot.fx * PITCH.w;
  const baseY = PITCH.y + spot.fy * PITCH.h;

  if (hasBall && ball.owner === p) return; // controlled or dribbling AI carrier holds still

  if (ball.owner && ball.owner.team === ownTeam) {
    // Support run: push upfield and wide, away from the carrier.
    const push = 90 + i * 12;
    const lane = i % 2 === 0 ? -1 : 1;
    const tx = Math.max(PITCH.x + 40, Math.min(PITCH.x + PITCH.w - 40,
      baseX + p.team.attackDir * push + (ball.x - (PITCH.x + PITCH.w / 2)) * 0.25));
    const ty = Math.max(PITCH.y + 40, Math.min(PITCH.y + PITCH.h - 40, baseY + lane * 70));
    moveToward(p, tx, ty, SPEED.ai * 0.85, dt);
    return;
  }

  if (ball.owner && ball.owner.team !== ownTeam) {
    // Pressing: the closest two outfielders hunt the carrier, the rest mark / hold shape.
    const mates = ownTeam.players.filter((q) => q.index > 0 && !q.controlled);
    const sorted = [...mates].sort((a, b) =>
      Math.hypot(a.x - ball.x, a.y - ball.y) - Math.hypot(b.x - ball.x, b.y - ball.y));
    const pressers = new Set(sorted.slice(0, 1));
    if (pressers.has(p)) {
      moveToward(p, ball.x, ball.y, SPEED.ai * 0.92, dt);
    } else {
      // Mark: sit between the ball and our goal, near our formation spot.
      const tx = baseX + (ball.x - baseX) * 0.3;
      const ty = baseY + (ball.y - baseY) * 0.3;
      moveToward(p, tx, ty, SPEED.ai * 0.8, dt);
    }
    return;
  }

  // Loose ball: nearest outfielder chases, the rest hold shape.
  const mates = ownTeam.players.filter((q) => q.index > 0 && !q.controlled);
  const nearest = mates.reduce((best, q) =>
    Math.hypot(q.x - ball.x, q.y - ball.y) < Math.hypot(best.x - ball.x, best.y - ball.y) ? q : best, mates[0]);
  if (nearest === p) {
    moveToward(p, ball.x, ball.y, SPEED.ai, dt);
  } else {
    moveToward(p, baseX, baseY, SPEED.ai * 0.7, dt);
  }
}

// Step all AI players one frame. `controlled` is the human-controlled player (skipped here).
export function stepAI(teams, ball, controlled, dt) {
  for (const key of ['home', 'away']) {
    const team = teams[key];
    for (const p of team.players) {
      if (p === controlled) continue;
      if (p.index === 0) keeperAI(p, ball, dt);
      else outfieldAI(p, ball, team, ball.owner ? ball.owner.team.key : null, dt);
    }
  }
}

// Move the human-controlled player from input. Returns nothing; mutates the player.
export function stepControlled(p, input, dt) {
  let dx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const len = Math.hypot(dx, dy);
  if (len > 0) { dx /= len; dy /= len; p.facingX = dx; p.facingY = dy; }

  const wantSprint = input.sprint && len > 0 && p.stamina > STAMINA.tiredAt;
  p.sprinting = wantSprint;
  if (wantSprint) p.stamina = Math.max(0, p.stamina - STAMINA.sprintDrain * dt);
  else p.stamina = Math.min(STAMINA.max, p.stamina + STAMINA.recover * dt);

  const speed = wantSprint ? SPEED.sprint : SPEED.walk;
  p.vx = dx * speed;
  p.vy = dy * speed;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  clampToPitch(p);
}

// The closest outfield teammate to `from`, biased toward the direction (dx, dy).
export function bestPassTarget(team, from, dx, dy) {
  let best = null, bestScore = -Infinity;
  for (const p of team.players) {
    if (p === from || p.index === 0) continue;
    const px = p.x - from.x, py = p.y - from.y;
    const d = Math.hypot(px, py) || 1;
    const align = (px * dx + py * dy) / d; // 1 = straight ahead
    const score = align * 120 - d * 0.35;
    if (score > bestScore) { bestScore = score; best = p; }
  }
  return best;
}

// Separate overlapping players so they never stack. The ball carrier is never
// shoved by a collision — the other player slides around them instead.
export function separatePlayers(teams, ball) {
  const all = [...teams.home.players, ...teams.away.players];
  for (let a = 0; a < all.length; a++) {
    for (let b = a + 1; b < all.length; b++) {
      const p = all[a], q = all[b];
      const dx = q.x - p.x, dy = q.y - p.y;
      const d = Math.hypot(dx, dy);
      const min = PLAYER_RADIUS * 2 - 2;
      if (d > 0 && d < min) {
        const push = min - d;
        const nx = dx / d, ny = dy / d;
        if (ball && ball.owner === p) {
          q.x += nx * push; q.y += ny * push;
          clampToPitch(q);
        } else if (ball && ball.owner === q) {
          p.x -= nx * push; p.y -= ny * push;
          clampToPitch(p);
        } else {
          const half = push / 2;
          p.x -= nx * half; p.y -= ny * half;
          q.x += nx * half; q.y += ny * half;
          clampToPitch(p); clampToPitch(q);
        }
      }
    }
  }
}
