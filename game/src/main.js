// main.js — boot, game loop, wiring. Loads the photos, then either stages
// one deterministic ?shot= frame (frozen, for screenshots) or runs the live
// game: title -> Christmas tree -> race -> round end -> next rival or
// game over. Exposes window.__game for play-testing.

import { createWorld, update, pressSpace, shiftUp, setNitroHeld, startRace, SCREENS } from './world.js';
import { createParticles, spawnNitroFlames, spawnLaunchSmoke, updateParticles } from './particles.js';
import { loadPhotos, render, rivalBurning } from './render.js';
import { createInput } from './input.js';
import { sfx, unlockAudio, engineStart, engineSet, engineStop } from './audio.js';
import { applyShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || '1') || 1;

const world = createWorld(seed);
const particles = createParticles(seed);
const canvas = document.getElementById('cv');
const ctx = canvas.getContext('2d');
const ui = {};
for (const id of [
  'score', 'best', 'roundLabel', 'rivalName', 'posLabel', 'gapLabel', 'distLabel', 'raceClock',
  'credits', 'nitroLabel', 'nitroFill', 'gripFill', 'heatFill',
  'rpName', 'rpCar', 'rpGap', 'rpStatus', 'rpIntent',
  'threatLine', 'counterLine', 'choiceLine',
  'ckHoleshot', 'ckPerfect', 'ckWin', 'ckTop', 'ckNitro',
  'banner', 'bannerText', 'bannerSub',
  'titlePanel', 'pausePanel', 'gameoverPanel',
  'goScore', 'goWins', 'goReaction', 'goPerfect', 'goTop', 'goStandings',
  'hudChrome', 'leftPanel', 'rivalPanel', 'checklist',
]) {
  ui[id] = document.getElementById(id);
}

let photos = {};
let prevLaunched = false;
let prevScreen = world.screen;

function fitStage() {
  const stage = document.getElementById('stage');
  const s = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  stage.style.transform = `scale(${s})`;
}
window.addEventListener('resize', fitStage);
fitStage();

function onSpace() {
  unlockAudio();
  if (world.screen === SCREENS.GAME_OVER) return;
  const before = world.screen;
  const result = pressSpace(world);
  if (before === SCREENS.TITLE && result === 'stage') sfx.amber();
  else if (result === 'foul') {
    sfx.foul();
    engineStop();
  } else if (result === 'holeshot') {
    sfx.holeshot();
    engineStart();
  } else if (result === 'launch' || result === 'quick-launch') {
    sfx.green();
    engineStart();
  }
}

function onShift() {
  unlockAudio();
  const result = shiftUp(world);
  if (result === 'perfect') sfx.shiftPerfect();
  else if (result === 'good') sfx.shiftGood();
  else if (result === 'slow') sfx.shiftSlow();
}

function onNitro() {
  unlockAudio();
  setNitroHeld(world, true);
  if (world.screen === SCREENS.RACING && world.launched && world.nitro > 0) sfx.nitro();
}

function onNitroRelease() {
  setNitroHeld(world, false);
}

function onPause() {
  if (world.screen === SCREENS.RACING || world.screen === SCREENS.STAGING) {
    world.paused = !world.paused;
  }
}

function onRestart() {
  unlockAudio();
  engineStop();
  startRace(world);
  prevLaunched = false;
}

createInput({
  onSpace,
  onShift,
  onNitro,
  onNitroRelease,
  onPause,
  onRestart,
  onConfirm: onSpace,
});

// Test hooks: the play-test driver reads state and drives the same keys a
// player would; nothing here changes the game.
window.__game = { world, particles, pressSpace, shiftUp, setNitroHeld, startRace };

let last = performance.now();
let shotRendered = false;

function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;

  const eventsBefore = world.events.length;
  update(world, dt);

  // Sound + particles follow state changes, not the clock.
  for (let i = eventsBefore; i < world.events.length; i++) {
    const e = world.events[i];
    if (e.type === 'amber') sfx.amber();
    else if (e.type === 'green') sfx.green();
    else if (e.type === 'round-win') {
      sfx.win();
      engineStop();
    } else if (e.type === 'round-lose') {
      sfx.lose();
      engineStop();
    } else if (e.type === 'game-over') {
      sfx.gameOver();
      engineStop();
    }
  }
  if (world.launched && !prevLaunched) spawnLaunchSmoke(particles, 12);
  prevLaunched = world.launched;
  if (world.screen === SCREENS.RACING) {
    spawnNitroFlames(particles, world.nitroBurning, rivalBurning(world));
    engineSet(world.rpm, world.nitroBurning);
  }
  if (prevScreen === SCREENS.ROUND_END && world.screen === SCREENS.STAGING) {
    world.tipIndex += 1;
  }
  prevScreen = world.screen;

  updateParticles(particles, dt);
  render(world, ctx, photos, ui, particles);
  requestAnimationFrame(frame);
}

loadPhotos().then((loaded) => {
  photos = loaded;
  if (shotName) {
    // Deterministic staged frame: apply the shot, render once, freeze.
    applyShot(world, particles, shotName);
    render(world, ctx, photos, ui, particles);
    shotRendered = true;
    window.__ready = true;
    window.__shot = shotName;
    return;
  }
  window.__ready = true;
  requestAnimationFrame(frame);
});
