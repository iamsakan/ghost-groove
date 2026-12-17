export type Random = () => number;

/**
 * A small seeded random generator (mulberry32). Returns numbers from 0 up to 1, like Math.random,
 * but the same seed always gives the same sequence. Tests and balance runs depend on that.
 */
export function createRandom(seed: number): Random {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
