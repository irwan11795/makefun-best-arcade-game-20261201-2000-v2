// world.js — the rules and the state: staging tree, launch timing,
// gears, nitro, distance, score, credits, rounds and game over.
// Pure logic: no DOM, no canvas, no audio here — main.js wires those in.

import {
  TRACK_LENGTH,
  START_CREDITS,
  MAX_ROUND,
  GEARS,
  REDLINE_RPM,
  PERFECT_MIN_RPM,
  PERFECT_MAX_RPM,
  GOOD_MIN_RPM,
  NITRO_ACCEL_MULT,
  NITRO_TOP_MULT,
  NITRO_DRAIN_PER_SEC,
  NITRO_PERFECT_GAIN,
  FOUL_REACTION,
  HOLESHOT_MIN,
  HOLESHOT_MAX,
  SCORE,
  TOP_SPEED_BONUS_KMH,
  TREE_STEP,
  TREE_JITTER,
  rpmForSpeed,
} from './config.js';
import { mulberry32, range } from './random.js';
import { rivalForRound, rivalDistance, rivalFinishTime } from './rivals.js';

export const SCREENS = {
  TITLE: 'title',
  STAGING: 'staging',
  RACING: 'racing',
  ROUND_END: 'roundEnd',
  GAME_OVER: 'gameover',
};

export function createWorld(seed) {
  const rng = mulberry32(seed || 1);
  const world = {
    seed: seed || 1,
    rng,
    screen: SCREENS.TITLE,
    paused: false,
    round: 1,
    rival: rivalForRound(1),
    score: 0,
    best: 0,
    credits: START_CREDITS,
    wins: 0,
    // race state
    tree: 0, // ambers lit 0..3
    green: false,
    greenAt: 0,
    treeJitter: 0,
    stageTime: 0,
    raceTime: 0,
    launched: false,
    reaction: null,
    foul: false,
    speed: 0, // m/s
    gear: 1,
    rpm: 1500,
    nitro: 0,
    nitroBurning: false,
    nitroKeyHeld: false,
    dist: 0,
    rivalDist: 0,
    topSpeedKmh: 0,
    perfectStreak: 0,
    perfectTotal: 0,
    perfectAttempts: 0,
    bestReaction: null,
    roundResult: null, // 'win' | 'lose' | 'foul'
    roundEndAt: 0,
    winMargin: 0,
    finishPlayerTime: 0,
    finishRivalTime: 0,
    checklist: freshChecklist(),
    roundScored: { topSpeed: false, nitro: false },
    floaters: [], // {text, sub, x, y, life, color} — render consumes
    shake: 0,
    banner: null, // {text, sub, color, until}
    tipIndex: 0,
    time: 0,
    events: [], // plain log for tests: {type, ...}
  };
  return world;
}

function freshChecklist() {
  return { holeshot: false, perfect4: false, win: false, top270: false, nitro: false };
}

export function kmh(world) {
  return world.speed * 3.6;
}

export function gapMeters(world) {
  return world.rivalDist - world.dist;
}

function addFloater(world, text, sub, color) {
  world.floaters.push({ text, sub: sub || '', color: color || '#ffd34d', life: 1.6, max: 1.6 });
  if (world.floaters.length > 6) world.floaters.shift();
}

function addScore(world, points, floaterText, color) {
  world.score += points;
  if (world.score > world.best) world.best = world.score;
  if (floaterText) addFloater(world, floaterText, `+${points}`, color);
}

export function startStaging(world) {
  world.screen = SCREENS.STAGING;
  world.tree = 0;
  world.green = false;
  world.stageTime = 0;
  world.treeJitter = range(world.rng, 0, TREE_JITTER);
  world.raceTime = 0;
  world.launched = false;
  world.reaction = null;
  world.foul = false;
  world.speed = 0;
  world.gear = 1;
  world.rpm = 1500;
  world.nitro = 0;
  world.nitroBurning = false;
  world.dist = 0;
  world.rivalDist = 0;
  world.topSpeedKmh = 0;
  world.perfectStreak = 0;
  world.roundResult = null;
  world.checklist = freshChecklist();
  world.roundScored = { topSpeed: false, nitro: false };
  world.floaters = [];
  world.banner = null;
  world.rival = rivalForRound(world.round);
  world.events.push({ type: 'staging', round: world.round });
}

export function startRace(world) {
  // From the title screen: fresh night, round 1.
  world.score = 0;
  world.credits = START_CREDITS;
  world.wins = 0;
  world.round = 1;
  world.bestReaction = null;
  world.perfectTotal = 0;
  world.perfectAttempts = 0;
  startStaging(world);
}

function endRound(world, result, margin) {
  world.roundResult = result;
  world.screen = SCREENS.ROUND_END;
  world.roundEndAt = world.time;
  world.winMargin = margin;
  if (result === 'win') {
    world.wins += 1;
    world.checklist.win = true;
    addScore(world, SCORE.ROUND_WIN); // banner below carries the message; no duplicate floater
    world.banner = { text: 'WIN', sub: `+${SCORE.ROUND_WIN}  ·  ROUND ${world.round} CLEAR`, color: '#2eff5e', until: world.time + 2.2 };
    world.events.push({ type: 'round-win', round: world.round, margin });
  } else {
    world.credits -= 1;
    world.banner = {
      text: result === 'foul' ? 'RED LIGHT — FOUL' : 'ROUND LOST',
      sub: result === 'foul' ? 'YOU JUMPED THE LIGHT  ·  −1 CREDIT' : `THE RIVAL TOOK IT  ·  −1 CREDIT`,
      color: '#ff3b30',
      until: world.time + 2.2,
    };
    world.events.push({ type: 'round-lose', round: world.round, reason: result });
  }
}

function finishRace(world) {
  const playerTime = world.raceTime;
  const rivalTime = rivalFinishTime(world.rival);
  if (playerTime <= rivalTime) {
    endRound(world, 'win', rivalTime - playerTime);
  } else {
    endRound(world, 'lose', playerTime - rivalTime);
  }
  world.finishPlayerTime = playerTime;
  world.finishRivalTime = rivalTime;
}

// SPACE: title -> stage; staging -> launch attempt; round end -> continue;
// game over -> handled by main (R restarts).
export function pressSpace(world) {
  if (world.screen === SCREENS.TITLE) {
    startStaging(world);
    return 'stage';
  }
  if (world.screen === SCREENS.STAGING) {
    if (!world.green) {
      // Jumped the light before green.
      world.foul = true;
      endRound(world, 'foul', 0);
      return 'foul';
    }
    return attemptLaunch(world);
  }
  if (world.screen === SCREENS.RACING && !world.launched) {
    // Green already lit (update flips STAGING -> RACING at green); the
    // launch window is the race clock since green.
    return attemptLaunch(world);
  }
  if (world.screen === SCREENS.ROUND_END) {
    advanceAfterRound(world);
    return 'continue';
  }
  return 'none';
}

function attemptLaunch(world) {
  if (world.launched) return 'already';
  // raceTime counts from the green light (update resets it there), and
  // greenAt is 0 by construction, so reaction is the race clock itself.
  const reaction = world.raceTime - world.greenAt;
  world.launched = true;
  world.reaction = reaction;
  if (world.bestReaction === null || reaction < world.bestReaction) {
    world.bestReaction = reaction;
  }
  if (reaction < FOUL_REACTION) {
    world.foul = true;
    endRound(world, 'foul', 0);
    return 'foul';
  }
  if (reaction >= HOLESHOT_MIN && reaction <= HOLESHOT_MAX) {
    world.nitro = 100;
    world.checklist.holeshot = true;
    addScore(world, SCORE.HOLESHOT, 'HOLESHOT', '#ffd34d');
    world.banner = { text: 'HOLESHOT!', sub: `REACTION ${reaction.toFixed(2)}s  ·  +${SCORE.HOLESHOT}  ·  NITRO FULL`, color: '#ffd34d', until: world.time + 2.0 };
    world.events.push({ type: 'holeshot', reaction });
    return 'holeshot';
  }
  if (reaction < HOLESHOT_MIN) {
    addScore(world, SCORE.QUICK_LAUNCH, 'QUICK LAUNCH', '#aab4c0');
    world.events.push({ type: 'quick-launch', reaction });
    return 'launch';
  }
  world.events.push({ type: 'launch', reaction });
  return 'launch';
}

function advanceAfterRound(world) {
  if (world.credits <= 0) {
    world.screen = SCREENS.GAME_OVER;
    world.events.push({ type: 'game-over', score: world.score, wins: world.wins });
    return;
  }
  if (world.roundResult === 'win') {
    if (world.round >= MAX_ROUND) {
      // Beat all twelve: champion night, keep playing from round 1 harder?
      // The night is won — game over as champion.
      world.screen = SCREENS.GAME_OVER;
      world.events.push({ type: 'game-over', score: world.score, wins: world.wins, champion: true });
      return;
    }
    world.round += 1;
  }
  startStaging(world);
}

export function shiftUp(world) {
  if (world.screen !== SCREENS.RACING || !world.launched) return 'no';
  if (world.gear >= GEARS.length) return 'top';
  const rpm = world.rpm;
  world.perfectAttempts += 1;
  if (rpm >= PERFECT_MIN_RPM && rpm <= PERFECT_MAX_RPM) {
    world.gear += 1;
    world.perfectStreak += 1;
    world.perfectTotal += 1;
    world.nitro = Math.min(100, world.nitro + NITRO_PERFECT_GAIN);
    if (world.perfectStreak >= 4) world.checklist.perfect4 = true;
    addScore(world, SCORE.PERFECT_SHIFT, `PERFECT ×${world.perfectStreak}`, '#2eff5e');
    world.events.push({ type: 'shift', quality: 'perfect', rpm, gear: world.gear });
    return 'perfect';
  }
  if (rpm >= GOOD_MIN_RPM) {
    world.gear += 1;
    world.perfectStreak = 0;
    addScore(world, SCORE.GOOD_SHIFT, 'GOOD SHIFT', '#29d8ff');
    world.events.push({ type: 'shift', quality: 'good', rpm, gear: world.gear });
    return 'good';
  }
  world.gear += 1;
  world.perfectStreak = 0;
  addFloater(world, 'SLOW SHIFT', '+0 — SHIFT AT 7400–8800', '#ff3b30');
  world.events.push({ type: 'shift', quality: 'slow', rpm, gear: world.gear });
  return 'slow';
}

export function setNitroHeld(world, held) {
  world.nitroKeyHeld = held;
}

function updateNitro(world, dt) {
  const want = world.nitroKeyHeld && world.launched && world.nitro > 0 && world.screen === SCREENS.RACING;
  if (want && !world.nitroBurning) {
    world.nitroBurning = true;
    if (!world.roundScored.nitro) {
      world.roundScored.nitro = true;
      world.checklist.nitro = true;
      addScore(world, SCORE.NITRO_BURN, 'NITRO BURN', '#29d8ff');
    }
    world.events.push({ type: 'nitro', at: world.dist });
  }
  if (!want) world.nitroBurning = false;
  if (world.nitroBurning) {
    world.nitro = Math.max(0, world.nitro - NITRO_DRAIN_PER_SEC * dt);
    if (world.nitro <= 0) world.nitroBurning = false;
  }
}

export function update(world, dt) {
  world.time += dt;
  // Floaters age everywhere.
  for (const f of world.floaters) f.life -= dt;
  world.floaters = world.floaters.filter((f) => f.life > 0);
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 3);

  if (world.paused) return;

  if (world.screen === SCREENS.STAGING) {
    world.stageTime += dt;
    // Ambers light one per step; green follows the third amber + jitter.
    const ambers = Math.min(3, Math.floor(world.stageTime / TREE_STEP));
    if (ambers !== world.tree) {
      world.tree = ambers;
      world.events.push({ type: 'amber', count: ambers });
    }
    const greenAt = 3 * TREE_STEP + world.treeJitter;
    if (!world.green && world.stageTime >= greenAt) {
      world.green = true;
      world.greenAt = 0;
      world.screen = SCREENS.RACING;
      world.raceTime = 0;
      world.events.push({ type: 'green' });
    }
    return;
  }

  if (world.screen === SCREENS.RACING) {
    world.raceTime += dt;
    const g = GEARS[world.gear - 1];
    const top = g.max * (world.nitroBurning ? NITRO_TOP_MULT : 1);
    let accel = g.accel * (world.nitroBurning ? NITRO_ACCEL_MULT : 1);
    if (world.rpm >= REDLINE_RPM) accel = 0; // limiter
    world.speed = Math.min(top, world.speed + accel * dt);
    // Hard cap: never past the gear top without nitro.
    if (!world.nitroBurning) world.speed = Math.min(world.speed, g.max);
    world.dist += world.speed * dt;
    world.rpm = rpmForSpeed(world.gear - 1, world.speed);
    const speedKmh = kmh(world);
    if (speedKmh > world.topSpeedKmh) world.topSpeedKmh = speedKmh;
    if (!world.roundScored.topSpeed && speedKmh >= TOP_SPEED_BONUS_KMH) {
      world.roundScored.topSpeed = true;
      world.checklist.top270 = true;
      addScore(world, SCORE.TOP_SPEED, 'TOP SPEED 270+', '#ffd34d');
    }
    if (world.nitroBurning) world.shake = Math.max(world.shake, 0.35);
    world.rivalDist = rivalDistance(world.rival, world.raceTime);
    updateNitro(world, dt);
    if (world.dist >= TRACK_LENGTH || world.rivalDist >= TRACK_LENGTH) {
      finishRace(world);
    }
    return;
  }

  if (world.screen === SCREENS.ROUND_END) {
    // Banner lingers; the player presses SPACE to continue.
    return;
  }
}
