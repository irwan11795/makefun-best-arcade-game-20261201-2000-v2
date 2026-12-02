// rivals.js — the deterministic rival AI. Each rival runs a fixed profile
// derived from its target ET: a reaction delay, then a constant-acceleration
// phase up to a cruise speed that lands exactly on 402 m at ET seconds.
// Nitro is a visual: a rival burns it from 280 m when it is behind.

import { RIVALS, TRACK_LENGTH, NITRO_BURN_FROM_M } from './config.js';

// Solve the cruise speed vmax for: react delay, accelerate at ACCEL to
// vmax, then cruise, covering TRACK_LENGTH in exactly et seconds.
const RIVAL_ACCEL = 12; // m/s^2

export function rivalCruiseSpeed(et, react) {
  const t = et - react;
  const disc = t * t - (2 * TRACK_LENGTH) / RIVAL_ACCEL;
  const root = Math.sqrt(Math.max(0.01, disc));
  return RIVAL_ACCEL * (t - root);
}

export function rivalForRound(round) {
  return RIVALS[Math.min(RIVALS.length, Math.max(1, round)) - 1];
}

// Distance (m) the rival has covered t seconds after the green light.
export function rivalDistance(rival, t) {
  if (t <= rival.react) return 0;
  const tau = t - rival.react;
  const vmax = rivalCruiseSpeed(rival.et, rival.react);
  const tAcc = vmax / RIVAL_ACCEL;
  if (tau <= tAcc) return 0.5 * RIVAL_ACCEL * tau * tau;
  return 0.5 * RIVAL_ACCEL * tAcc * tAcc + vmax * (tau - tAcc);
}

// Time (s after green) the rival needs for the full quarter mile: its ET
// by construction, plus its reaction is already inside the profile.
export function rivalFinishTime(rival) {
  return rival.et;
}

export function rivalBurningNitro(rival, rivalDist, playerDist) {
  return rivalDist >= NITRO_BURN_FROM_M && rivalDist < playerDist;
}

// One-line read of what the rival is about to do, for the right-hand panel.
export function rivalIntent(rival, rivalDist, playerDist, raceTime) {
  if (raceTime < rival.react) return 'WAITING ON THE TREE';
  if (rivalDist < playerDist) {
    if (rivalDist >= NITRO_BURN_FROM_M) return 'BURNING NITRO — CHASING YOU';
    return `WILL BURN NITRO AT ${NITRO_BURN_FROM_M} m`;
  }
  if (rivalDist > playerDist + 20) return 'PULLING AWAY — CATCH UP';
  return 'NOSE TO NOSE — HUNTING YOU';
}

export function rivalStatus(rivalDist, playerDist) {
  const gap = rivalDist - playerDist;
  if (gap > 0.5) return { label: 'HUNTING', gap };
  if (gap < -0.5) return { label: 'FADING', gap };
  return { label: 'NOSE TO NOSE', gap };
}
