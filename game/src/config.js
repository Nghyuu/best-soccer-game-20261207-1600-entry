// Alley Cup: 3v3 Street Soccer — tuning and pitch constants.
// One clear job: every number the rest of the game reads lives here.
export const VIEW_W = 1280;
export const VIEW_H = 720;

export const PITCH = {
  left: 70,
  right: 1210,
  top: 110,
  bottom: 640,
  goalTop: 300,
  goalBottom: 420,
  goalDepth: 26,
};

export const MATCH = {
  durationSec: 120,
  winGoals: 3,
};

export const TUNING = {
  playerRadius: 15,
  ballRadius: 11,
  walkSpeed: 235,
  sprintSpeed: 330,
  sprintDrain: 34,
  staminaRegen: 22,
  kickPower: 560,
  passPower: 420,
  shotPower: 780,
  ballFriction: 0.92,
  ballStop: 6,
  tackleRange: 30,
  tackleCooldown: 0.9,
  stealChance: 0.55,
  keeperSpeed: 210,
  aiReaction: 0.12,
};

export const TEAMS = {
  home: {
    name: 'ALLEY FOXES',
    short: 'FOX',
    shirt: '#ff7a1a',
    shorts: '#1c2733',
    skin: ['#f2c79b', '#c98d5f', '#8a5a33'],
    keeperShirt: '#ffd23f',
  },
  away: {
    name: 'DOCK RATS',
    short: 'RAT',
    shirt: '#17b8a6',
    shorts: '#20242b',
    skin: ['#e8b98a', '#a9713f', '#6f4423'],
    keeperShirt: '#ff4d6d',
  },
};

export const CONTROLS = [
  ['W A S D / Arrows', 'Move'],
  ['Shift', 'Sprint (stamina)'],
  ['Tab', 'Switch player'],
  ['Z', 'Pass to teammate'],
  ['Space', 'Shoot at goal'],
  ['Mouse click', 'Shoot toward click'],
  ['Enter', 'Start / kick off'],
  ['R', 'Rematch at full time'],
];
