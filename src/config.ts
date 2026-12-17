/**
 * Every number that affects how the game feels.
 *
 * Distances are in world units: the arena has a radius of 180 units, which is close to
 * 180 CSS pixels on a typical phone. Times are in seconds. Speeds are units per second.
 *
 * After changing anything here, run `npm run balance` to see what it does to run length.
 */

/** Simulation steps per second. Independent of the screen's refresh rate. */
export const STEPS_PER_SECOND = 120;

export const ARENA_RADIUS = 180;

export const TUNING = {
  /** Length of one loop, and so the length of every ghost's path. */
  loopSeconds: 8,

  orb: {
    radius: 9,
    /** Also the top speed of every ghost, so a higher value makes the game harder. */
    maxSpeed: 460,
    /** How eagerly the orb closes the gap to the finger. Higher is snappier. */
    followRate: 26,
  },

  input: {
    /** Orb movement per unit of finger movement. */
    dragGain: 1.35,
    keyboardSpeed: 300,
  },

  ghost: {
    startRadius: 7,
    /** Added to the radius every loop, up to maxRadius. */
    growthPerLoop: 1.2,
    maxRadius: 24,
    /** At the start of each loop ghosts are outlines that cannot hurt, for this long. */
    harmlessSeconds: 1,
    /** Below 1 the visible shapes must overlap a little before it counts as a hit. */
    hitForgiveness: 0.75,
    /** A gap smaller than this counts as a near miss. */
    nearMissGap: 7,
  },

  dots: {
    radius: 6,
    /** Extra reach when collecting, so dots never feel stingy. */
    pickupReach: 5,
    countOnScreen: 3,
    /** Distance from the orb to the very first dot of a run. */
    firstDotDistance: 52,
    minDistanceFromOrb: 70,
    minDistanceBetween: 55,
    /** Dots keep this far from the rim. */
    rimMargin: 22,
    /** From this many ghosts on, some dots are placed on a ghost's path. */
    contestedFromGhosts: 4,
    contestedChance: 0.4,
  },

  eraser: {
    radius: 9,
    /** Never appears with fewer ghosts than this. */
    minGhosts: 3,
    /** Loops that must pass after one eraser before the next can appear. */
    cooldownLoops: 1,
    /** Chance per loop once the cooldown is over. */
    chancePerLoop: 0.6,
    lifeSeconds: 6,
  },
} as const;

export const LOOP_STEPS = TUNING.loopSeconds * STEPS_PER_SECOND;
export const HARMLESS_STEPS = TUNING.ghost.harmlessSeconds * STEPS_PER_SECOND;
