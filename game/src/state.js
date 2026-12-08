// state.js — one job: the match state machine.
// Phases: title -> aim -> power -> flight -> result -> keeperReady ->
// keeperFlight -> result -> (next round) ... -> over.
// A round is one kick each way. After 5 rounds a tie goes to sudden death.

const Match = {
  phase: 'title',
  round: 1,
  suddenDeath: false,
  youScore: 0,
  oppScore: 0,
  // kicks[i] = { you: 'goal'|'save'|'miss'|'post'|null, opp: ... } for round i.
  kicks: [],
  // Seconds left on the shot clock for the kick in progress.
  clock: SHOT_CLOCK_SECONDS,
  clockRunning: false,
  // Where the shooter is aiming (goal-mouth coordinates).
  aim: { x: 640, y: 330 },
  // Power meter 0..100 while the shooter winds up.
  power: 0,
  powerDir: 1,
  powerLocked: null,
  // The ball: position on screen, height above the ground (z), scale.
  ball: { x: SPOT.x, y: SPOT.y, z: 0, scale: 1, visible: true, trail: [] },
  // Flight progress 0..1 and its total duration in seconds.
  flightT: 0,
  flightDur: 0.5,
  flightFrom: { x: SPOT.x, y: SPOT.y },
  flightTo: { x: 640, y: 330 },
  // The goalkeeper: standing spot, dive target and dive progress.
  keeper: { x: 640, y: 405, diveX: 640, diveY: 380, diveT: 0, diving: false },
  // The AI shooter's target when the player is in goal.
  aiShot: { x: 640, y: 330 },
  aiWindup: 0,
  // Result of the kick that just finished, and who took it.
  outcome: null,
  outcomeSide: 'you',
  resultTimer: 0,
  // Crowd excitement 0..1; goals push it to 1, then it decays.
  cheer: 0,
  // Big centre-screen text (GOAL!, SAVED! ...) and its small subtitle.
  banner: '',
  bannerSub: '',
  bannerTimer: 0,
  // Winner once the match ends: 'you' or 'opp'.
  winner: null,
  // Staged screenshot mode: freeze time and render one fixed scene.
  frozen: false,
  frozenNow: 1200,

  reset: function () {
    this.phase = 'title';
    this.round = 1;
    this.suddenDeath = false;
    this.youScore = 0;
    this.oppScore = 0;
    this.kicks = [];
    this.clock = SHOT_CLOCK_SECONDS;
    this.clockRunning = false;
    this.aim = { x: 640, y: 330 };
    this.power = 0;
    this.powerDir = 1;
    this.powerLocked = null;
    this.ball = { x: SPOT.x, y: SPOT.y, z: 0, scale: 1, visible: true, trail: [] };
    this.flightT = 0;
    this.flightDur = 0.5;
    this.keeper = { x: 640, y: 405, diveX: 640, diveY: 380, diveT: 0, diving: false };
    this.aiShot = { x: 640, y: 330 };
    this.aiWindup = 0;
    this.outcome = null;
    this.outcomeSide = 'you';
    this.resultTimer = 0;
    this.cheer = 0;
    this.banner = '';
    this.bannerSub = '';
    this.bannerTimer = 0;
    this.winner = null;
    this.frozen = false;
  },

  startMatch: function () {
    this.reset();
    this.beginPlayerKick();
  },

  // Set up a fresh kick by the player.
  beginPlayerKick: function () {
    this.phase = 'aim';
    this.outcomeSide = 'you';
    this.outcome = null;
    this.clock = SHOT_CLOCK_SECONDS;
    this.clockRunning = true;
    this.aim = { x: 640, y: 330 };
    this.power = 0;
    this.powerDir = 1;
    this.powerLocked = null;
    this.ball = { x: SPOT.x, y: SPOT.y, z: 0, scale: 1, visible: true, trail: [] };
    this.flightT = 0;
    this.keeper = { x: 640, y: 405, diveX: 640, diveY: 380, diveT: 0, diving: false };
    this.banner = '';
    this.bannerSub = '';
  },

  // Set up a fresh kick by the AI, with the player in goal.
  beginKeeperKick: function () {
    this.phase = 'keeperReady';
    this.outcomeSide = 'opp';
    this.outcome = null;
    this.clock = SHOT_CLOCK_SECONDS;
    this.clockRunning = true;
    this.aiWindup = 1.5;
    this.ball = { x: SPOT.x, y: SPOT.y, z: 0, scale: 1, visible: true, trail: [] };
    this.flightT = 0;
    this.keeper = { x: 640, y: 405, diveX: 640, diveY: 380, diveT: 0, diving: false };
    this.aiShot = pickAiShotTarget();
    this.banner = '';
    this.bannerSub = '';
  },

  // The shot clock ran out: a scuffed kick for the shooter, a frozen
  // keeper for the goalkeeper.
  onClockTimeout: function () {
    if (this.phase === 'aim' || this.phase === 'power') {
      this.powerLocked = 18;
      launchPlayerShot(this, true);
    } else if (this.phase === 'keeperReady') {
      this.aiWindup = 0;
      launchAiShot(this);
    }
  },

  // Record a finished kick, update the score and the kick dots.
  recordKick: function (outcome, side) {
    this.outcome = outcome;
    this.outcomeSide = side;
    const idx = this.round - 1;
    while (this.kicks.length <= idx) this.kicks.push({ you: null, opp: null });
    this.kicks[idx][side] = outcome;
    if (outcome === 'goal') {
      if (side === 'you') this.youScore += 1;
      else this.oppScore += 1;
      this.cheer = 1;
    } else if (outcome === 'save') {
      this.cheer = 0.55;
    }
    this.phase = 'result';
    this.clockRunning = false;
    this.resultTimer = 1.6;
    this.banner = outcomeBanner(outcome, side);
    this.bannerSub = outcomeSubtitle(outcome, side);
    this.bannerTimer = 1.6;
  },

  // After the result banner, decide what happens next.
  advanceAfterResult: function () {
    if (this.outcomeSide === 'you') {
      this.beginKeeperKick();
      return;
    }
    // Both kicks of this round are done.
    if (this.round < ROUNDS_PER_MATCH) {
      this.round += 1;
      this.beginPlayerKick();
      return;
    }
    if (this.youScore !== this.oppScore) {
      this.endMatch();
      return;
    }
    // Tied after 5 rounds: sudden death, one kick each until it splits.
    this.suddenDeath = true;
    this.round += 1;
    this.beginPlayerKick();
  },

  endMatch: function () {
    this.phase = 'over';
    this.winner = this.youScore > this.oppScore ? 'you' : 'opp';
    this.clockRunning = false;
    this.cheer = 1;
    playWhistleSound();
  }
};

// Banner text for a finished kick.
function outcomeBanner(outcome, side) {
  if (outcome === 'goal') return side === 'you' ? 'GOAL!' : 'KOMODO SCORES';
  if (outcome === 'save') return side === 'you' ? 'SAVED!' : 'WHAT A SAVE!';
  if (outcome === 'post') return 'OFF THE POST!';
  return side === 'you' ? 'WIDE!' : 'WIDE — LET OFF!';
}

// Smaller line under the banner.
function outcomeSubtitle(outcome, side) {
  if (outcome === 'goal') return side === 'you' ? 'Top bins. The crowd is on its feet.' : 'Komodo finds the corner.';
  if (outcome === 'save') return side === 'you' ? 'The keeper read it all the way.' : 'You got a strong hand to it.';
  if (outcome === 'post') return 'Inches away — the woodwork says no.';
  return 'That one was never troubling the keeper.';
}

// Pick the AI shooter's target: usually a corner, sometimes central.
function pickAiShotTarget() {
  const corners = [
    { x: 478, y: 292 },
    { x: 802, y: 292 },
    { x: 486, y: 392 },
    { x: 794, y: 392 }
  ];
  if (randChance(0.72)) return randPick(corners);
  return {
    x: randRange(560, 720),
    y: randRange(300, 400)
  };
}
