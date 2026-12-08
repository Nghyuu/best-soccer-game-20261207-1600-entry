// rng.js — one job: deterministic randomness.
// A tiny mulberry32 generator so a ?seed= value replays the same match beats,
// and the staged screenshot scenes never wobble between runs.

function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The live game's generator, seeded from the clock at boot.
let rng = makeRng((Date.now() % 2147483647) | 1);

// Pick a float in [min, max).
function randRange(min, max) {
  return min + rng() * (max - min);
}

// Pick one element of an array.
function randPick(list) {
  return list[Math.floor(rng() * list.length)];
}

// True with probability p (0..1).
function randChance(p) {
  return rng() < p;
}

// Clamp a number into [min, max].
function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

// Smooth ease-out for animations: fast start, gentle landing.
function easeOut(t) {
  return 1 - (1 - t) * (1 - t);
}

// Ease-in-out for the ball's rise and fall.
function easeInOut(t) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}
