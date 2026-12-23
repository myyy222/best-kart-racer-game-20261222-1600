// audio.js — synthesised engine, wind, pickup and hit sounds. No files.
let ctx = null, engine = null, engineGain = null, muted = false;
export function initAudio() {
  if (ctx) return;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    engine = ctx.createOscillator(); engine.type = 'sawtooth';
    const filt = ctx.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 700;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    engine.connect(filt).connect(engineGain).connect(ctx.destination);
    engine.start();
  } catch (e) { ctx = null; }
}
export function engineSound(speedRatio, wake) {
  if (!ctx || muted) return;
  engine.frequency.value = 55 + speedRatio * 165 + wake * 22;
  engineGain.gain.value = 0.015 + speedRatio * 0.05;
}
function blip(freq, dur, type = 'sine', vol = 0.12, slide = 0) {
  if (!ctx || muted) return;
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur);
}
export const sfx = {
  pickup: () => { blip(880, 0.12); setTimeout(() => blip(1320, 0.16), 70); },
  boost: () => blip(300, 0.5, 'sawtooth', 0.08, 700),
  hit: () => blip(160, 0.35, 'square', 0.14, -90),
  lap: () => { blip(660, 0.15); setTimeout(() => blip(990, 0.25), 130); },
  count: (go) => blip(go ? 880 : 440, go ? 0.5 : 0.2, 'square', 0.1),
  wake: () => blip(1200, 0.3, 'sine', 0.05, 500),
};
export function toggleMute() { muted = !muted; if (engineGain) engineGain.gain.value = 0; return muted; }
