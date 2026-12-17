import { ARENA_RADIUS, HARMLESS_STEPS, LOOP_STEPS, STEPS_PER_SECOND, TUNING } from '../config.ts';
import { ghostPosition, ghostRadius, type Ghost } from './ghost.ts';
import { clampToCircle, distance, type Point } from './math.ts';
import type { Random } from './random.ts';
import type { World } from './world.ts';

/** How well the simulated player plays. */
export interface Skill {
  /** Movement speed while chasing dots. */
  speed: number;
  /** Seconds between decisions, similar to human reaction time. */
  reactionSeconds: number;
  /** How far ahead it foresees ghosts, in seconds. */
  lookaheadSeconds: number;
  /** Chance per decision of overlooking a ghost completely. */
  blindness: number;
}

const DIRECTIONS = 16;
const CHECKS_PER_LOOKAHEAD = 20;
const SAFETY_GAP = 6;

/**
 * Plays the game by itself. It is used for the living background of the menu, and by
 * `npm run balance` to measure how hard the game is for players of different skill.
 */
export class Autopilot {
  private readonly skill: Skill;
  private readonly random: Random;
  private stepsUntilDecision = 0;
  private direction: Point = { x: 0, y: -1 };

  constructor(skill: Skill, random: Random) {
    this.skill = skill;
    this.random = random;
  }

  /** Call once before every `world.step()`. */
  steer(world: World): void {
    if (this.stepsUntilDecision <= 0) {
      this.direction = this.chooseDirection(world);
      this.stepsUntilDecision = this.skill.reactionSeconds * STEPS_PER_SECOND;
    }
    this.stepsUntilDecision -= 1;
    const travel = this.skill.speed / STEPS_PER_SECOND;
    world.steer(this.direction.x * travel, this.direction.y * travel);
  }

  private chooseDirection(world: World): Point {
    const goal = this.chooseGoal(world);
    const noticed = world.ghosts.filter(() => this.random() >= this.skill.blindness);

    // Standing still is always an option, which is what makes it wait for a gap.
    const options: Point[] = [{ x: 0, y: 0 }];
    const goalAngle = Math.atan2(goal.y - world.orb.y, goal.x - world.orb.x);
    for (let i = 0; i < DIRECTIONS; i++) {
      const angle = goalAngle + (i / DIRECTIONS) * Math.PI * 2;
      options.push({ x: Math.cos(angle), y: Math.sin(angle) });
    }

    let best = options[0]!;
    let bestCost = Infinity;
    for (const option of options) {
      const cost = this.costOf(option, world, goal, noticed);
      if (cost < bestCost) {
        best = option;
        bestCost = cost;
      }
    }
    return best;
  }

  private chooseGoal(world: World): Point {
    if (world.eraser) return world.eraser;
    return world.dots.reduce((nearest, dot) =>
      distance(dot, world.orb) < distance(nearest, world.orb) ? dot : nearest,
    );
  }

  /** Distance left to the goal, plus a large penalty for every foreseen hit. */
  private costOf(direction: Point, world: World, goal: Point, ghosts: Ghost[]): number {
    const { speed, lookaheadSeconds } = this.skill;
    const goalDistance = distance(world.orb, goal);
    let penalty = 0;

    for (let i = 1; i <= CHECKS_PER_LOOKAHEAD; i++) {
      const seconds = (i / CHECKS_PER_LOOKAHEAD) * lookaheadSeconds;
      const travel = Math.min(speed * seconds, goalDistance);
      const position = clampToCircle(
        { x: world.orb.x + direction.x * travel, y: world.orb.y + direction.y * travel },
        ARENA_RADIUS - TUNING.orb.radius,
      );

      const step = (world.loopStep + seconds * STEPS_PER_SECOND) % LOOP_STEPS;
      if (step < HARMLESS_STEPS) continue;
      for (const ghost of ghosts) {
        const reach = ghostRadius(ghost) + TUNING.orb.radius + SAFETY_GAP;
        // Danger that is closer in time matters more.
        if (distance(position, ghostPosition(ghost, step)) < reach) penalty += 1000 / i;
      }
    }

    const reachable = Math.min(goalDistance, speed * this.skill.reactionSeconds);
    const next = {
      x: world.orb.x + direction.x * reachable,
      y: world.orb.y + direction.y * reachable,
    };
    return distance(next, goal) + penalty;
  }
}
