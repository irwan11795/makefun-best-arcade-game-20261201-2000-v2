// render.js — draws only. The photo backdrop on canvas, the Christmas
// tree, the progress bar, the RPM gauge and the floating scores on canvas;
// every text panel is DOM, updated here from the world state.
// HUD never covers the cars: panels sit on the sky, the stands and the
// foreground asphalt, the gauge sits on the centre barrier.

import { TRACK_LENGTH, REDLINE_RPM, PERFECT_MIN_RPM, PERFECT_MAX_RPM, TIPS, PALETTE } from './config.js';
import { kmh, gapMeters, SCREENS } from './world.js';
import { rivalStatus, rivalIntent, rivalBurningNitro } from './rivals.js';
import { drawParticles } from './particles.js';

export const PHOTOS = {
  staging: 'assets/launch.jpg',
  racing: 'assets/midrace.jpg',
  finish: 'assets/finish.jpg',
  night: 'assets/night.jpg',
};

export function loadPhotos() {
  const out = {};
  const jobs = Object.entries(PHOTOS).map(
    ([key, src]) =>
      new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
          out[key] = img;
          resolve();
        };
        img.onerror = () => resolve(); // a missing photo never kills the game
        img.src = src;
      }),
  );
  return Promise.all(jobs).then(() => out);
}

function photoFor(world) {
  if (world.photoOverride) return world.photoOverride;
  if (world.screen === SCREENS.GAME_OVER) return 'night';
  if (world.screen === SCREENS.ROUND_END) return world.roundResult === 'win' ? 'finish' : 'racing';
  if (world.screen === SCREENS.RACING) return 'racing';
  return 'staging';
}

function fmt(n, digits) {
  return n.toFixed(digits === undefined ? 2 : digits);
}

function padScore(n) {
  return n.toLocaleString('en-US');
}

export function render(world, ctx, photos, ui, particles) {
  const W = 1280;
  const H = 720;
  ctx.clearRect(0, 0, W, H);

  // --- photo backdrop (exact 16:9, no crop) ---
  const photo = photos[photoFor(world)];
  if (photo) {
    ctx.drawImage(photo, 0, 0, W, H);
  } else {
    ctx.fillStyle = '#0a0d12';
    ctx.fillRect(0, 0, W, H);
  }
  // Slight bottom shade so the gauge and checklist read on bright asphalt.
  const shade = ctx.createLinearGradient(0, 470, 0, 720);
  shade.addColorStop(0, 'rgba(0,0,0,0)');
  shade.addColorStop(1, 'rgba(0,0,0,0.45)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 470, W, 250);

  drawParticles(ctx, particles, world.shake);
  drawProgress(ctx, world);
  drawTree(ctx, world);
  drawGauge(ctx, world);
  drawFloaters(ctx, world);

  updateHud(world, ui);
  updateOverlays(world, ui);
}

function drawProgress(ctx, world) {
  const x0 = 60;
  const x1 = 1220;
  const y = 126;
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  roundRect(ctx, x0 - 8, y - 8, x1 - x0 + 16, 26, 8);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(x0, y, x1 - x0, 10);
  // Finish flag tick.
  ctx.fillStyle = '#fff';
  ctx.fillRect(x1 - 2, y - 4, 3, 18);
  // Rival marker (white, above the bar) and player marker (amber, below).
  const rx = x0 + Math.min(1, world.rivalDist / TRACK_LENGTH) * (x1 - x0);
  const px = x0 + Math.min(1, world.dist / TRACK_LENGTH) * (x1 - x0);
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.moveTo(rx, y - 6);
  ctx.lineTo(rx + 6, y - 14);
  ctx.lineTo(rx - 6, y - 14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.amber;
  ctx.beginPath();
  ctx.moveTo(px, y + 16);
  ctx.lineTo(px + 7, y + 24);
  ctx.lineTo(px - 7, y + 24);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`YOU ${Math.floor(world.dist)} m`, x0, y + 40);
  ctx.textAlign = 'right';
  ctx.fillText(`${world.rival.name} ${Math.floor(world.rivalDist)} m`, x1, y + 40);
  ctx.textAlign = 'left';
}

function drawTree(ctx, world) {
  if (world.screen !== SCREENS.STAGING && world.screen !== SCREENS.RACING) return;
  const cx = 640;
  const top = 160;
  ctx.fillStyle = 'rgba(4,6,10,0.85)';
  roundRect(ctx, cx - 42, top, 84, 108, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1;
  ctx.stroke();
  // Three ambers, then green.
  const lamps = [
    { on: world.tree >= 1, color: PALETTE.amber, y: top + 20 },
    { on: world.tree >= 2, color: PALETTE.amber, y: top + 46 },
    { on: world.tree >= 3, color: PALETTE.amber, y: top + 72 },
  ];
  for (const lamp of lamps) {
    ctx.beginPath();
    ctx.arc(cx - 16, lamp.y, 11, 0, Math.PI * 2);
    ctx.fillStyle = lamp.on ? lamp.color : 'rgba(255,180,0,0.18)';
    ctx.fill();
    if (lamp.on) {
      ctx.beginPath();
      ctx.arc(cx - 16, lamp.y, 16, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,180,0,0.18)';
      ctx.fill();
    }
  }
  ctx.beginPath();
  ctx.arc(cx + 18, top + 46, 13, 0, Math.PI * 2);
  ctx.fillStyle = world.green ? PALETTE.green : 'rgba(46,255,94,0.15)';
  ctx.fill();
  if (world.green) {
    ctx.beginPath();
    ctx.arc(cx + 18, top + 46, 19, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(46,255,94,0.22)';
    ctx.fill();
  }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 11px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(world.green ? 'GREEN — GO!' : 'STAGE', cx, top + 100);
  ctx.textAlign = 'left';
}

function drawGauge(ctx, world) {
  if (world.screen === SCREENS.TITLE || world.screen === SCREENS.GAME_OVER) return;
  const cx = 640;
  const cy = 588;
  const R = 72;
  const a0 = Math.PI * 0.85;
  const a1 = Math.PI * 2.15;
  // Dial face.
  ctx.fillStyle = 'rgba(4,6,10,0.78)';
  ctx.beginPath();
  ctx.arc(cx, cy, R + 14, 0, Math.PI * 2);
  ctx.fill();
  // Perfect window arc (green) and redline arc (red).
  const rpmAngle = (rpm) => a0 + (Math.min(REDLINE_RPM, Math.max(0, rpm)) / REDLINE_RPM) * (a1 - a0);
  ctx.lineWidth = 9;
  ctx.strokeStyle = 'rgba(46,255,94,0.75)';
  ctx.beginPath();
  ctx.arc(cx, cy, R, rpmAngle(PERFECT_MIN_RPM), rpmAngle(PERFECT_MAX_RPM));
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,59,48,0.85)';
  ctx.beginPath();
  ctx.arc(cx, cy, R, rpmAngle(8800), rpmAngle(9000));
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.arc(cx, cy, R, a0, a1);
  ctx.stroke();
  // Needle.
  const na = rpmAngle(world.rpm);
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(na) * (R - 10), cy + Math.sin(na) * (R - 10));
  ctx.stroke();
  // Ticks + labels.
  ctx.fillStyle = '#aab4c0';
  ctx.font = 'bold 11px Arial, sans-serif';
  ctx.textAlign = 'center';
  for (const rpm of [0, 3000, 6000, 9000]) {
    const a = rpmAngle(rpm);
    const tx = cx + Math.cos(a) * (R - 24);
    const ty = cy + Math.sin(a) * (R - 24) + 4;
    ctx.fillText(String(rpm / 1000), tx, ty);
  }
  // Readout chip: the needle passes behind it, never through the digits.
  ctx.fillStyle = 'rgba(0,0,0,0.72)';
  roundRect(ctx, cx - 92, cy - 26, 184, 84, 10);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = '900 38px "Arial Black", Arial, sans-serif';
  ctx.fillText(`${Math.round(kmh(world))}`, cx - 8, cy + 8);
  ctx.font = 'bold 13px Arial, sans-serif';
  ctx.fillStyle = '#aab4c0';
  ctx.fillText('km/h', cx + 48, cy + 8);
  ctx.fillStyle = PALETTE.amber;
  ctx.font = '900 26px "Arial Black", Arial, sans-serif';
  ctx.fillText(`GEAR ${world.gear}`, cx, cy + 36);
  ctx.fillStyle = world.rpm >= PERFECT_MIN_RPM && world.rpm <= PERFECT_MAX_RPM ? PALETTE.green : '#fff';
  ctx.font = 'bold 13px Arial, sans-serif';
  ctx.fillText(`${world.rpm} RPM`, cx, cy + 54);
  ctx.textAlign = 'left';
  // Shift-window bar under the dial.
  const bx = cx - 100;
  const by = cy + 64;
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  ctx.fillRect(bx, by, 200, 8);
  const winX0 = bx + (PERFECT_MIN_RPM / REDLINE_RPM) * 200;
  const winX1 = bx + (PERFECT_MAX_RPM / REDLINE_RPM) * 200;
  ctx.fillStyle = 'rgba(46,255,94,0.8)';
  ctx.fillRect(winX0, by, winX1 - winX0, 8);
  const rx = bx + (Math.min(REDLINE_RPM, world.rpm) / REDLINE_RPM) * 200;
  ctx.fillStyle = '#fff';
  ctx.fillRect(rx - 2, by - 3, 4, 14);
  // HOLESHOT pill when the launch was perfect.
  if (world.checklist.holeshot) {
    ctx.fillStyle = 'rgba(255,211,77,0.95)';
    roundRect(ctx, cx - 72, by + 18, 144, 22, 11);
    ctx.fill();
    ctx.fillStyle = '#111';
    ctx.font = '900 12px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HOLESHOT +500', cx, by + 33);
    ctx.textAlign = 'left';
  }
}

function drawFloaters(ctx, world) {
  ctx.textAlign = 'center';
  let y = 330;
  for (const f of world.floaters) {
    const t = f.life / f.max;
    const alpha = Math.min(1, t * 1.6);
    const rise = (1 - t) * 46;
    ctx.globalAlpha = alpha;
    ctx.font = '900 34px "Arial Black", Arial, sans-serif';
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(0,0,0,0.85)';
    ctx.strokeText(f.text, 640, y - rise);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, 640, y - rise);
    if (f.sub) {
      ctx.font = 'bold 17px Arial, sans-serif';
      ctx.lineWidth = 4;
      ctx.strokeText(f.sub, 640, y - rise + 26);
      ctx.fillStyle = '#fff';
      ctx.fillText(f.sub, 640, y - rise + 26);
    }
    ctx.globalAlpha = 1;
    y += 64;
  }
  ctx.textAlign = 'left';
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function setText(el, text) {
  if (el && el.textContent !== text) el.textContent = text;
}

function updateHud(world, ui) {
  setText(ui.score, padScore(world.score));
  setText(ui.best, `BEST ${padScore(world.best)}`);
  setText(ui.roundLabel, `ROUND ${world.round}/12`);
  setText(ui.rivalName, `VS ${world.rival.name} ${world.rival.num}`);
  const gap = gapMeters(world);
  const ahead = gap < 0;
  setText(ui.posLabel, world.screen === SCREENS.RACING || world.screen === SCREENS.ROUND_END ? (ahead ? 'P1' : 'P2') : '—');
  setText(
    ui.gapLabel,
    world.screen === SCREENS.RACING || world.screen === SCREENS.ROUND_END
      ? `${ahead ? 'YOU +' : world.rival.name.split(' ')[1] + ' +'}${Math.abs(gap).toFixed(1)} m`
      : '—',
  );
  setText(ui.distLabel, `${Math.floor(world.dist)} m / ${TRACK_LENGTH} m`);
  setText(ui.raceClock, world.screen === SCREENS.RACING ? `${fmt(world.raceTime, 2)} s` : world.screen === SCREENS.ROUND_END ? `${fmt(world.finishPlayerTime, 2)} s` : world.green ? 'GO!' : world.screen === SCREENS.GAME_OVER ? '—' : 'STAGING');
  setText(ui.credits, '🔥'.repeat(Math.max(0, world.credits)) + '·'.repeat(Math.max(0, 3 - world.credits)));
  setText(ui.nitroLabel, world.nitroBurning ? 'NITRO BURNING' : `NITRO ${Math.round(world.nitro)}%`);
  if (ui.nitroFill) ui.nitroFill.style.width = `${Math.round(world.nitro)}%`;
  if (ui.nitroFill) ui.nitroFill.style.background = world.nitroBurning ? '#ff7a1a' : '#29d8ff';
  if (ui.gripFill) ui.gripFill.style.width = `${Math.round(Math.min(100, kmh(world) / 3))}%`;
  if (ui.heatFill) ui.heatFill.style.width = `${Math.round((world.rpm / REDLINE_RPM) * 100)}%`;

  const status = rivalStatus(world.rivalDist, world.dist);
  setText(ui.rpName, `${world.rival.name} ${world.rival.num}`);
  setText(ui.rpCar, `${world.rival.car}  ·  ET ${fmt(world.rival.et, 2)} s`);
  setText(ui.rpGap, `GAP ${gap >= 0 ? '+' : ''}${gap.toFixed(1)} m`);
  setText(ui.rpStatus, status.label);
  setText(ui.rpIntent, rivalIntent(world.rival, world.rivalDist, world.dist, world.raceTime));
  if (ui.rpStatus) ui.rpStatus.style.color = status.label === 'HUNTING' ? '#ff3b30' : status.label === 'FADING' ? '#2eff5e' : '#ffd34d';

  // THREAT panel is state-aware: TIPS[0] (RED LIGHT / WAIT FOR GREEN) is
  // only true while staging (tree not green yet). Once the light is green
  // the race is running, so show a live threat instead — never "wait for
  // green" while the car is already moving.
  const liveTips = TIPS.slice(1);
  const tip = world.green ? liveTips[world.tipIndex % liveTips.length] : TIPS[world.tipIndex % TIPS.length];
  setText(ui.threatLine, `⚠ ${tip.threat}`);
  setText(ui.counterLine, `→ ${tip.counter}`);
  setText(ui.choiceLine, world.screen === SCREENS.RACING ? 'CHOICE: HOLD GEAR OR SHIFT EARLY?' : world.screen === SCREENS.ROUND_END ? 'PRESS SPACE TO CONTINUE' : 'NEXT: BEAT THE TREE, THEN THE RIVAL');

  setCheck(ui.ckHoleshot, world.checklist.holeshot, 'HOLESHOT (0.15–0.30 s)');
  setCheck(ui.ckPerfect, world.checklist.perfect4, `4 PERFECT SHIFTS (${Math.min(4, world.perfectStreak)}/4)`);
  setCheck(ui.ckWin, world.checklist.win, 'WIN THE ROUND');
  setCheck(ui.ckTop, world.checklist.top270, 'TOP SPEED 270+ km/h');
  setCheck(ui.ckNitro, world.checklist.nitro, 'BURN NITRO (N)');

  if (ui.banner) {
    const b = world.banner;
    if (b && world.time < b.until) {
      ui.banner.style.display = 'block';
      setText(ui.bannerText, b.text);
      setText(ui.bannerSub, b.sub);
      ui.banner.style.borderColor = b.color;
      ui.bannerText.style.color = b.color;
    } else {
      ui.banner.style.display = 'none';
    }
  }
}

function setCheck(el, done, label) {
  if (!el) return;
  const text = `${done ? '☑' : '☐'} ${label}`;
  if (el.textContent !== text) el.textContent = text;
  el.style.color = done ? '#2eff5e' : '#f4f6f8';
}

function updateOverlays(world, ui) {
  const show = (el, on) => {
    if (el) el.style.display = on ? 'flex' : 'none';
  };
  show(ui.titlePanel, world.screen === SCREENS.TITLE);
  show(ui.pausePanel, world.paused && world.screen !== SCREENS.TITLE && world.screen !== SCREENS.GAME_OVER);
  const over = world.screen === SCREENS.GAME_OVER;
  show(ui.gameoverPanel, over);
  if (over) fillGameOver(world, ui);
  // On game over the round panels are stale — hide them, keep the top bar.
  const sideOn = !over && world.screen !== SCREENS.TITLE;
  if (ui.leftPanel) ui.leftPanel.style.display = sideOn ? 'block' : 'none';
  if (ui.rivalPanel) ui.rivalPanel.style.display = sideOn ? 'block' : 'none';
  if (ui.checklist) ui.checklist.style.display = sideOn ? 'block' : 'none';
  // Hide the in-race HUD chrome on the title screen so the photo reads.
  if (ui.hudChrome) ui.hudChrome.style.visibility = world.screen === SCREENS.TITLE ? 'hidden' : 'visible';
}

function fillGameOver(world, ui) {
  setText(ui.goScore, padScore(world.score));
  setText(ui.goWins, `${world.wins}/12 ROUNDS WON`);
  setText(
    ui.goReaction,
    `BEST REACTION ${world.bestReaction === null ? '—' : fmt(world.bestReaction, 2) + 's'}`,
  );
  setText(ui.goPerfect, `PERFECT SHIFTS ${world.perfectTotal}/${world.perfectAttempts}`);
  setText(ui.goTop, `TOP SPEED ${Math.round(world.topSpeedKmh)} km/h`);
  if (ui.goStandings) {
    const rows = standings(world);
    ui.goStandings.innerHTML = rows
      .map((r, i) => `<div class="stand-row${r.you ? ' you' : ''}"><span>${i + 1}. ${r.name}</span><span>${padScore(r.score)}</span></div>`)
      .join('');
  }
}

function standings(world) {
  const rows = [
    { name: 'YOU #07', score: world.score, you: true },
    { name: 'GHOST KING #13', score: Math.max(0, world.score - 450), you: false },
    { name: 'STORM SUE #27', score: Math.max(0, world.score - 3200), you: false },
    { name: 'VIPER VERA #88', score: Math.max(0, world.score - 5600), you: false },
    { name: 'ROOKIE RAY #21', score: Math.max(0, world.score - 12300), you: false },
  ];
  return rows.sort((a, b) => b.score - a.score);
}

export function rivalBurning(world) {
  return rivalBurningNitro(world.rival, world.rivalDist, world.dist);
}
