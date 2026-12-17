import { ARENA_RADIUS, LOOP_STEPS } from '../config.ts';
import type { Recording } from '../game/recording.ts';
import { COLOURS } from './theme.ts';
import { loopAngle, WAVE_BARS, waveform } from './waveform.ts';

const INNER = ARENA_RADIUS + 5;
const MIN_BAR = 1.5;
const MAX_BAR = 11;
const MARK_RADIUS = 3.4;

/**
 * The rim is the clock of the game. It records the current loop as a waveform, with a mint mark for
 * every dot. When the circle is complete, the loop becomes a ghost.
 */
export function drawRim(
  context: CanvasRenderingContext2D,
  recording: Recording,
  step: number,
  colour: string,
  flash: number,
): void {
  const levels = waveform(recording);
  const currentBar = Math.floor((step / LOOP_STEPS) * WAVE_BARS);

  context.lineCap = 'round';
  context.lineWidth = 2;

  context.strokeStyle = COLOURS.groove;
  context.globalAlpha = 0.16 + flash * 0.5;
  context.beginPath();
  for (let bar = currentBar; bar < WAVE_BARS; bar++) addBar(context, bar, MIN_BAR + flash * 7);
  context.stroke();

  context.strokeStyle = colour;
  context.globalAlpha = 0.9;
  context.beginPath();
  for (let bar = 0; bar < currentBar; bar++) {
    addBar(context, bar, MIN_BAR + levels[bar]! * (MAX_BAR - MIN_BAR));
  }
  context.stroke();

  context.globalAlpha = 1;
  context.fillStyle = COLOURS.dot;
  context.beginPath();
  for (const pickup of recording.pickups) {
    const angle = loopAngle(pickup.step);
    const x = Math.cos(angle) * (INNER + MAX_BAR / 2);
    const y = Math.sin(angle) * (INNER + MAX_BAR / 2);
    context.moveTo(x + MARK_RADIUS, y);
    context.arc(x, y, MARK_RADIUS, 0, Math.PI * 2);
  }
  context.fill();

  drawNeedle(context, loopAngle(step), colour);
}

function addBar(context: CanvasRenderingContext2D, bar: number, length: number): void {
  const angle = loopAngle((bar / WAVE_BARS) * LOOP_STEPS);
  context.moveTo(Math.cos(angle) * INNER, Math.sin(angle) * INNER);
  context.lineTo(Math.cos(angle) * (INNER + length), Math.sin(angle) * (INNER + length));
}

function drawNeedle(context: CanvasRenderingContext2D, angle: number, colour: string): void {
  const start = INNER - 3;
  const end = INNER + MAX_BAR + 2;
  context.strokeStyle = colour;
  context.lineWidth = 3.5;
  context.beginPath();
  context.moveTo(Math.cos(angle) * start, Math.sin(angle) * start);
  context.lineTo(Math.cos(angle) * end, Math.sin(angle) * end);
  context.stroke();
}
