import { LOOP_STEPS, STEPS_PER_SECOND, TUNING } from '../config.ts';
import { clamp } from '../game/math.ts';
import type { Recording } from '../game/recording.ts';

/** A loop is shown as this many bars around the circle. */
export const WAVE_BARS = 120;

const STEPS_PER_BAR = LOOP_STEPS / WAVE_BARS;
const TOP_MOVEMENT = TUNING.orb.maxSpeed / STEPS_PER_SECOND;

/** Angle of a moment in the loop. The loop starts at the top and runs clockwise. */
export function loopAngle(step: number): number {
  return (step / LOOP_STEPS) * Math.PI * 2 - Math.PI / 2;
}

/** Movement speed over the loop, as bars from 0 to 1. */
export function waveform(recording: Recording): number[] {
  return Array.from({ length: WAVE_BARS }, (_, bar) => {
    let total = 0;
    for (let i = 0; i < STEPS_PER_BAR; i++) total += recording.movementAt(bar * STEPS_PER_BAR + i);
    const average = total / STEPS_PER_BAR / TOP_MOVEMENT;
    // The square root makes slow movement visible too.
    return Math.sqrt(clamp(average, 0, 1));
  });
}
