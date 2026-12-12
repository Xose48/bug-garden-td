// Seeded random number generator (mulberry32).
// Math.random() can't be seeded; this can, so a game run can be replayed exactly.

export function createRng(seed) {
  let a = seed >>> 0; // ">>> 0" forces an unsigned 32-bit integer
  // Returns a function: call rng() to get a number in [0, 1), like Math.random().
  return function rng() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
