// audio.js — procedural WebAudio sounds, no audio files, no network.
// The context is created lazily on the first key press (browsers require a
// gesture); every call is guarded so a missing AudioContext never breaks
// the game. Shot mode never initialises audio.

let ctx = null;
let engineOsc = null;
let engineGain = null;

function ensure() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    return ctx;
  } catch {
    return null;
  }
}

export function unlockAudio() {
  const c = ensure();
  if (c && c.state === 'suspended') c.resume().catch(() => {});
}

function blip(freq, dur, type, vol, slideTo) {
  const c = ensure();
  if (!c) return;
  try {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(freq, c.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
    g.gain.setValueAtTime(vol || 0.12, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    o.connect(g).connect(c.destination);
    o.start();
    o.stop(c.currentTime + dur + 0.02);
  } catch {
    /* sound is decoration, never fatal */
  }
}

function noiseBurst(dur, vol, lowpass) {
  const c = ensure();
  if (!c) return;
  try {
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = lowpass || 1200;
    const g = c.createGain();
    g.gain.value = vol || 0.2;
    src.connect(f).connect(g).connect(c.destination);
    src.start();
  } catch {
    /* sound is decoration, never fatal */
  }
}

export const sfx = {
  amber() {
    blip(660, 0.09, 'square', 0.08);
  },
  green() {
    blip(880, 0.16, 'square', 0.14, 1320);
  },
  foul() {
    blip(140, 0.5, 'sawtooth', 0.16, 70);
  },
  holeshot() {
    blip(523, 0.1, 'square', 0.14);
    setTimeout(() => blip(784, 0.12, 'square', 0.14), 90);
    setTimeout(() => blip(1046, 0.2, 'square', 0.14), 180);
  },
  shiftPerfect() {
    blip(1200, 0.08, 'square', 0.12, 1800);
  },
  shiftGood() {
    blip(900, 0.07, 'square', 0.1);
  },
  shiftSlow() {
    blip(300, 0.12, 'sawtooth', 0.08, 180);
  },
  nitro() {
    noiseBurst(0.7, 0.22, 900);
  },
  win() {
    [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => blip(f, 0.22, 'square', 0.13), i * 120));
  },
  lose() {
    [392, 330, 262].forEach((f, i) => setTimeout(() => blip(f, 0.25, 'sawtooth', 0.1), i * 140));
  },
  gameOver() {
    [262, 196, 165, 131].forEach((f, i) => setTimeout(() => blip(f, 0.4, 'triangle', 0.14), i * 200));
  },
};

// A low engine hum that follows rpm while racing. Started on launch,
// stopped at the round end. Volume stays low on purpose.
export function engineStart() {
  const c = ensure();
  if (!c) return;
  try {
    engineStop();
    engineOsc = c.createOscillator();
    engineOsc.type = 'sawtooth';
    engineOsc.frequency.value = 60;
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 400;
    engineGain = c.createGain();
    engineGain.gain.value = 0.0;
    engineOsc.connect(f).connect(engineGain).connect(c.destination);
    engineOsc.start();
  } catch {
    /* ignore */
  }
}

export function engineSet(rpm, burning) {
  if (!ctx || !engineOsc || !engineGain) return;
  try {
    const freq = 40 + (rpm / 9000) * 140 + (burning ? 30 : 0);
    engineOsc.frequency.setTargetAtTime(freq, ctx.currentTime, 0.05);
    engineGain.gain.setTargetAtTime(burning ? 0.06 : 0.035, ctx.currentTime, 0.1);
  } catch {
    /* ignore */
  }
}

export function engineStop() {
  try {
    if (engineOsc) engineOsc.stop();
  } catch {
    /* ignore */
  }
  engineOsc = null;
  engineGain = null;
}
