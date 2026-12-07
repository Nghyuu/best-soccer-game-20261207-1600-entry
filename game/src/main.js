// main.js — the game loop: states, scoring, passing, shooting, the clock.
// One job: run the match. It wires input, world, physics, audio and render together.
import { CANVAS_W, CANVAS_H, PITCH, MATCH_SECONDS, GOAL_CELEBRATION_MS, KICKOFF_FREEZE_MS, SHOOT, SPEED } from './config.js';
import { createInput } from './input.js';
import { createBall, resetBall, kickBall, stepBall } from './physics.js';
import { createTeams, resetPositions, stepAI, stepControlled, bestPassTarget, separatePlayers } from './world.js';
import { createAudio } from './audio.js';
import { render } from './render.js';

const canvas = document.getElementById('game');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;
const ctx = canvas.getContext('2d');

const input = createInput(canvas);
const audio = createAudio();
const teams = createTeams();
const ball = createBall();

const state = {
  phase: 'menu',           // menu | play | goal | paused | fulltime
  time: 0,                 // wall-clock seconds since load (crowd + ball spin)
  timeLeft: MATCH_SECONDS,
  score: { home: 0, away: 0 },
  goalLog: [],
  lastScorer: null,
  goalText: '',
  shotPower: 0,
  excitement: 0,
  teams, ball,
  controlled: null,
  freezeUntil: 0,
  tackleTimer: 0,
};

let lastStamp = 0;

function pickControlled() {
  // If a home player has the ball, you drive the carrier. Otherwise you drive
  // the home outfielder nearest the ball.
  let best = null;
  if (ball.owner && ball.owner.team.key === 'home' && ball.owner.index > 0) {
    best = ball.owner;
  } else {
    const outfield = teams.home.players.filter((p) => p.index > 0);
    best = outfield[0];
    let bestD = Infinity;
    for (const p of outfield) {
      const d = Math.hypot(p.x - ball.x, p.y - ball.y);
      if (d < bestD) { bestD = d; best = p; }
    }
  }
  for (const p of teams.home.players) p.controlled = (p === best);
  state.controlled = best;
  return best;
}

function startMatch() {
  state.score = { home: 0, away: 0 };
  state.goalLog = [];
  state.timeLeft = MATCH_SECONDS;
  state.shotPower = 0;
  state.excitement = 0;
  state.lastScorer = null;
  resetBall(ball);
  const kicker = resetPositions(teams, 'home');
  ball.owner = kicker;
  ball.lastTouch = kicker;
  state.phase = 'play';
  state.freezeUntil = state.time + KICKOFF_FREEZE_MS / 1000;
  pickControlled();
  audio.unlock();
  audio.whistle(1);
}

function doKickoff(teamKey) {
  resetBall(ball);
  const kicker = resetPositions(teams, teamKey);
  ball.owner = kicker;
  ball.lastTouch = kicker;
  state.phase = 'play';
  state.freezeUntil = state.time + KICKOFF_FREEZE_MS / 1000;
  pickControlled();
}

function onGoal(scoringTeam) {
  state.score[scoringTeam]++;
  state.lastScorer = scoringTeam;
  const scorerName = scoringTeam === 'home' ? 'Garuda' : 'Komodo';
  const minute = Math.max(1, Math.ceil((MATCH_SECONDS - state.timeLeft) / 60));
  state.goalLog.push(`${scorerName} ${minute}'`);
  state.goalText = `${scorerName} score — ${state.score.home} : ${state.score.away}`;
  state.phase = 'goal';
  state.excitement = 1;
  state.shotPower = 0;
  audio.goalCheer();
  audio.whistle(1);
  state.goalEndsAt = state.time + GOAL_CELEBRATION_MS / 1000;
  // The conceding team kicks off again.
  state.nextKickoff = scoringTeam === 'home' ? 'away' : 'home';
}

function tryTakeBall() {
  if (ball.owner || ball.z > 30) return;
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 520) return; // too hot to trap
  const all = [...teams.home.players, ...teams.away.players];
  let best = null, bestD = 24;
  for (const p of all) {
    const d = Math.hypot(p.x - ball.x, p.y - ball.y);
    if (d < bestD) { bestD = d; best = p; }
  }
  if (best) {
    ball.owner = best;
    ball.lastTouch = best;
    if (best.team.key === 'home') pickControlled();
  }
}

function tryTackle(dt) {
  const carrier = ball.owner;
  if (!carrier) { state.tackleTimer = 0; state.awayTackleTimer = 0; return; }
  if (carrier.team.key === 'away') {
    // A home player pressing the away carrier can win it back if they stay glued on.
    state.awayTackleTimer = 0;
    let presser = null, bestD = 22;
    for (const p of teams.home.players) {
      const d = Math.hypot(p.x - carrier.x, p.y - carrier.y);
      if (d < bestD) { bestD = d; presser = p; }
    }
    if (presser) {
      state.tackleTimer += dt;
      if (state.tackleTimer > 0.35) {
        ball.owner = presser;
        ball.lastTouch = presser;
        state.tackleTimer = 0;
        pickControlled();
        audio.kick(0.3);
      }
    } else {
      state.tackleTimer = 0;
    }
    return;
  }
  // The away press can steal from a home carrier too, but only after sustained
  // contact — no instant pickpocketing, so dribbling stays viable.
  state.tackleTimer = 0;
  let hunter = null, bestD = 22;
  for (const p of teams.away.players) {
    const d = Math.hypot(p.x - carrier.x, p.y - carrier.y);
    if (d < bestD) { bestD = d; hunter = p; }
  }
  if (hunter) {
    state.awayTackleTimer = (state.awayTackleTimer || 0) + dt;
    if (state.awayTackleTimer > 0.45) {
      ball.owner = hunter;
      ball.lastTouch = hunter;
      state.awayTackleTimer = 0;
      audio.kick(0.3);
    }
  } else {
    state.awayTackleTimer = 0;
  }
}

function doPass(targetX, targetY) {
  const carrier = ball.owner;
  if (!carrier || carrier.team.key !== 'home') return;
  const dx = targetX - carrier.x, dy = targetY - carrier.y;
  const target = bestPassTarget(teams.home, carrier, dx, dy);
  if (!target) return;
  // Lead the receiver: pass to where they will be, not where they stand.
  const lead = 0.35;
  const tx = target.x + target.vx * lead;
  const ty = target.y + target.vy * lead;
  kickBall(ball, tx - carrier.x, ty - carrier.y, 0.45, 0);
  ball.lastTouch = carrier;
  audio.kick(0.45);
  // Control switches to the receiver as the pass travels.
  setTimeout(() => { if (state.phase === 'play') pickControlled(); }, 120);
  state.pendingReceiver = target;
}

function doShoot() {
  const carrier = ball.owner;
  if (!carrier || carrier.team.key !== 'home') return;
  const power = Math.max(SHOOT.minPower, Math.min(SHOOT.maxPower, state.shotPower));
  // Aim at the far goal: centre by default, steer with the movement keys.
  const goalY = PITCH.y + PITCH.h / 2 + (input.up ? -52 : input.down ? 52 : 0);
  const goalX = PITCH.x + PITCH.w;
  const dx = goalX - carrier.x, dy = goalY - carrier.y;
  kickBall(ball, dx, dy, power, SHOOT.rise * power);
  ball.lastTouch = carrier;
  audio.kick(power);
  state.shotPower = 0;
}

function aiShootAndPass(dt) {
  // The away team plays too: carriers shoot when close, pass when pressed.
  const carrier = ball.owner;
  if (!carrier || carrier.team.key !== 'away' || state.phase !== 'play') return;
  const goalX = PITCH.x;
  const dist = Math.hypot(carrier.x - goalX, carrier.y - (PITCH.y + PITCH.h / 2));
  const nearestHome = Math.min(...teams.home.players.map((p) => Math.hypot(p.x - carrier.x, p.y - carrier.y)));
  if (dist < 300 && Math.random() < dt * 2.2) {
    const goalY = PITCH.y + PITCH.h / 2 + (Math.random() - 0.5) * 110;
    kickBall(ball, goalX - carrier.x, goalY - carrier.y, 0.55 + Math.random() * 0.35, SHOOT.rise * 0.6);
    ball.lastTouch = carrier;
    audio.kick(0.7);
    return;
  }
  if (nearestHome < 55 && Math.random() < dt * 1.4) {
    const mates = teams.away.players.filter((p) => p !== carrier && p.index > 0);
    const target = mates[Math.floor(Math.random() * mates.length)];
    if (target) {
      kickBall(ball, target.x - carrier.x, target.y - carrier.y, 0.4, 0);
      ball.lastTouch = carrier;
      audio.kick(0.4);
    }
  }
}

function step(dt) {
  state.time += dt;
  const ev = input.consume();

  if (state.phase === 'menu') {
    if (ev.enter) { audio.unlock(); audio.click(); startMatch(); }
    return;
  }

  if (ev.restart) { startMatch(); return; }

  if (state.phase === 'fulltime') {
    if (ev.enter) startMatch();
    return;
  }

  if (ev.pause && state.phase !== 'goal') {
    state.phase = state.phase === 'paused' ? 'play' : 'paused';
    audio.click();
  }
  if (state.phase === 'paused') return;

  if (state.phase === 'goal') {
    if (state.time >= (state.goalEndsAt || 0)) doKickoff(state.nextKickoff || 'away');
    return;
  }

  // ---- play ----
  if (state.time < state.freezeUntil) { /* kickoff freeze: players hold still */ }
  else {
    state.timeLeft -= dt;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      state.phase = 'fulltime';
      state.excitement = 0.6;
      audio.whistle(3);
      return;
    }

    // Shooting: hold Space to charge, release to strike.
    if (input.shootHeld && ball.owner === state.controlled) {
      state.shotPower = Math.min(SHOOT.maxPower, state.shotPower + SHOOT.chargeRate * dt);
    }
    if (ev.shootReleased && state.shotPower > 0) doShoot();
    if (!input.shootHeld) state.shotPower = 0;

    // Passing: X passes to the best team-mate, a mouse click passes toward the click.
    if (ev.pass && ball.owner === state.controlled) {
      const fx = state.controlled.facingX, fy = state.controlled.facingY;
      doPass(state.controlled.x + fx * 200, state.controlled.y + fy * 200);
    }
    if (ev.mouseClick && ball.owner === state.controlled) doPass(ev.clickX, ev.clickY);

    // The human player.
    if (state.controlled) stepControlled(state.controlled, input, dt);
    // Everyone else.
    stepAI(teams, ball, state.controlled, dt);
    aiShootAndPass(dt);
    separatePlayers(teams, ball);
    tryTakeBall();
    tryTackle(dt);

    // When the ball is loose or away-owned, control follows the nearest home player.
    if (!ball.owner || ball.owner.team.key !== 'home') pickControlled();
  }

  const scorer = stepBall(ball, dt);
  if (scorer) onGoal(scorer);

  // The crowd calms down between goals.
  state.excitement = Math.max(0, state.excitement - dt * 0.12);
}

function frame(stamp) {
  const dt = Math.min(0.05, (stamp - lastStamp) / 1000 || 0.016);
  lastStamp = stamp;
  step(dt);
  render(ctx, state);
  requestAnimationFrame(frame);
}

// Demo hooks: real game states, reachable from the URL (?demo=play|goal|fulltime)
// and from window.__game, so the match can be staged for screenshots and tests.
const params = new URLSearchParams(location.search);
window.__game = {
  state,
  start: startMatch,
  scoreGoal(team) { if (state.phase === 'play') onGoal(team); },
  setClock(sec) { state.timeLeft = sec; },
  teleportBall(x, y, vx = 0, vy = 0) {
    ball.owner = null; ball.x = x; ball.y = y; ball.vx = vx; ball.vy = vy; ball.z = 0; ball.vz = 0;
  },
  control() { return state.controlled; },
};
if (params.get('demo') === 'play') {
  startMatch();
} else if (params.get('demo') === 'goal') {
  startMatch();
  state.timeLeft = 142;
  // The ball is in the net where the shot crossed the line.
  ball.owner = null;
  ball.x = PITCH.x + PITCH.w + 12;
  ball.y = PITCH.y + PITCH.h / 2;
  ball.vx = 0; ball.vy = 0;
  onGoal('home');
} else if (params.get('demo') === 'fulltime') {
  startMatch();
  state.score = { home: 2, away: 1 };
  state.goalLog = ["Garuda 12'", "Komodo 38'", "Garuda 71'"];
  state.timeLeft = 0;
  state.phase = 'fulltime';
}

requestAnimationFrame(frame);
