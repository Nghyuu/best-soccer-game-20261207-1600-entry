// config.js — every tunable number for Kampung Cup Final lives here.
// One job: constants. No logic, no drawing, no sound.
export const CANVAS_W = 1280;
export const CANVAS_H = 720;

// Pitch rectangle (the top strip is the scoreboard, the crowd ring sits outside).
export const PITCH = { x: 70, y: 110, w: 1140, h: 540 };
export const GOAL_W = 26;          // goal mouth depth drawn outside the pitch
export const GOAL_H = 170;         // goal mouth height
export const GOAL_Y = PITCH.y + (PITCH.h - GOAL_H) / 2;

export const MATCH_SECONDS = 180;  // 3-minute match
export const TEAM_SIZE = 5;

export const TEAMS = {
  home: { key: 'home', name: 'GARUDA', short: 'GRD', color: '#d7263d', trim: '#ffffff', attackDir: 1 },
  away: { key: 'away', name: 'KOMODO', short: 'KMD', color: '#2563eb', trim: '#fde047', attackDir: -1 },
};

export const PLAYER_RADIUS = 15;
export const BALL_RADIUS = 9;

// Speeds are pixels per second.
export const SPEED = {
  walk: 210,
  sprint: 310,
  ai: 225,
  keeper: 260,
  ballFriction: 0.55,   // per-second velocity retention factor applied as exp decay
  ballMax: 950,
  passSpeed: 560,
  shotSpeed: 820,
};

export const STAMINA = {
  max: 100,
  sprintDrain: 26,   // per second while sprinting
  recover: 14,       // per second while not sprinting
  tiredAt: 25,       // below this, sprint is refused
};

export const SHOOT = {
  chargeRate: 1.6,   // power per second held
  minPower: 0.25,
  maxPower: 1,
  rise: 260,         // shot height velocity at full power
};

export const GOAL_CELEBRATION_MS = 2600;
export const KICKOFF_FREEZE_MS = 900;

// Formation spots (fractions of pitch width/height, from the team's own goal).
// Order per team: keeper, defender, defender, midfielder, forward.
export const FORMATION = [
  { fx: 0.06, fy: 0.50 },
  { fx: 0.28, fy: 0.28 },
  { fx: 0.28, fy: 0.72 },
  { fx: 0.52, fy: 0.50 },
  { fx: 0.72, fy: 0.50 },
];

export const PLAYER_NAMES = {
  home: ['Bima', 'Raka', 'Dimas', 'Fajar', 'Agus'],
  away: ['Sinta', 'Made', 'Putu', 'Kadek', 'Nyoman'],
};
