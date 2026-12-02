// particles.js — canvas-only effects drawn over the photo: nitro flames,
// launch tyre smoke, and the screen shake. State lives here, seeded by the
// world (burning, launched, distance) so shots can stage it deterministically.

import { mulberry32 } from './random.js';

export function createParticles(seed) {
  return {
    rng: mulberry32((seed || 1) * 7919 + 13),
    flames: [], // {x, y, life, size, hue}
    smoke: [], // {x, y, life, size, vx}
    shakeSeed: 0,
  };
}

const FLAME_SPOTS = [
  { x: 205, y: 505 },
  { x: 1095, y: 500 },
];

export function spawnNitroFlames(p, burning, rivalBurning) {
  if (burning) {
    for (const spot of FLAME_SPOTS) {
      if (p.flames.length < 90) {
        p.flames.push({
          x: spot.x + (p.rng() - 0.5) * 60,
          y: spot.y + (p.rng() - 0.5) * 14,
          life: 0.25 + p.rng() * 0.2,
          max: 0.45,
          size: 14 + p.rng() * 26,
        });
      }
    }
  }
  if (rivalBurning) {
    const spot = FLAME_SPOTS[1];
    if (p.flames.length < 90) {
      p.flames.push({
        x: spot.x + (p.rng() - 0.5) * 50,
        y: spot.y + (p.rng() - 0.5) * 12,
        life: 0.25 + p.rng() * 0.2,
        max: 0.45,
        size: 12 + p.rng() * 20,
      });
    }
  }
}

export function spawnLaunchSmoke(p, count) {
  for (let i = 0; i < (count || 10); i++) {
    const left = p.rng() < 0.5;
    p.smoke.push({
      x: (left ? 260 : 1010) + (p.rng() - 0.5) * 120,
      y: 500 + p.rng() * 30,
      life: 1.2 + p.rng() * 0.8,
      max: 2.0,
      size: 20 + p.rng() * 26,
      vx: (p.rng() - 0.5) * 24,
    });
  }
}

export function updateParticles(p, dt) {
  for (const f of p.flames) f.life -= dt;
  p.flames = p.flames.filter((f) => f.life > 0);
  for (const s of p.smoke) {
    s.life -= dt;
    s.x += s.vx * dt;
    s.y -= 12 * dt;
    s.size += 18 * dt;
  }
  p.smoke = p.smoke.filter((s) => s.life > 0);
}

export function drawParticles(ctx, p, shake) {
  ctx.save();
  if (shake > 0) {
    const mag = shake * 7;
    ctx.translate((p.rng() - 0.5) * mag, (p.rng() - 0.5) * mag);
  }
  // Smoke first (behind the flames): soft radial puffs, never solid discs.
  for (const s of p.smoke) {
    const a = Math.max(0, (s.life / s.max) * 0.26);
    const grad = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.size);
    grad.addColorStop(0, `rgba(215, 215, 220, ${a.toFixed(3)})`);
    grad.addColorStop(0.6, `rgba(205, 205, 210, ${(a * 0.6).toFixed(3)})`);
    grad.addColorStop(1, 'rgba(205, 205, 210, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
    ctx.fill();
  }
  // Nitro flames: layered orange/yellow tongues.
  for (const f of p.flames) {
    const t = f.life / f.max;
    const h = f.size * (0.6 + t * 0.8);
    const grad = ctx.createLinearGradient(f.x, f.y, f.x, f.y - h);
    grad.addColorStop(0, `rgba(255, 190, 40, ${0.9 * t})`);
    grad.addColorStop(0.55, `rgba(255, 110, 20, ${0.75 * t})`);
    grad.addColorStop(1, 'rgba(255, 60, 0, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(f.x - f.size * 0.45, f.y);
    ctx.quadraticCurveTo(f.x - f.size * 0.2, f.y - h, f.x, f.y - h * 1.15);
    ctx.quadraticCurveTo(f.x + f.size * 0.2, f.y - h, f.x + f.size * 0.45, f.y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}
