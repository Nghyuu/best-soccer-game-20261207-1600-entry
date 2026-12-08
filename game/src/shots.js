// shots.js — one job: deterministic staged scenes for screenshots.
// ?shot=<name>&seed=1 jumps straight to a frozen frame of the game:
//   aim    — the shooter lining up a top-corner strike
//   flight — the ball screaming towards the top corner, keeper wrong-footed
//   save   — the keeper at full stretch, ball in his gloves
//   goal   — the ball in the net, crowd on its feet, GOAL! on the board
// Time is frozen at a fixed instant, so every capture is identical.

const SHOT_SCENES = {
  aim: stageAim,
  flight: stageFlight,
  save: stageSave,
  goal: stageGoal
};

function applyShotParam() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot || !SHOT_SCENES[shot]) return false;
  const seed = parseInt(params.get('seed') || '1', 10) || 1;
  rng = makeRng(seed);
  Match.reset();
  SHOT_SCENES[shot]();
  // Freeze AFTER the scene runs: startMatch() resets the match, which
  // would clear a frozen flag set any earlier.
  Match.frozen = true;
  Match.frozenNow = 1200;
  Match.clockRunning = false;
  return true;
}

function stageAim() {
  Match.startMatch();
  Match.clock = 8.2;
  Match.aim = { x: 500, y: 296 };
  Match.cheer = 0;
}

function stageFlight() {
  Match.startMatch();
  Match.clock = 6.4;
  Match.aim = { x: 772, y: 292 };
  Match.powerLocked = 78;
  launchPlayerShot(Match, false);
  // Step the flight to halfway, ball high on its arc over the box.
  updateFlight(Match, Match.flightDur * 0.5);
  Match.cheer = 0.15;
}

function stageSave() {
  Match.round = 2;
  Match.youScore = 1;
  Match.oppScore = 0;
  Match.kicks = [{ you: 'goal', opp: null }];
  Match.phase = 'result';
  Match.outcome = 'save';
  Match.outcomeSide = 'opp';
  Match.banner = 'WHAT A SAVE!';
  Match.bannerSub = 'You got a strong hand to it.';
  Match.bannerTimer = 1.6;
  Match.resultTimer = 1.6;
  Match.clock = 7.5;
  Match.cheer = 0.55;
  Match.keeper = { x: 798, y: 322, diveX: 798, diveY: 322, diveT: 1, diving: true };
  Match.ball = { x: 786, y: 330, z: 0, scale: 0.68, visible: true, trail: [] };
}

function stageGoal() {
  Match.round = 1;
  Match.youScore = 1;
  Match.oppScore = 0;
  Match.kicks = [{ you: 'goal', opp: null }];
  Match.phase = 'result';
  Match.outcome = 'goal';
  Match.outcomeSide = 'you';
  Match.banner = 'GOAL!';
  Match.bannerSub = 'Top bins. The crowd is on its feet.';
  Match.bannerTimer = 1.6;
  Match.resultTimer = 1.6;
  Match.clock = 9.1;
  Match.cheer = 1;
  // Keeper sold the wrong way; the ball is buried in the top corner.
  Match.keeper = { x: 786, y: 392, diveX: 786, diveY: 392, diveT: 1, diving: true };
  Match.ball = {
    x: 502,
    y: 300,
    z: 0,
    scale: 0.62,
    visible: true,
    trail: [
      { x: 560, y: 340, s: 0.7 },
      { x: 600, y: 380, s: 0.78 },
      { x: 630, y: 440, s: 0.86 }
    ]
  };
}
