// config.js — every tunable number of NIGHTFALL DRAG in one place.
// A quarter-mile night drag: 402 m, 5 gears, 12 named rivals, 3 credits.

export const TRACK_LENGTH = 402; // metres, a quarter mile
export const START_CREDITS = 3;
export const MAX_ROUND = 12;

// Gears: speed window in m/s and base acceleration in m/s^2.
// Gear tops in km/h: 62 / 105 / 155 / 210 / 300.
export const GEARS = [
  { min: 0.0, max: 17.2, accel: 12.0 },
  { min: 17.2, max: 29.2, accel: 10.0 },
  { min: 29.2, max: 43.1, accel: 8.5 },
  { min: 43.1, max: 58.3, accel: 7.0 },
  { min: 58.3, max: 83.3, accel: 5.5 },
];

export const REDLINE_RPM = 9000;
export const PERFECT_MIN_RPM = 7400;
export const PERFECT_MAX_RPM = 8800;
export const GOOD_MIN_RPM = 6000;

// rpm inside a gear: 1500 at the gear floor, 9000 (redline) at its top.
export function rpmForSpeed(gearIndex, speedMs) {
  const g = GEARS[gearIndex];
  const f = Math.min(1, Math.max(0, (speedMs - g.min) / (g.max - g.min)));
  return Math.round(1500 + f * 7500);
}

export const NITRO_ACCEL_MULT = 1.8;
export const NITRO_TOP_MULT = 1.25;
export const NITRO_DRAIN_PER_SEC = 42;
export const NITRO_PERFECT_GAIN = 15;
export const NITRO_BURN_FROM_M = 280; // rival burns nitro from here when behind

// Christmas-tree timing (seconds between lamps).
export const TREE_STEP = 0.6;
export const TREE_JITTER = 0.3; // seeded, so the green is never on a metronome

// Launch rules.
export const FOUL_REACTION = 0.10; // faster than this after green = jumped the light
export const HOLESHOT_MIN = 0.15;
export const HOLESHOT_MAX = 0.30;
export const QUICK_LAUNCH_MAX = 0.15; // 0.10-0.15 s: quick, no bonus beyond points

export const SCORE = {
  HOLESHOT: 500,
  QUICK_LAUNCH: 100,
  PERFECT_SHIFT: 150,
  GOOD_SHIFT: 50,
  ROUND_WIN: 2000,
  TOP_SPEED: 300, // first time this round past 270 km/h
  NITRO_BURN: 200, // first nitro burn this round
};
export const TOP_SPEED_BONUS_KMH = 270;

// The twelve rivals. ET is the target elapsed time for 402 m; the AI is
// deterministic per round (reaction + shift rpm from the seed).
export const RIVALS = [
  { round: 1, name: 'ROOKIE RAY', num: '#21', car: 'hatch kuning', et: 14.8, react: 0.24, shiftRpm: 8100 },
  { round: 2, name: 'DIZZY DEE', num: '#33', car: 'sedan teal', et: 14.1, react: 0.23, shiftRpm: 8150 },
  { round: 3, name: 'TURBO TESS', num: '#44', car: 'coupe oranye', et: 13.5, react: 0.23, shiftRpm: 8200 },
  { round: 4, name: 'SMOKE SAM', num: '#55', car: 'pickup abu', et: 13.0, react: 0.22, shiftRpm: 8200 },
  { round: 5, name: 'NEON NIA', num: '#66', car: 'coupe pink', et: 12.55, react: 0.22, shiftRpm: 8250 },
  { round: 6, name: 'GRIP GUS', num: '#77', car: 'muscle hijau', et: 12.1, react: 0.21, shiftRpm: 8250 },
  { round: 7, name: 'VIPER VERA', num: '#88', car: 'roadster ungu', et: 11.7, react: 0.21, shiftRpm: 8300 },
  { round: 8, name: 'BOOST BEN', num: '#99', car: 'GT putih', et: 11.3, react: 0.2, shiftRpm: 8300 },
  { round: 9, name: 'FLAME FAY', num: '#12', car: 'dragster merah', et: 10.95, react: 0.2, shiftRpm: 8350 },
  { round: 10, name: 'APEX AL', num: '#18', car: 'supercar perak', et: 10.6, react: 0.19, shiftRpm: 8350 },
  { round: 11, name: 'STORM SUE', num: '#27', car: 'hypercar biru', et: 10.2, react: 0.19, shiftRpm: 8400 },
  { round: 12, name: 'GHOST KING', num: '#13', car: 'muscle hitam MIDNIGHT', et: 9.8, react: 0.18, shiftRpm: 8400 },
];

export const YOU = { name: 'YOU', num: '#07', car: 'coupe merah SCARLET' };

// HUD palette: near-black panels, amber lights, cyan nitro.
export const PALETTE = {
  panel: 'rgba(6, 8, 12, 0.82)',
  panelSoft: 'rgba(6, 8, 12, 0.62)',
  amber: '#ffb400',
  amberDim: '#7a5c00',
  green: '#2eff5e',
  red: '#ff3b30',
  cyan: '#29d8ff',
  white: '#f4f6f8',
  muted: '#aab4c0',
  gold: '#ffd34d',
};

export const TIPS = [
  { threat: 'RED LIGHT', counter: 'WAIT FOR GREEN' },
  { threat: 'WHEELSPIN', counter: 'FEATHER THE GAS' },
  { threat: 'REDLINE 9000', counter: 'SHIFT BEFORE THE LIMITER' },
  { threat: 'RIVAL CLOSING', counter: 'BURN NITRO — KEY N' },
  { threat: 'PERFECT WINDOW', counter: 'SHIFT AT 7400–8800 RPM' },
];
