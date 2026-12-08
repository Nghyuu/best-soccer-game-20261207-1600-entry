// physics.js — one job: how the ball flies and how a dive saves it.
// It launches shots, steps the flight animation, and decides goal / save /
// miss / post once the ball reaches the goal line.

const MAX_BALL_ARC = 70;

// The player shoots. Power shapes the ball: too soft and the keeper
// swallows it, too hot and the aim wobbles.
function launchPlayerShot(match, scuffed) {
  const power = scuffed ? 18 : (match.powerLocked || 50);
  let tx = match.aim.x;
  let ty = match.aim.y;
  if (scuffed) {
    tx += tx < 640 ? -110 : 110;
    ty -= 60;
  } else if (power > POWER_TOO_HOT) {
    tx += randRange(-46, 46);
    ty += randRange(-34, 34);
  }
  match.flightFrom = { x: SPOT.x, y: SPOT.y };
  match.flightTo = { x: tx, y: ty };
  match.flightT = 0;
  match.flightDur = Math.max(0.26, 0.62 - power * 0.0035);
  match.ball.trail = [];
  // The AI keeper reads the shot: usually the right side, sometimes not.
  const guessesRight = randChance(0.55);
  if (guessesRight) {
    match.keeper.diveX = clamp(tx + randRange(-34, 34), GOAL.left + 10, GOAL.right - 10);
    match.keeper.diveY = clamp(ty + randRange(-46, 46), GOAL.crossbarY + 12, GOAL.lineY - 8);
  } else {
    const wrongSide = tx < 640 ? 1 : -1;
    match.keeper.diveX = clamp(640 + wrongSide * randRange(130, 230), GOAL.left + 10, GOAL.right - 10);
    match.keeper.diveY = clamp(randRange(300, 400), GOAL.crossbarY + 12, GOAL.lineY - 8);
  }
  match.keeper.diving = true;
  match.keeper.diveT = 0;
  match.phase = 'flight';
  match.clockRunning = false;
  playKickSound(power);
}

// The AI shoots at the player, who is in goal. The dive goes where the
// player's mouse is at the moment of the strike.
function launchAiShot(match) {
  if (randChance(0.12)) {
    // Even the AI blazes one over the bar sometimes.
    match.aiShot = {
      x: randChance(0.5) ? GOAL.left - 26 : GOAL.right + 26,
      y: randRange(210, 250)
    };
  }
  match.flightFrom = { x: SPOT.x, y: SPOT.y };
  match.flightTo = { x: match.aiShot.x, y: match.aiShot.y };
  match.flightT = 0;
  match.flightDur = 0.5;
  match.ball.trail = [];
  match.keeper.diveX = clamp(Input.mouseX, GOAL.left + 10, GOAL.right - 10);
  match.keeper.diveY = clamp(Input.mouseY, GOAL.crossbarY + 12, GOAL.lineY - 8);
  match.keeper.diving = true;
  match.keeper.diveT = 0;
  match.phase = 'keeperFlight';
  match.clockRunning = false;
  playKickSound(70);
}

// Step the ball along its flight path. Returns the outcome ('goal',
// 'save', 'miss' or 'post') once the ball arrives, or null while flying.
function updateFlight(match, dt) {
  match.flightT += dt / match.flightDur;
  const t = clamp(match.flightT, 0, 1);
  const e = easeOut(t);
  const from = match.flightFrom;
  const to = match.flightTo;
  match.ball.x = from.x + (to.x - from.x) * e;
  match.ball.y = from.y + (to.y - from.y) * e;
  // The ball rises on its way in, higher for higher targets.
  const lift = (GOAL.lineY - to.y) / (GOAL.lineY - GOAL.crossbarY);
  match.ball.z = Math.sin(Math.PI * t) * (25 + lift * MAX_BALL_ARC);
  match.ball.scale = 1 - 0.38 * e;
  // Keep a short fading trail behind the ball.
  match.ball.trail.push({ x: match.ball.x, y: match.ball.y - match.ball.z, s: match.ball.scale });
  if (match.ball.trail.length > 7) match.ball.trail.shift();
  // The keeper dives on the same clock as the ball.
  updateKeeperDive(match, dt);
  if (match.flightT < 1) return null;
  return resolveFlight(match);
}

// Move the keeper from his line towards his dive target.
function updateKeeperDive(match, dt) {
  if (!match.keeper.diving) return;
  match.keeper.diveT = clamp(match.keeper.diveT + dt / match.flightDur, 0, 1);
  const e = easeOut(match.keeper.diveT);
  match.keeper.x = 640 + (match.keeper.diveX - 640) * e;
  match.keeper.y = 405 + (match.keeper.diveY - 405) * e;
}

// Decide the outcome once the ball reaches the goal line.
function resolveFlight(match) {
  const to = match.flightTo;
  const isAiShot = match.phase === 'keeperFlight';
  // Wide of a post, or over the bar: no save can rescue it.
  if (to.x < GOAL.left + 3 || to.x > GOAL.right - 3) return 'miss';
  if (to.y < GOAL.crossbarY + 3) return 'miss';
  // Inches from the woodwork: sometimes the post says no.
  const nearPost =
    Math.min(Math.abs(to.x - GOAL.left), Math.abs(to.x - GOAL.right)) < 14 ||
    Math.abs(to.y - GOAL.crossbarY) < 12;
  if (nearPost && randChance(0.3)) return 'post';
  // The keeper's gloves: close enough to the ball, at the right height.
  const reachX = KEEPER_REACH_X + (isAiShot ? 0 : slowBallBonus(match));
  const dx = Math.abs(match.keeper.diveX - to.x);
  const dy = Math.abs(match.keeper.diveY - to.y);
  if (dx < reachX && dy < KEEPER_REACH_Y) return 'save';
  return 'goal';
}

// A soft shot is easy pickings for the keeper.
function slowBallBonus(match) {
  const power = match.powerLocked || 50;
  return power < 35 ? KEEPER_SLOW_BALL_BONUS : 0;
}

// While the player keeps goal, the keeper shuffles along his line after
// the mouse (or the arrow keys).
function updateKeeperPosition(match, dt) {
  const step = 520 * dt;
  const delta = Input.arrowDelta(step);
  let targetX = match.keeper.x + delta.dx;
  if (Input.mouseInside) targetX = Input.mouseX;
  match.keeper.x = clamp(targetX, GOAL.left + 16, GOAL.right - 16);
  match.keeper.y = 405;
}
