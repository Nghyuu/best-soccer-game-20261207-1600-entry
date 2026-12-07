// Alley Cup — main: state machine, match loop, shooting, passing, switching.
import { PITCH, MATCH, TUNING, TEAMS } from './config.js';
import { createInput } from './input.js';
import { createBall, resetBall, kickBall, stepBall, ballPlayerContact } from './physics.js';
import { createPlayer, stepKeeper, stepOutfielderAI, pickPassTarget } from './ai.js';
import { createAudio } from './audio.js';
import { drawWorld } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const audio = createAudio();
window.__alleyCup = { state: null };

const params = new URLSearchParams(location.search);
const demo = params.get('demo'); // 'play' | 'goal' | 'fulltime' — screenshot helper

function makeTeam(side, attackRight) {
  const t = TEAMS[side];
  const gx = attackRight ? PITCH.left : PITCH.right;
  const mx = attackRight ? PITCH.left + 260 : PITCH.right - 260;
  const fx = attackRight ? PITCH.left + 420 : PITCH.right - 420;
  return [
    createPlayer(side, 'keeper', gx + (attackRight ? 16 : -16), 375, t.skin[0], 1),
    createPlayer(side, 'out', mx, 250, t.skin[1], 7),
    createPlayer(side, 'out', mx, 500, t.skin[2], 10),
    createPlayer(side, 'out', fx, 375, t.skin[0], 9),
  ].slice(0, 3);
}

function freshState() {
  const home = makeTeam('home', true);
  const away = makeTeam('away', false);
  // 3v3: keeper + 2 outfielders each.
  const players = [home[0], home[1], home[2], away[0], away[1], away[2]];
  return {
    phase: 'menu', // menu | countdown | play | goal | fulltime
    phaseT: 0,
    timeLeft: MATCH.durationSec,
    suddenDeath: false,
    score: { home: 0, away: 0 },
    players,
    home,
    away,
    controlled: home[1],
    ball: createBall(),
    lastGoal: null,
    time: 0,
    now: 0,
  };
}

let state = freshState();
window.__alleyCup.state = state;

function kickoffPositions(scoringTeam) {
  // Reset everyone to formation; the conceding team kicks off.
  const hx = scoringTeam === 'away';
  state.home[0].x = PITCH.left + 16;
  state.home[0].y = 375;
  state.home[1].x = 480;
  state.home[1].y = 250;
  state.home[2].x = 480;
  state.home[2].y = 500;
  state.away[0].x = PITCH.right - 16;
  state.away[0].y = 375;
  state.away[1].x = 800;
  state.away[1].y = 250;
  state.away[2].x = 800;
  state.away[2].y = 500;
  for (const p of state.players) {
    p.face = p.team === 'home' ? 0 : Math.PI;
    p.aiTarget = null;
  }
  resetBall(state.ball);
  const kicker = hx ? state.home[1] : state.away[1];
  kicker.x = 610;
  kicker.y = 375;
  state.ball.owner = kicker;
  state.ball.lastTouch = kicker;
  state.controlled = state.home[1];
}

function startMatch() {
  state = freshState();
  window.__alleyCup.state = state;
  kickoffPositions(null);
  state.phase = 'countdown';
  state.phaseT = 3;
  audio.unlock();
  audio.whistle(false);
}

function endMatch() {
  state.phase = 'fulltime';
  state.phaseT = 0;
  audio.whistle(true);
}

function onGoal(team) {
  state.score[team] += 1;
  state.lastGoal = team;
  state.phase = 'goal';
  state.phaseT = 2.2;
  audio.goalCheer();
  audio.whistle(false);
  if (state.score[team] >= MATCH.winGoals) {
    state.phaseT = 2.6;
  }
}

function shoot(p, targetX, targetY, power) {
  const gx = p.team === 'home' ? PITCH.right : PITCH.left;
  const tx = targetX !== undefined ? targetX : gx;
  const ty = targetY !== undefined ? targetY : 375 + (Math.random() - 0.5) * 70;
  kickBall(state.ball, p.x, p.y, tx, ty, power);
  state.ball.lastTouch = p;
  audio.kick(power);
}

function passBall(p) {
  const mates = p.team === 'home' ? state.home : state.away;
  const target = pickPassTarget(p, mates);
  if (!target) return;
  kickBall(state.ball, p.x, p.y, target.x, target.y, TUNING.passPower);
  state.ball.lastTouch = p;
  audio.pass();
}

function switchPlayer() {
  const outs = state.home.filter((p) => p.role === 'out');
  // Switch to the outfielder nearest the ball who is not controlled.
  const sorted = outs.slice().sort(
    (a, b) =>
      Math.hypot(a.x - state.ball.x, a.y - state.ball.y) -
      Math.hypot(b.x - state.ball.x, b.y - state.ball.y),
  );
  state.controlled = sorted[0] === state.controlled ? sorted[1] : sorted[0];
}

function stepControlled(dt) {
  const p = state.controlled;
  const mv = input.moveVector();
  const sprinting = input.down('Shift') && p.stamina > 1 && (mv.x !== 0 || mv.y !== 0);
  const speed = sprinting ? TUNING.sprintSpeed : TUNING.walkSpeed;
  p.x += mv.x * speed * dt;
  p.y += mv.y * speed * dt;
  p.x = Math.max(PITCH.left - 8, Math.min(PITCH.right + 8, p.x));
  p.y = Math.max(PITCH.top + 6, Math.min(PITCH.bottom - 6, p.y));
  if (mv.x !== 0 || mv.y !== 0) p.face = Math.atan2(mv.y, mv.x);
  p.sprinting = sprinting;
  p.stamina = Math.max(
    0,
    Math.min(100, p.stamina + (sprinting ? -TUNING.sprintDrain : TUNING.staminaRegen) * dt),
  );
  if (state.ball.owner === p) {
    if (input.wasPressed('z')) passBall(p);
    else if (input.wasPressed(' ')) shoot(p, undefined, undefined, TUNING.shotPower);
    const click = input.takeClick();
    if (click) shoot(p, click.x, click.y, TUNING.shotPower);
  } else {
    input.takeClick();
  }
  if (input.wasPressed('Tab')) switchPlayer();
}

function stepPlay(dt) {
  state.timeLeft -= dt;
  if (state.timeLeft <= 0 && !state.suddenDeath) {
    if (state.score.home === state.score.away) {
      state.suddenDeath = true;
      state.timeLeft = 0;
    } else {
      endMatch();
      return;
    }
  }
  stepControlled(dt);
  for (const p of state.players) {
    if (p === state.controlled) continue;
    if (p.role === 'keeper') {
      stepKeeper(p, state.ball, dt);
    } else {
      const foes = p.team === 'home' ? state.away : state.home;
      const mates = p.team === 'home' ? state.home : state.away;
      const act = stepOutfielderAI(p, state.ball, mates, foes, dt, state.now);
      if (act && act.action === 'shoot') shoot(p, undefined, undefined, TUNING.shotPower * 0.9);
      if (act && act.action === 'pass') passBall(p);
    }
  }
  const result = stepBall(state.ball, dt, () => audio.bounce());
  if (result === 'home' || result === 'away') {
    onGoal(result);
    return;
  }
  ballPlayerContact(state.ball, state.players, state.now, (p) => {
    if (p.team === 'home') audio.kick(120);
  });
  // Keep the controlled player sensible: if the ball is loose and close, auto-switch.
  if (!state.ball.owner) {
    const outs = state.home.filter((p) => p.role === 'out');
    const nearest = outs.reduce((a, b) =>
      Math.hypot(a.x - state.ball.x, a.y - state.ball.y) <
      Math.hypot(b.x - state.ball.x, b.y - state.ball.y)
        ? a
        : b,
    );
    if (Math.hypot(nearest.x - state.ball.x, nearest.y - state.ball.y) < 60) {
      state.controlled = nearest;
    }
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  state.time += dt;
  state.now += dt;
  state.phaseT -= dt;

  if (state.phase === 'menu') {
    if (input.wasPressed('Enter') || input.takeClick()) startMatch();
  } else if (state.phase === 'countdown') {
    if (state.phaseT <= 0) {
      state.phase = 'play';
      audio.whistle(false);
    }
  } else if (state.phase === 'play') {
    stepPlay(dt);
  } else if (state.phase === 'goal') {
    if (state.phaseT <= 0) {
      if (
        state.score.home >= MATCH.winGoals ||
        state.score.away >= MATCH.winGoals ||
        (state.suddenDeath && state.lastGoal)
      ) {
        endMatch();
      } else {
        kickoffPositions(state.lastGoal);
        state.phase = 'countdown';
        state.phaseT = 1.6;
      }
    }
  } else if (state.phase === 'fulltime') {
    if (input.wasPressed('r') || input.wasPressed('Enter') || input.takeClick()) startMatch();
  }
  if (input.wasPressed('m')) audio.toggleMute();
  if (input.wasPressed('r') && state.phase === 'play') startMatch();

  drawWorld(ctx, state, state.time);
  input.endFrame();
  requestAnimationFrame(frame);
}

// Demo states for screenshots: real renders of the same game code.
if (demo === 'play') {
  startMatch();
  state.phase = 'play';
  state.timeLeft = 87;
  state.ball.owner = null;
  state.ball.x = 760;
  state.ball.y = 330;
  state.ball.vx = 240;
  state.ball.vy = 60;
} else if (demo === 'goal') {
  startMatch();
  state.phase = 'goal';
  state.phaseT = 5.0;
  state.score.home = 2;
  state.score.away = 1;
  state.lastGoal = 'home';
  state.timeLeft = 54;
  state.ball.x = 1200;
  state.ball.y = 360;
} else if (demo === 'fulltime') {
  startMatch();
  state.phase = 'fulltime';
  state.score.home = 3;
  state.score.away = 1;
  state.timeLeft = 0;
}
requestAnimationFrame(frame);
