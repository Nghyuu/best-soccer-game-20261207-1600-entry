// Beach Volley Soccer — entry point.
// Wires the canvas, the input, the match state and the renderer together
// and runs the frame loop. A ?scene= query (kickoff, volley, goal,
// fulltime) poses one frozen moment of the game for a screenshot; with no
// query the game plays normally from the title screen.

import { VIEW, PITCH } from './config.js';
import { createInput } from './input.js';
import { createMatch, updateMatch, startMatch } from './match.js';
import { render } from './render.js';
import { unlockAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const input = createInput(canvas);
const state = createMatch();

// Debug handle for automated play-testing only: the game never reads it.
window.__beach = { state, input };

let lastTime = performance.now();
let demoFrozen = false;

function poseScene(name) {
  demoFrozen = true;
  const ball = state.ball;
  if (name === 'kickoff') {
    // Title screen over the full pitch — the game's opening shot.
    state.phase = 'title';
    state.phaseT = 0;
    return;
  }
  if (name === 'volley') {
    // Mid-play: you are airborne beside a rising ball, about to volley at
    // the Coral Kings' goal while the keeper rushes out.
    startMatch(state);
    state.phase = 'play';
    state.phaseT = 42;
    state.clock = 96;
    state.score.home = 1;
    state.score.away = 1;
    ball.x = 1010;
    ball.y = 330;
    ball.z = 95;
    ball.vx = 160;
    ball.vy = -30;
    ball.vz = -120;
    const you = state.players[0];
    you.x = 960;
    you.y = 350;
    you.z = 55;
    you.vz = 60;
    you.stamina = 62;
    const mate = state.players[1];
    mate.x = 880;
    mate.y = 500;
    const chaser = state.players[2];
    chaser.x = 760;
    chaser.y = 300;
    const keeper = state.players[3];
    keeper.x = 1100;
    keeper.y = 330;
    state.crowdExcite = 0.55;
    return;
  }
  if (name === 'goal') {
    // The celebration: the ball is in the net, the scoreboard shows your
    // goal, and the crowd is on its feet.
    startMatch(state);
    state.phase = 'goal';
    state.phaseT = 1.2;
    state.score.home = 2;
    state.score.away = 1;
    state.clock = 74;
    state.goalScorer = 'home';
    state.crowdExcite = 1;
    ball.x = PITCH.right + 6;
    ball.y = 360;
    ball.z = 0;
    const you = state.players[0];
    you.x = 1060;
    you.y = 360;
    you.z = 40;
    const mate = state.players[1];
    mate.x = 1010;
    mate.y = 420;
    const chaser = state.players[2];
    chaser.x = 700;
    chaser.y = 300;
    const keeper = state.players[3];
    keeper.x = 1150;
    keeper.y = 400;
    return;
  }
  if (name === 'fulltime') {
    // The winner's screen after a 5–3 cup final.
    startMatch(state);
    state.phase = 'fulltime';
    state.phaseT = 1.5;
    state.score.home = 5;
    state.score.away = 3;
    state.clock = 0;
    state.winner = 'home';
    state.crowdExcite = 0.9;
    ball.x = 640;
    ball.y = 377;
    ball.z = 0;
    return;
  }
}

const scene = new URLSearchParams(window.location.search).get('scene');
if (scene) poseScene(scene);

window.addEventListener('pointerdown', unlockAudio, { once: true });
window.addEventListener('keydown', unlockAudio, { once: true });

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  if (!demoFrozen) {
    updateMatch(state, input, dt);
    input.consumeEdges();
  }
  render(ctx, state, now / 1000);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
