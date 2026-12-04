// Deterministic randomness for the survey map. Every die roll in the game
// comes from one of these generators, seeded per run, so the same seed
// always builds the same starfield, the same planets and the same finds.
// No Math.random anywhere in the world logic.

/** A small fast seeded PRNG (mulberry32). Returns a function yielding [0, 1). */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A float in [min, max) from a generator. */
export function range(rng, min, max) {
  return min + rng() * (max - min);
}

/** A whole number in [min, max] from a generator. */
export function intIn(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

/** One element of an array, picked by a generator. */
export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}
