import { STEPS_PER_SECOND } from '../config.ts';

/** After a long gap (a slow frame, a hidden tab) the game skips time instead of racing to catch up. */
const MAX_FRAME_SECONDS = 0.1;

/**
 * Runs the game with a fixed timestep. `step` is called exactly STEPS_PER_SECOND times per second
 * on average, no matter whether the screen shows 60, 90 or 120 frames. `draw` is called once per
 * frame and learns how far it is between two steps.
 */
export function startLoop(
  step: () => void,
  draw: (blend: number, frameSeconds: number) => void,
): void {
  let previousTime = performance.now();
  let pendingSteps = 0;

  const frame = (time: number): void => {
    const frameSeconds = Math.min(MAX_FRAME_SECONDS, Math.max(0, (time - previousTime) / 1000));
    previousTime = time;

    pendingSteps += frameSeconds * STEPS_PER_SECOND;
    while (pendingSteps >= 1) {
      step();
      pendingSteps -= 1;
    }
    draw(pendingSteps, frameSeconds);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
