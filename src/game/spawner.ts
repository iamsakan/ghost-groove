import { ARENA_RADIUS, LOOP_STEPS, TUNING } from '../config.ts';
import { ghostPosition, type Ghost } from './ghost.ts';
import { clampToCircle, distance, type Point } from './math.ts';
import type { Random } from './random.ts';

const SPAWN_RADIUS = ARENA_RADIUS - TUNING.dots.rimMargin;
const MAX_ATTEMPTS = 30;

function randomPointInArena(random: Random): Point {
  // The square root spreads points evenly. Without it they would crowd the centre.
  const radius = SPAWN_RADIUS * Math.sqrt(random());
  const angle = random() * Math.PI * 2;
  return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius };
}

function randomPointOnGhostPath(random: Random, ghosts: readonly Ghost[]): Point {
  const ghost = ghosts[Math.floor(random() * ghosts.length)]!;
  return clampToCircle(ghostPosition(ghost, random() * LOOP_STEPS), SPAWN_RADIUS);
}

/**
 * Finds a place for a new dot: away from the orb, so it has to be earned, and away from other
 * dots, so the player has a choice. Later in a run some dots are placed on ghost paths.
 */
export function findDotPosition(
  random: Random,
  orb: Point,
  others: readonly Point[],
  ghosts: readonly Ghost[],
): Point {
  const { contestedFromGhosts, contestedChance, minDistanceFromOrb, minDistanceBetween } = TUNING.dots;
  const contested = ghosts.length >= contestedFromGhosts && random() < contestedChance;

  let candidate: Point = { x: 0, y: 0 };
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    candidate = contested ? randomPointOnGhostPath(random, ghosts) : randomPointInArena(random);
    const farFromOrb = distance(candidate, orb) >= minDistanceFromOrb;
    const farFromOthers = others.every((other) => distance(candidate, other) >= minDistanceBetween);
    if (farFromOrb && farFromOthers) return candidate;
  }
  // Crowded arena: the last candidate is good enough.
  return candidate;
}
