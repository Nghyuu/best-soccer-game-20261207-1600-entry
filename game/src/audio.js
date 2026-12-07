// audio.js — every sound is synthesized with WebAudio. No audio files, no network.
// One job: crowd ambience, whistles, kicks and the goal cheer.
export function createAudio() {
  let ctx = null;
  let crowdGain = null;
  let crowdOn = false;
  let cheerLevel = 0;   // 0 = murmur, 1 = full roar; the crowd reacts to goals

  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    return ctx;
  }

  // Brown-noise loop through a low-pass filter: the crowd murmur bed.
  function startCrowd() {
    const c = ensure();
    if (!c || crowdOn) return;
    crowdOn = true;
    const len = c.sampleRate * 2;
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.2;
    }
    const src = c.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    crowdGain = c.createGain();
    crowdGain.gain.value = 0.05;
    src.connect(filter).connect(crowdGain).connect(c.destination);
    src.start();
  }

  function setCheer(level) {
    cheerLevel = level;
    if (crowdGain && ctx) {
      crowdGain.gain.linearRampToValueAtTime(
        0.05 + level * 0.22, ctx.currentTime + 0.4);
    }
  }

  function blip(freq, dur, type, vol, when = 0) {
    const c = ensure();
    if (!c) return;
    const t = c.currentTime + when;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g).connect(c.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  return {
    unlock() { ensure(); startCrowd(); },
    setCheer,
    kick(power = 0.5) {
      const c = ensure();
      if (!c) return;
      const t = c.currentTime;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(150, t);
      osc.frequency.exponentialRampToValueAtTime(55, t + 0.09);
      g.gain.setValueAtTime(0.25 + power * 0.35, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      osc.connect(g).connect(c.destination);
      osc.start(t);
      osc.stop(t + 0.14);
    },
    whistle(times = 1) {
      for (let i = 0; i < times; i++) {
        blip(2350, 0.28, 'square', 0.06, i * 0.38);
        blip(2480, 0.28, 'sine', 0.05, i * 0.38);
      }
    },
    goalCheer() {
      setCheer(1);
      blip(523, 0.5, 'triangle', 0.10);
      blip(659, 0.5, 'triangle', 0.10, 0.08);
      blip(784, 0.7, 'triangle', 0.12, 0.16);
      setTimeout(() => setCheer(0.25), 2600);
    },
    click() { blip(660, 0.06, 'sine', 0.08); },
  };
}
