// shots.js — deterministic staged scenes for ?shot=cover|launch|finish|over.
// Each shot resets the world to a fixed, honest state (no fake numbers:
// the cover's score, gear, speed and gap are the values the HUD shows),
// stages the particles, and freezes the frame for the screenshot.

import { SCREENS, startStaging } from './world.js';
import { rivalForRound } from './rivals.js';
import { spawnNitroFlames, spawnLaunchSmoke } from './particles.js';

function baseRace(world, round) {
  world.round = round;
  startStaging(world);
  world.screen = SCREENS.RACING;
  world.green = true;
  world.launched = true;
}

export function applyShot(world, particles, name) {
  if (name === 'cover') return shotCover(world, particles);
  if (name === 'launch') return shotLaunch(world, particles);
  if (name === 'finish') return shotFinish(world, particles);
  if (name === 'over') return shotOver(world, particles);
  return shotCover(world, particles);
}

// 1-cover: ROUND 7 vs VIPER VERA, 310 m, gear 4, 243 km/h, RPM 8600,
// PERFECT x3, NITRO BURNING, VERA +0.6 m HUNTING, score 1,650.
function shotCover(world, particles) {
  baseRace(world, 7);
  world.dist = 310;
  world.rivalDist = 310.6;
  world.speed = 67.5; // 243 km/h
  world.gear = 4;
  world.rpm = 8600;
  world.raceTime = 7.42;
  world.nitro = 62;
  world.nitroBurning = true;
  world.score = 1650;
  world.best = 1650;
  world.credits = 3;
  world.perfectStreak = 3;
  world.perfectTotal = 11;
  world.perfectAttempts = 12;
  world.topSpeedKmh = 243;
  world.bestReaction = 0.21;
  world.checklist = { holeshot: true, perfect4: false, win: false, top270: false, nitro: true };
  // THREAT panel: VERA is hunting (+0.6 m) while nitro burns — the live
  // threat is RIVAL CLOSING (live tip index 2), never "wait for green".
  world.tipIndex = 2;
  world.floaters = [
    { text: 'PERFECT ×3', sub: '+150', color: '#2eff5e', life: 1.6, max: 1.6 },
    { text: 'NITRO BURNING', sub: '×1.8 ACCEL', color: '#29d8ff', life: 1.6, max: 1.6 },
  ];
  world.photoOverride = 'racing';
  spawnNitroFlames(particles, true, false);
  return world;
}

// 2-launch: ROUND 1 vs ROOKIE RAY, green just lit, HOLESHOT 0.18 s +500,
// tyre smoke, gear 1, 31 km/h.
function shotLaunch(world, particles) {
  baseRace(world, 1);
  world.dist = 4;
  world.rivalDist = 3.4;
  world.speed = 8.6; // 31 km/h
  world.gear = 1;
  world.rpm = 4200;
  world.raceTime = 0.35;
  world.reaction = 0.18;
  world.bestReaction = 0.18;
  world.nitro = 100;
  world.score = 500;
  world.best = 500;
  world.credits = 3;
  world.checklist = { holeshot: true, perfect4: false, win: false, top270: false, nitro: false };
  // THREAT panel: just launched with tyre smoke everywhere — the live
  // threat is WHEELSPIN (live tip index 0), never "wait for green".
  world.tipIndex = 0;
  world.floaters = [{ text: 'HOLESHOT 0.18s', sub: '+500  ·  NITRO FULL', color: '#ffd34d', life: 1.6, max: 1.6 }];
  world.photoOverride = 'staging';
  spawnLaunchSmoke(particles, 14);
  return world;
}

// 3-finish: ROUND 12 vs GHOST KING, photo finish at 402 m, P1 by 0.04 s,
// WIN +2000, top speed 287 km/h, score 18,400.
function shotFinish(world, particles) {
  baseRace(world, 12);
  world.screen = SCREENS.ROUND_END;
  world.roundResult = 'win';
  world.dist = 402;
  world.rivalDist = 401.2;
  world.speed = 79.7; // 287 km/h
  world.gear = 5;
  world.rpm = 8300;
  world.raceTime = 9.94;
  world.finishPlayerTime = 9.94;
  world.finishRivalTime = 9.98;
  world.winMargin = 0.04;
  world.nitro = 18;
  world.nitroBurning = false;
  world.score = 18400;
  world.best = 18400;
  world.credits = 3;
  world.wins = 9;
  world.perfectStreak = 4;
  world.perfectTotal = 38;
  world.perfectAttempts = 41;
  world.topSpeedKmh = 287;
  world.bestReaction = 0.17;
  world.checklist = { holeshot: true, perfect4: true, win: true, top270: true, nitro: true };
  world.banner = { text: 'WIN', sub: '+2000  ·  PHOTO FINISH — P1 BY 0.04s', color: '#2eff5e', until: 9999 };
  world.photoOverride = 'finish';
  return world;
}

// 4-gameover: NIGHT CHAMPION, FINAL SCORE 18,400, wins 9/12,
// best reaction 0.17 s (honest — never 0.00 s), perfect 38/41,
// top speed 287 km/h, standings, PRESS R.
function shotOver(world, particles) {
  world.screen = SCREENS.GAME_OVER;
  world.round = 12;
  world.rival = rivalForRound(12);
  world.score = 18400;
  world.best = 18400;
  world.credits = 0;
  world.wins = 9;
  world.perfectTotal = 38;
  world.perfectAttempts = 41;
  world.bestReaction = 0.17;
  world.topSpeedKmh = 287;
  world.dist = 402;
  world.rivalDist = 401.2;
  world.photoOverride = 'night';
  return world;
}
