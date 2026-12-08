// Beach Volley Soccer — shared constants for the whole game.
// Every number that tunes how the match feels lives here so the other
// modules can stay small and single-purpose.

export const VIEW = { width: 1280, height: 720 };

// The sand pitch: a rectangle with the goals on the left and right ends.
export const PITCH = {
  left: 96,
  right: 1184,
  top: 118,
  bottom: 636,
  // Goal mouth: the vertical gap in the middle of each end line.
  mouthTop: 312,
  mouthBottom: 408,
  // A goal only counts while the ball is below this height.
  crossbarZ: 64,
};

// Match rules: first to this many goals, or most goals when the clock ends.
export const MATCH = {
  durationSec: 180,
  targetGoals: 5,
  kickoffSec: 1.4,
  goalCelebrationSec: 3.0,
};

// Colours. Two readable kits on sand, plus the sea and the crowd stands.
export const COLORS = {
  sandA: '#e9c979',
  sandB: '#dfc06a',
  sandLine: '#fff3cf',
  sea: '#1f9aa8',
  seaDeep: '#157f8f',
  sky: '#bfe8e2',
  home: '#0e9aa7',
  homeLight: '#3fc6b8',
  away: '#e4572e',
  awayLight: '#f07f56',
  ball: '#ffffff',
  ballShadow: 'rgba(60, 35, 0, 0.35)',
  ink: '#20303a',
  white: '#ffffff',
  gold: '#ffc53d',
};

// Physics tuning for the ball and the players.
export const PHYSICS = {
  gravityZ: 1500,
  ballBounce: 0.42,
  ballGroundFriction: 1.6,
  ballAirDrag: 0.08,
  ballRadius: 11,
  playerRadius: 16,
  playerSpeed: 265,
  playerSprint: 345,
  playerAccel: 2400,
  jumpVelocity: 520,
  kickPower: 560,
  kickLift: 300,
  volleyPower: 720,
  volleyLift: 380,
  staminaDrain: 32,
  staminaRegen: 16,
};

export const TEAM_NAMES = { home: 'SAND STARS', away: 'CORAL KINGS' };
