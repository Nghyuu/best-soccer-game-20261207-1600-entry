// Match state for Beach Volley Soccer: the phases of a game, the score,
// the clock, and what happens when the ball crosses the line.
// The phases are: title -> kickoff -> play -> goal -> kickoff ... ->
// fulltime. First to the target, or most goals at 0:00, wins.

import { MATCH, PITCH } from './config.js';
import { makeBall, makePlayer, stepBall, stepPlayer, collidePlayerBall, kickBall, jumpPlayer, steerPlayer } from './physics.js';
import { updateChaser, updateKeeper, updateTeammate } from './ai.js';
import { moveVector } from './input.js';
import { sfx, setCrowdLevel } from './audio.js';

export function createMatch() {
  const state = {
    phase: 'title',
    phaseT: 0,
    score: { home: 0, away: 0 },
    clock: MATCH.durationSec,
    ball: makeBall(),
    players: [],
    crowdExcite: 0.25,
    goalScorer: null,
    winner: null,
    goalFlash: 0,
  };
  resetPositions(state);
  return state;
}

function resetPositions(state) {
  const ball = state.ball;
  ball.x = 640;
  ball.y = 377;
  ball.z = 0;
  ball.vx = 0;
  ball.vy = 0;
  ball.vz = 0;
  state.players = [
    makePlayer('home', 'you', 500, 377),
    makePlayer('home', 'mate', 480, 520),
    makePlayer('away', 'chaser', 780, 377),
    makePlayer('away', 'keeper', 1120, 377),
  ];
}

export function startMatch(state) {
  state.score.home = 0;
  state.score.away = 0;
  state.clock = MATCH.durationSec;
  state.winner = null;
  state.goalScorer = null;
  state.crowdExcite = 0.35;
  resetPositions(state);
  state.phase = 'kickoff';
  state.phaseT = 0;
  sfx.whistle(false);
}

function toKickoff(state) {
  resetPositions(state);
  state.phase = 'kickoff';
  state.phaseT = 0;
}

function endMatch(state) {
  state.phase = 'fulltime';
  state.phaseT = 0;
  if (state.score.home > state.score.away) state.winner = 'home';
  else if (state.score.away > state.score.home) state.winner = 'away';
  else state.winner = 'draw';
  state.crowdExcite = 0.9;
  sfx.whistle(true);
}

function onGoal(state, team) {
  state.score[team] += 1;
  state.goalScorer = team;
  state.phase = 'goal';
  state.phaseT = 0;
  state.goalFlash = 1;
  state.crowdExcite = 1;
  sfx.goalCheer();
  // The ball stays in the net for the celebration shot.
  state.ball.vx = 0;
  state.ball.vy = 0;
  state.ball.vz = 0;
}

function matchOver(state) {
  return state.score.home >= MATCH.targetGoals ||
    state.score.away >= MATCH.targetGoals ||
    state.clock <= 0;
}

// One frame of the match. Input edge flags are consumed by main.js after
// this call, so a single press never fires twice.
export function updateMatch(state, input, dt) {
  state.phaseT += dt;
  state.goalFlash = Math.max(0, state.goalFlash - dt * 0.8);
  state.crowdExcite += (0.25 - state.crowdExcite) * dt * 0.4;
  setCrowdLevel(state.crowdExcite * 0.6);

  if (input.restartPressed) {
    startMatch(state);
    return;
  }

  if (state.phase === 'title') {
    idlePlayers(state, dt);
    if (input.startPressed || input.shootPressed) startMatch(state);
    return;
  }

  if (state.phase === 'kickoff') {
    idlePlayers(state, dt);
    if (state.phaseT >= MATCH.kickoffSec) {
      state.phase = 'play';
      state.phaseT = 0;
      sfx.whistle(false);
    }
    return;
  }

  if (state.phase === 'goal') {
    // Players jog toward the scorer's celebration; the ball rests in the net.
    celebratePlayers(state, dt);
    stepBall(state.ball, dt);
    if (state.phaseT >= MATCH.goalCelebrationSec) {
      if (matchOver(state)) endMatch(state);
      else toKickoff(state);
    }
    return;
  }

  if (state.phase === 'fulltime') {
    idlePlayers(state, dt);
    if (input.startPressed || input.shootPressed) startMatch(state);
    return;
  }

  // --- play phase ---
  state.clock = Math.max(0, state.clock - dt);
  if (state.clock <= 0) {
    endMatch(state);
    return;
  }

  const you = state.players[0];
  const mate = state.players[1];
  const chaser = state.players[2];
  const keeper = state.players[3];

  // You: WASD/arrows to run, Shift to sprint, Space to jump, click/J to shoot.
  const move = moveVector(input);
  steerPlayer(you, move.x, move.y, input.keys.has('sprint'), dt);
  if (input.jumpPressed) {
    if (jumpPlayer(you)) sfx.bounce();
  }
  if (input.shootPressed) {
    const kicked = kickBall(you, state.ball, input.mouseX, input.mouseY);
    if (kicked) {
      if (you.z > 12) sfx.volley();
      else sfx.kick();
    }
  }

  updateTeammate(mate, state.ball, you, state, dt);
  updateChaser(chaser, state.ball, state, dt);
  updateKeeper(keeper, state.ball, state, dt);

  for (const player of state.players) {
    stepPlayer(player, dt);
    collidePlayerBall(player, state.ball);
  }
  const goal = stepBall(state.ball, dt);
  if (goal === 'home' || goal === 'away') onGoal(state, goal);
}

// Gentle idle drift so the title and kickoff screens feel alive.
function idlePlayers(state, dt) {
  for (const player of state.players) {
    player.vx *= 0.9;
    player.vy *= 0.9;
    stepPlayer(player, dt);
  }
  stepBall(state.ball, dt);
}

// During a goal celebration the scorer's team runs toward the scorer.
function celebratePlayers(state, dt) {
  const scorer = state.goalScorer === 'home' ? state.players[0] : state.players[2];
  for (const player of state.players) {
    if (player.team === state.goalScorer) {
      const dx = scorer.x - player.x;
      const dy = scorer.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 40) steerPlayer(player, dx / dist, dy / dist, false, dt);
      else steerPlayer(player, 0, 0, false, dt);
      if (player.onGround && Math.random() < dt * 1.5) jumpPlayer(player);
    } else {
      steerPlayer(player, 0, 0, false, dt);
    }
    stepPlayer(player, dt);
  }
}

export { PITCH };
