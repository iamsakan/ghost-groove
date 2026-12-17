import { TUNING } from '../config.ts';
import type { Point } from './math.ts';
import type { Recording } from './recording.ts';

/** A past loop of the player, repeating forever. */
export interface Ghost {
  id: number;
  recording: Recording;
  /** Full loops this ghost has already played. */
  age: number;
}

/** Ghosts grow with age, so the oldest one is always the biggest threat. */
export function ghostRadius(ghost: Ghost): number {
  const { startRadius, growthPerLoop, maxRadius } = TUNING.ghost;
  return Math.min(maxRadius, startRadius + ghost.age * growthPerLoop);
}

export function ghostPosition(ghost: Ghost, step: number): Point {
  return ghost.recording.positionAt(step);
}
