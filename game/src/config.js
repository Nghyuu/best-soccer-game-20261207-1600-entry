// config.js — every tuning constant and piece of geometry for Spot-Kick Duel.
// One job: hold the numbers so the other files never hard-code them.

// Canvas size (the game is drawn at exactly this resolution).
const GAME_W = 1280;
const GAME_H = 720;

// The goal mouth, seen from behind the penalty spot.
const GOAL = {
  left: 440,
  right: 840,
  crossbarY: 252,
  lineY: 430,
  postR: 7,
  // Back of the net, drawn slightly smaller and higher for depth.
  backLeft: 474,
  backRight: 806,
  backTopY: 232,
  backBottomY: 398
};

// Penalty spot and the shooter's starting place.
const SPOT = { x: 640, y: 560 };
const SHOOTER_SPOT = { x: 640, y: 660 };

// Where the stands end and the pitch begins.
const STANDS_BOTTOM = 168;
const PITCH_TOP = 168;

// Penalty-box markings painted on the pitch.
const BOX = { left: 300, right: 980, top: 430, bottom: 566 };
const ARC = { x: 640, y: 430, r: 118 };

// Match rules.
const ROUNDS_PER_MATCH = 5;
const SHOT_CLOCK_SECONDS = 10;
const POWER_MIN_GOOD = 55;
const POWER_MAX_GOOD = 85;
const POWER_TOO_HOT = 92;

// The two teams. Original names only; Garuda FC is the player's team.
const TEAMS = {
  you: {
    key: 'you',
    name: 'Garuda FC',
    short: 'GARUDA',
    shirt: '#d92027',
    shirtDark: '#a31218',
    shorts: '#ffffff',
    socks: '#d92027',
    skin: '#c98d5f'
  },
  opp: {
    key: 'opp',
    name: 'Komodo United',
    short: 'KOMODO',
    shirt: '#1c5fd6',
    shirtDark: '#123f8f',
    shorts: '#ffffff',
    socks: '#1c5fd6',
    skin: '#8a5a34'
  }
};

// Keeper reach in pixels when a dive is at full stretch.
const KEEPER_REACH_X = 88;
const KEEPER_REACH_Y = 72;
const KEEPER_SLOW_BALL_BONUS = 42;

// Crowd: how many dots, and how the stands are laid out.
const CROWD_ROWS = 5;
const CROWD_COLS = 46;
const CROWD_TOP = 26;
const CROWD_ROW_GAP = 26;
const CROWD_COL_GAP = 27;
const CROWD_LEFT = 26;

// Colours used across the render.
const COLORS = {
  sky: '#7ec8e3',
  standBase: '#274b63',
  standStep: '#1d3a4e',
  pitchLight: '#37a94b',
  pitchDark: '#2f9440',
  lineWhite: 'rgba(255,255,255,0.92)',
  netLine: 'rgba(255,255,255,0.55)',
  hudBg: 'rgba(8, 24, 16, 0.88)',
  hudText: '#ffffff',
  hudAccent: '#ffd23f',
  ballWhite: '#f8f8f8',
  ballPanel: '#222222'
};
