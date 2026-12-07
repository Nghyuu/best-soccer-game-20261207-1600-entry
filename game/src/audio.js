// Alley Cup — sound: everything synthesized with WebAudio, no audio files.
export function createAudio() {
  let ctx = null;
  let crowdGain = null;
  let muted = false;

  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    // Low crowd bed: filtered noise, always on once the match starts.
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    noise.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 480;
    filter.Q.value = 0.6;
    crowdGain = ctx.createGain();
    crowdGain.gain.value = 0.015;
    noise.connect(filter).connect(crowdGain).connect(ctx.destination);
    noise.start();
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, c.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
    g.gain.setValueAtTime(vol, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    o.connect(g).connect(c.destination);
    o.start();
    o.stop(c.currentTime + dur + 0.02);
  }

  function thud(vol) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(140, c.currentTime);
    o.frequency.exponentialRampToValueAtTime(45, c.currentTime + 0.12);
    g.gain.setValueAtTime(vol, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.14);
    o.connect(g).connect(c.destination);
    o.start();
    o.stop(c.currentTime + 0.16);
  }

  return {
    unlock() {
      const c = ensure();
      if (c && c.state === 'suspended') c.resume();
    },
    kick(power) {
      thud(0.25 + power * 0.0004);
    },
    bounce() {
      thud(0.12);
    },
    pass() {
      tone(520, 0.07, 'triangle', 0.12, 760);
    },
    whistle(long) {
      tone(2350, long ? 0.7 : 0.25, 'square', 0.07);
      setTimeout(() => tone(2350, long ? 0.7 : 0.25, 'square', 0.07), long ? 0 : 120);
    },
    goalCheer() {
      if (muted) return;
      const c = ensure();
      if (!c || !crowdGain) return;
      crowdGain.gain.setValueAtTime(0.09, c.currentTime);
      crowdGain.gain.exponentialRampToValueAtTime(0.015, c.currentTime + 2.2);
      tone(392, 0.5, 'sine', 0.1, 523);
      tone(523, 0.6, 'sine', 0.1, 659);
      tone(659, 0.8, 'sine', 0.1, 784);
    },
    toggleMute() {
      muted = !muted;
      if (crowdGain) crowdGain.gain.value = muted ? 0 : 0.015;
      return muted;
    },
    get muted() {
      return muted;
    },
  };
}
