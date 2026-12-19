import { ARENA_RADIUS, HARMLESS_STEPS, LOOP_STEPS, STEPS_PER_SECOND, TUNING } from '../config.ts';
import { ghostPosition, ghostRadius, type Ghost } from './ghost.ts';
import { circlesTouch, clamp, clampToCircle, distance, type Point } from './math.ts';
import { createRandom, deriveSeed, type Random } from './random.ts';
import { Recording } from './recording.ts';
import { findDotPosition } from './spawner.ts';

export interface Dot extends Point {
  id: number;
}

export interface Eraser extends Point {
  stepsLeft: number;
}

/** What happened in the simulation. Sound, effects and haptics react to these. */
export type GameEvent =
  | { type: 'dotCollected'; at: Point; note: number }
  | { type: 'ghostNote'; at: Point; note: number }
  | { type: 'loopClosed'; newGhost: boolean }
  | { type: 'eraserAppeared' }
  | { type: 'ghostErased'; at: Point; ghost: Ghost }
  | { type: 'nearMiss'; at: Point }
  | { type: 'died'; at: Point; ghost: Ghost };

/**
 * - waiting: nothing moves until the player does (start of a run, and after a pause)
 * - playing: the clock is running
 * - dead: the run is over
 */
export type Phase = 'waiting' | 'playing' | 'dead';

/** Dots higher up in the arena play higher notes. */
export const NOTE_COUNT = 10;

export function noteForHeight(y: number): number {
  const height = (ARENA_RADIUS - y) / (2 * ARENA_RADIUS);
  return clamp(Math.floor(height * NOTE_COUNT), 0, NOTE_COUNT - 1);
}

const STEP_SECONDS = 1 / STEPS_PER_SECOND;
const ORB_LIMIT = ARENA_RADIUS - TUNING.orb.radius;
/** Dots use streams 1, 2, 3 and so on, one per dot. The eraser has a stream of its own. */
const ERASER_STREAM = 0;

/**
 * The rules of the game and nothing else: no drawing, no sound, no browser APIs.
 * Call `step()` a fixed number of times per second and read the public fields.
 */
export class World {
  phase: Phase = 'waiting';
  orb: Point = { x: 0, y: 0 };
  /** Where the orb was one step ago, so drawing can blend between steps. */
  previousOrb: Point = { x: 0, y: 0 };
  ghosts: Ghost[] = [];
  dots: Dot[] = [];
  eraser: Eraser | null = null;
  /** The current step within the loop, from 0 to LOOP_STEPS - 1. */
  loopStep = 0;
  /** The loop being recorded right now. */
  recording = new Recording();
  /** Every finished loop that left a ghost, including ghosts erased since. */
  history: Recording[] = [];
  score = 0;
  ghostsSurvived = 0;
  killer: Ghost | null = null;
  /** Two runs with the same seed get the same dots and erasers, as far as their play allows. */
  readonly seed: number;

  private readonly eraserRandom: Random;
  private dotsPlaced = 0;
  private target: Point = { x: 0, y: 0 };
  private events: GameEvent[] = [];
  private nextId = 1;
  private loopsSinceEraser = 0;
  /** Ghosts that already gave a near miss in this loop. */
  private nearMissed = new Set<number>();

  constructor(seed: number) {
    this.seed = seed >>> 0;
    this.eraserRandom = createRandom(deriveSeed(this.seed, ERASER_STREAM));
    const firstDot = { x: 0, y: -TUNING.dots.firstDotDistance };
    this.dots.push({ id: this.nextId++, ...firstDot });
    this.dotsPlaced = 1;
    this.refillDots();
  }

  /** Moves the point the orb is heading for. Distances are in world units. */
  steer(dx: number, dy: number): void {
    this.target = clampToCircle({ x: this.target.x + dx, y: this.target.y + dy }, ORB_LIMIT);
  }

  /** Stops the clock until the player moves again. Used after a pause. */
  waitForInput(): void {
    if (this.phase !== 'playing') return;
    this.phase = 'waiting';
    this.target = { ...this.orb };
    this.previousOrb = { ...this.orb };
  }

  /** Returns the events since the last call and clears the list. */
  takeEvents(): GameEvent[] {
    const events = this.events;
    this.events = [];
    return events;
  }

  get ghostsAreHarmless(): boolean {
    return this.loopStep < HARMLESS_STEPS;
  }

  step(): void {
    if (this.phase === 'dead') return;
    if (this.phase === 'waiting') {
      if (distance(this.orb, this.target) < 0.5) return;
      this.phase = 'playing';
    }

    this.moveOrb();
    this.recording.add(this.orb);
    this.collectDots();
    this.updateEraser();
    this.playGhostNotes();
    this.checkGhostHits();
    if (this.killer) return;

    this.loopStep += 1;
    if (this.loopStep === LOOP_STEPS) this.closeLoop();
  }

  private moveOrb(): void {
    const { followRate, maxSpeed } = TUNING.orb;
    const gap = distance(this.orb, this.target);
    this.previousOrb = this.orb;
    if (gap === 0) return;

    // Close a fixed share of the gap each step, but never faster than the top speed.
    const travel = Math.min(gap * followRate * STEP_SECONDS, maxSpeed * STEP_SECONDS);
    this.orb = {
      x: this.orb.x + ((this.target.x - this.orb.x) / gap) * travel,
      y: this.orb.y + ((this.target.y - this.orb.y) / gap) * travel,
    };
  }

  private collectDots(): void {
    const { radius, pickupReach } = TUNING.dots;
    const collected = this.dots.filter((dot) =>
      circlesTouch(this.orb, TUNING.orb.radius, dot, radius + pickupReach),
    );
    if (collected.length === 0) return;

    this.dots = this.dots.filter((dot) => !collected.includes(dot));
    for (const dot of collected) {
      const note = noteForHeight(dot.y);
      this.score += 1;
      this.recording.addPickup(note);
      this.events.push({ type: 'dotCollected', at: { x: dot.x, y: dot.y }, note });
    }
    this.refillDots();
  }

  /**
   * Every dot draws from its own random stream. With one shared stream, a dot that needed a few
   * more tries would shift every later dot, and two players on the same seed would soon see
   * completely different dots. This way the tenth dot always tries the same places first.
   */
  private refillDots(): void {
    while (this.dots.length < TUNING.dots.countOnScreen) {
      this.dotsPlaced += 1;
      const random = createRandom(deriveSeed(this.seed, this.dotsPlaced));
      const position = findDotPosition(random, this.orb, this.dots, this.ghosts);
      this.dots.push({ id: this.nextId++, ...position });
    }
  }

  private updateEraser(): void {
    const eraser = this.eraser;
    if (!eraser) return;

    if (circlesTouch(this.orb, TUNING.orb.radius, eraser, TUNING.eraser.radius + TUNING.dots.pickupReach)) {
      this.eraser = null;
      const oldest = this.ghosts.shift();
      if (oldest) {
        this.events.push({ type: 'ghostErased', at: ghostPosition(oldest, this.loopStep), ghost: oldest });
      }
      return;
    }
    eraser.stepsLeft -= 1;
    if (eraser.stepsLeft <= 0) this.eraser = null;
  }

  private playGhostNotes(): void {
    for (const ghost of this.ghosts) {
      for (const pickup of ghost.recording.pickups) {
        if (pickup.step !== this.loopStep) continue;
        this.events.push({ type: 'ghostNote', at: ghostPosition(ghost, this.loopStep), note: pickup.note });
      }
    }
  }

  private checkGhostHits(): void {
    if (this.ghostsAreHarmless) return;
    const orbRadius = TUNING.orb.radius;

    for (const ghost of this.ghosts) {
      const position = ghostPosition(ghost, this.loopStep);
      const radius = ghostRadius(ghost);
      if (circlesTouch(this.orb, orbRadius, position, radius, TUNING.ghost.hitForgiveness)) {
        this.killer = ghost;
        this.phase = 'dead';
        this.events.push({ type: 'died', at: { ...this.orb }, ghost });
        return;
      }
      const isClose = circlesTouch(this.orb, orbRadius, position, radius + TUNING.ghost.nearMissGap);
      if (isClose && !this.nearMissed.has(ghost.id)) {
        this.nearMissed.add(ghost.id);
        this.events.push({ type: 'nearMiss', at: position });
      }
    }
  }

  private closeLoop(): void {
    for (const ghost of this.ghosts) {
      // A ghost is survived once, when it finishes its first full loop.
      if (ghost.age === 0) this.ghostsSurvived += 1;
      ghost.age += 1;
    }

    // A loop without a single dot leaves nothing behind, so hiding earns nothing.
    const newGhost = this.recording.pickups.length > 0;
    if (newGhost) {
      this.ghosts.push({ id: this.nextId++, recording: this.recording, age: 0 });
      this.history.push(this.recording);
    }

    this.recording = new Recording();
    this.loopStep = 0;
    this.nearMissed.clear();
    this.maybeSpawnEraser();
    this.events.push({ type: 'loopClosed', newGhost });
  }

  private maybeSpawnEraser(): void {
    const { minGhosts, cooldownLoops, chancePerLoop, lifeSeconds } = TUNING.eraser;
    this.loopsSinceEraser += 1;
    if (this.eraser || this.ghosts.length < minGhosts) return;
    if (this.loopsSinceEraser <= cooldownLoops || this.eraserRandom() >= chancePerLoop) return;

    this.loopsSinceEraser = 0;
    const position = findDotPosition(this.eraserRandom, this.orb, this.dots, this.ghosts);
    this.eraser = { ...position, stepsLeft: lifeSeconds * STEPS_PER_SECOND };
    this.events.push({ type: 'eraserAppeared' });
  }
}
