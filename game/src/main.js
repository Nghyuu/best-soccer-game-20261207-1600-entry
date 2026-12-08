// main.js — one job: the game loop and the wiring.
// It owns the clock, the phase updates and the input routing; the rules
// live in state.js and physics.js, the drawing in render.js.

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

Input.attach(canvas);
const staged = applyShotParam();

let lastNow = performance.now();

function frame(nowMs) {
  requestAnimationFrame(frame);
  if (Match.frozen) {
    drawScene(ctx, Match.frozenNow);
    return;
  }
  const dt = Math.min(0.05, (nowMs - lastNow) / 1000);
  lastNow = nowMs;
  update(dt);
  drawScene(ctx, nowMs);
}

function update(dt) {
  const clicked = Input.consumeClick();
  const space = Input.consumeSpace();
  const enter = Input.consumeEnter();
  const restart = Input.consumeRestart();

  if (restart && Match.phase !== 'title') {
    Match.startMatch();
    return;
  }

  // The shot clock only runs while a kick is being lined up.
  if (Match.clockRunning) {
    Match.clock -= dt;
    if (Match.clock <= 0) {
      Match.clock = 0;
      Match.onClockTimeout();
    }
  }
  if (Match.cheer > 0) Match.cheer = Math.max(0, Match.cheer - dt * 0.3);
  if (Match.bannerTimer > 0) Match.bannerTimer -= dt;

  switch (Match.phase) {
    case 'title':
      if (clicked || enter || space) Match.startMatch();
      break;

    case 'aim': {
      // Aim follows the mouse, nudged by the arrow keys.
      if (Input.mouseInside) {
        Match.aim.x = clamp(Input.mouseX, GOAL.left - 70, GOAL.right + 70);
        Match.aim.y = clamp(Input.mouseY, GOAL.crossbarY - 60, GOAL.lineY + 20);
      }
      const d = Input.arrowDelta(280 * dt);
      Match.aim.x = clamp(Match.aim.x + d.dx, GOAL.left - 70, GOAL.right + 70);
      Match.aim.y = clamp(Match.aim.y + d.dy, GOAL.crossbarY - 60, GOAL.lineY + 20);
      if (clicked || space) {
        Match.phase = 'power';
        Match.power = 0;
        Match.powerDir = 1;
      }
      break;
    }

    case 'power': {
      Match.power += Match.powerDir * 150 * dt;
      if (Match.power >= 100) {
        Match.power = 100;
        Match.powerDir = -1;
      } else if (Match.power <= 0) {
        Match.power = 0;
        Match.powerDir = 1;
      }
      if (clicked || space) {
        Match.powerLocked = Math.round(Match.power);
        launchPlayerShot(Match, false);
      }
      break;
    }

    case 'flight': {
      const outcome = updateFlight(Match, dt);
      if (outcome) {
        Match.recordKick(outcome, 'you');
        if (outcome === 'goal') playCheerSound();
      }
      break;
    }

    case 'result':
      Match.resultTimer -= dt;
      if (Match.resultTimer <= 0) Match.advanceAfterResult();
      break;

    case 'keeperReady':
      updateKeeperPosition(Match, dt);
      Match.aiWindup -= dt;
      if (Match.aiWindup <= 0) launchAiShot(Match);
      break;

    case 'keeperFlight': {
      const outcome = updateFlight(Match, dt);
      if (outcome) {
        Match.recordKick(outcome, 'opp');
        if (outcome === 'goal') playCheerSound();
      }
      break;
    }

    case 'over':
      if (clicked || enter || space) Match.startMatch();
      break;
  }
}

// Expose the match for the play-test driver and the console.
window.SpotKickDuel = { Match: Match, Input: Input };

requestAnimationFrame(frame);
