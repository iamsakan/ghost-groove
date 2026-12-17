import { TUNING } from '../config.ts';
import { clamp, type Point } from '../game/math.ts';
import { COLOURS } from './theme.ts';

const CYCLE_SECONDS = 1.9;
/** Moments within one cycle, from 0 to 1. */
const PRESS_END = 0.18;
const DRAG_END = 0.68;

function smooth(t: number): number {
  return t * t * (3 - 2 * t);
}

/**
 * Shows the controls without words: a fingertip under the arena presses and drags, and a faint
 * copy of the orb makes the same movement.
 */
export function drawGestureHint(
  context: CanvasRenderingContext2D,
  orb: Point,
  movement: Point,
  fingerStart: Point,
  seconds: number,
  colour: string,
): void {
  const t = (seconds % CYCLE_SECONDS) / CYCLE_SECONDS;
  const pressed = clamp(t / PRESS_END, 0, 1);
  const drag = smooth(clamp((t - PRESS_END) / (DRAG_END - PRESS_END), 0, 1));
  const opacity = clamp(t / 0.1, 0, 1) * clamp((1 - t) / 0.15, 0, 1);
  const finger = {
    x: fingerStart.x + (movement.x * drag) / TUNING.input.dragGain,
    y: fingerStart.y + (movement.y * drag) / TUNING.input.dragGain,
  };

  context.lineCap = 'round';
  context.strokeStyle = COLOURS.groove;
  context.globalAlpha = 0.22 * opacity;
  context.lineWidth = 16;
  context.beginPath();
  context.moveTo(fingerStart.x, fingerStart.y);
  context.lineTo(finger.x, finger.y);
  context.stroke();

  context.globalAlpha = opacity;
  context.lineWidth = 2.5;
  context.beginPath();
  context.arc(finger.x, finger.y, 22 - 6 * pressed, 0, Math.PI * 2);
  context.stroke();

  context.globalAlpha = 0.85 * opacity * pressed;
  context.fillStyle = COLOURS.groove;
  context.beginPath();
  context.arc(finger.x, finger.y, 11, 0, Math.PI * 2);
  context.fill();

  if (drag > 0) {
    context.globalAlpha = 0.6 * opacity;
    context.strokeStyle = colour;
    context.lineWidth = 2;
    context.beginPath();
    context.arc(
      orb.x + movement.x * drag,
      orb.y + movement.y * drag,
      TUNING.orb.radius,
      0,
      Math.PI * 2,
    );
    context.stroke();
  }
  context.globalAlpha = 1;
}
