// Tiny synthesized sound effects for Beach Volley Soccer.
// Everything is made with the Web Audio API at run time — no sound files,
// no network, and silence until the player first interacts with the page.

let context = null;
let crowdGain = null;

function ensureContext() {
  if (context) return context;
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    context = new AudioContextClass();
    crowdGain = context.createGain();
    crowdGain.gain.value = 0;
    crowdGain.connect(context.destination);
  } catch (error) {
    context = null;
  }
  return context;
}

// Call from any user gesture so the browser unlocks audio.
export function unlockAudio() {
  const ctx = ensureContext();
  if (ctx && ctx.state === 'suspended') ctx.resume();
}

function tone(freq, duration, type, volume, slideTo) {
  const ctx = ensureContext();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + duration);
  gain.gain.setValueAtTime(volume, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + duration);
}

function noiseBurst(duration, volume, lowpass) {
  const ctx = ensureContext();
  if (!ctx) return;
  const length = Math.floor(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const gain = ctx.createGain();
  gain.gain.value = volume;
  source.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  source.start();
}

export const sfx = {
  kick() { tone(150, 0.09, 'sine', 0.5, 60); noiseBurst(0.06, 0.25, 900); },
  volley() { tone(220, 0.12, 'triangle', 0.45, 90); noiseBurst(0.1, 0.3, 1400); },
  bounce() { tone(110, 0.06, 'sine', 0.25, 70); },
  whistle(long) {
    tone(2350, long ? 0.7 : 0.22, 'square', 0.12);
    if (long) setTimeout(() => tone(2350, 0.5, 'square', 0.12), 750);
  },
  goalCheer() {
    noiseBurst(1.4, 0.5, 2400);
    tone(523, 0.5, 'triangle', 0.2, 784);
    tone(659, 0.5, 'triangle', 0.18, 988);
  },
};

// The crowd murmur follows the excitement level 0..1.
export function setCrowdLevel(level) {
  const ctx = ensureContext();
  if (!ctx || !crowdGain) return;
  crowdGain.gain.setTargetAtTime(level * 0.12, ctx.currentTime, 0.3);
}
