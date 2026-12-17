import { ARENA_RADIUS, LOOP_STEPS } from '../config.ts';
import type { Recording } from '../game/recording.ts';
import { COLOURS } from './theme.ts';
import { loopAngle, WAVE_BARS, waveform } from './waveform.ts';

/** The round label in the middle of the finished record. The same size is used in style.css. */
const LABEL_RADIUS = 62;
const OUTER_GROOVE = ARENA_RADIUS - 12;
const MAX_SPACING = 13;

export interface Groove {
  recording: Recording;
  colour: string;
  opacity: number;
  width: number;
}

/** Draws one ring per loop, the first loop on the outside, like the tracks of a record. */
export function drawGrooves(context: CanvasRenderingContext2D, grooves: readonly Groove[]): void {
  const space = OUTER_GROOVE - LABEL_RADIUS - 8;
  const spacing = Math.min(MAX_SPACING, space / Math.max(1, grooves.length));
  grooves.forEach((groove, index) => {
    drawGroove(context, groove, OUTER_GROOVE - index * spacing, spacing * 0.42);
  });
  context.globalAlpha = 1;
}

function drawGroove(
  context: CanvasRenderingContext2D,
  groove: Groove,
  radius: number,
  amplitude: number,
): void {
  const { recording } = groove;
  const levels = waveform(recording);
  const recordedBars = Math.ceil((recording.length / LOOP_STEPS) * WAVE_BARS);

  context.globalAlpha = groove.opacity;
  context.strokeStyle = groove.colour;
  context.lineWidth = groove.width;
  context.lineJoin = 'round';
  context.beginPath();
  for (let bar = 0; bar < recordedBars; bar++) {
    // Alternating in and out turns the speed into a sound wave.
    const offset = levels[bar]! * amplitude * (bar % 2 === 0 ? 1 : -1);
    const angle = loopAngle((bar / WAVE_BARS) * LOOP_STEPS);
    context.lineTo(Math.cos(angle) * (radius + offset), Math.sin(angle) * (radius + offset));
  }
  // The last loop of a run is cut short, so its ring stays open.
  if (recording.length === LOOP_STEPS) context.closePath();
  context.stroke();

  context.fillStyle = COLOURS.dot;
  context.beginPath();
  for (const pickup of recording.pickups) {
    const angle = loopAngle(pickup.step);
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    context.moveTo(x + 2, y);
    context.arc(x, y, 2, 0, Math.PI * 2);
  }
  context.fill();
}
