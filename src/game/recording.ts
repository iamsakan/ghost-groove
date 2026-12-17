import { LOOP_STEPS } from '../config.ts';
import { clamp, lerp, type Point } from './math.ts';

/** A dot collected during a loop. Ghosts replay its note at the same step. */
export interface Pickup {
  step: number;
  note: number;
}

/**
 * Everything the player did in one loop: one position per simulation step, plus the pickups.
 *
 * Because the simulation always runs at the same number of steps per second, replaying is
 * simply a matter of reading the position stored for the current step.
 */
export class Recording {
  readonly pickups: Pickup[] = [];
  private readonly xs = new Float32Array(LOOP_STEPS);
  private readonly ys = new Float32Array(LOOP_STEPS);
  private recordedSteps = 0;

  get length(): number {
    return this.recordedSteps;
  }

  add(position: Point): void {
    if (this.recordedSteps >= LOOP_STEPS) return;
    this.xs[this.recordedSteps] = position.x;
    this.ys[this.recordedSteps] = position.y;
    this.recordedSteps += 1;
  }

  addPickup(note: number): void {
    this.pickups.push({ step: this.recordedSteps, note });
  }

  /**
   * Position at a step. Fractions fall between two recorded positions, which drawing uses to stay
   * smooth on any screen. Steps outside the recording give its first or last position.
   */
  positionAt(step: number): Point {
    const last = Math.max(0, this.recordedSteps - 1);
    const clamped = clamp(step, 0, last);
    const before = Math.floor(clamped);
    const after = Math.min(before + 1, last);
    const t = clamped - before;
    return {
      x: lerp(this.xs[before]!, this.xs[after]!, t),
      y: lerp(this.ys[before]!, this.ys[after]!, t),
    };
  }

  /** Distance moved during one step. Drives the waveform on the rim. */
  movementAt(step: number): number {
    if (step < 1 || step >= this.recordedSteps) return 0;
    return Math.hypot(this.xs[step]! - this.xs[step - 1]!, this.ys[step]! - this.ys[step - 1]!);
  }
}
