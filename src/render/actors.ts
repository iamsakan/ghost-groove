import { HARMLESS_STEPS, STEPS_PER_SECOND, TUNING } from '../config.ts';
import { ghostPosition, ghostRadius, type Ghost } from '../game/ghost.ts';
import { clamp, type Point } from '../game/math.ts';
import type { Dot, Eraser } from '../game/world.ts';
import { COLOURS } from './theme.ts';

const FULL_CIRCLE = Math.PI * 2;
const TAIL_STEPS = 0.32 * STEPS_PER_SECOND;
const TAIL_POINTS = 10;
const HINT_STEPS = 0.5 * STEPS_PER_SECOND;
const HINT_PARTS = 8;
const POP_SECONDS = 0.28;
const PATH_STEP = 6;

type Context = CanvasRenderingContext2D;

function circle(context: Context, at: Point, radius: number): void {
  context.beginPath();
  context.arc(at.x, at.y, Math.max(0, radius), 0, FULL_CIRCLE);
}

/** Grows from 0 to 1 with a small overshoot, for things that pop into view. */
function popScale(age: number): number {
  const t = clamp(age / POP_SECONDS, 0, 1) - 1;
  return 1 + 2.7 * t ** 3 + 1.7 * t ** 2;
}

/** A soft glow, drawn once per colour and reused. Canvas shadows are far too slow on phones. */
function createGlow(colour: string): HTMLCanvasElement {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d')!;
  const fade = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  fade.addColorStop(0, 'rgba(0, 0, 0, 0.5)');
  fade.addColorStop(0.4, 'rgba(0, 0, 0, 0.16)');
  fade.addColorStop(1, 'rgba(0, 0, 0, 0)');
  context.fillStyle = fade;
  context.fillRect(0, 0, size, size);
  // Replace the black with the colour but keep the transparency.
  context.globalCompositeOperation = 'source-in';
  context.fillStyle = colour;
  context.fillRect(0, 0, size, size);
  return canvas;
}

const glows = new Map<string, HTMLCanvasElement>();

function drawGlow(context: Context, at: Point, radius: number, colour: string): void {
  let glow = glows.get(colour);
  if (!glow) {
    glow = createGlow(colour);
    glows.set(colour, glow);
  }
  context.drawImage(glow, at.x - radius, at.y - radius, radius * 2, radius * 2);
}

export function drawDot(context: Context, dot: Dot, age: number, seconds: number): void {
  const pulse = 1 + 0.08 * Math.sin(seconds * 4 + dot.id);
  const radius = TUNING.dots.radius * popScale(age) * pulse;
  drawGlow(context, dot, radius * 3.6, COLOURS.dot);
  context.fillStyle = COLOURS.dot;
  circle(context, dot, radius);
  context.fill();
}

/** The eraser is a diamond. The ring around it shows how long it will stay. */
export function drawEraser(context: Context, eraser: Eraser, seconds: number): void {
  const left = eraser.stepsLeft / (TUNING.eraser.lifeSeconds * STEPS_PER_SECOND);
  const age = (1 - left) * TUNING.eraser.lifeSeconds;
  const size = TUNING.eraser.radius * popScale(age) * (1.1 + 0.1 * Math.sin(seconds * 5));

  drawGlow(context, eraser, size * 3.2, COLOURS.eraser);
  context.fillStyle = COLOURS.eraser;
  context.beginPath();
  context.moveTo(eraser.x, eraser.y - size);
  context.lineTo(eraser.x + size, eraser.y);
  context.lineTo(eraser.x, eraser.y + size);
  context.lineTo(eraser.x - size, eraser.y);
  context.closePath();
  context.fill();

  context.strokeStyle = COLOURS.eraser;
  context.lineWidth = 2;
  context.beginPath();
  context.arc(eraser.x, eraser.y, size + 7, -Math.PI / 2, -Math.PI / 2 + left * FULL_CIRCLE);
  context.stroke();
}

/**
 * A ghost: where it was (fading tail), where it is (thick ring), where it will be (dotted line).
 * `step` is the moment in the loop. `marked` shows that the eraser on screen would remove it.
 */
export function drawGhost(context: Context, ghost: Ghost, step: number, marked: boolean): void {
  const position = ghostPosition(ghost, step);
  const radius = ghostRadius(ghost);
  const arrival = clamp(step / HARMLESS_STEPS, 0, 1);

  drawHint(context, ghost, step);
  context.strokeStyle = COLOURS.ghost;
  if (arrival < 1) {
    // Harmless: only an outline, with a ring closing in as a countdown.
    context.globalAlpha = 0.35 + 0.3 * arrival;
    context.lineWidth = 1.4;
    circle(context, position, radius);
    context.stroke();
    context.globalAlpha = 0.6 * arrival;
    circle(context, position, radius + 26 * (1 - arrival));
    context.stroke();
  } else {
    const tail = Array.from({ length: TAIL_POINTS }, (_, index) =>
      ghostPosition(ghost, step - (index / (TAIL_POINTS - 1)) * TAIL_STEPS),
    );
    drawTail(context, tail, radius * 1.6, COLOURS.ghost);
    context.globalAlpha = 1;
    context.fillStyle = COLOURS.ghostCore;
    context.lineWidth = 3.4;
    circle(context, position, radius - 1.2);
    context.fill();
    context.stroke();
    if (radius > 12) {
      context.globalAlpha = 0.55;
      context.lineWidth = 1.4;
      circle(context, position, radius - 6);
      context.stroke();
    }
  }

  if (marked) {
    context.globalAlpha = 0.9;
    context.strokeStyle = COLOURS.eraser;
    context.lineWidth = 2;
    context.setLineDash([5, 5]);
    circle(context, position, radius + 6);
    context.stroke();
    context.setLineDash([]);
  }
  context.globalAlpha = 1;
}

/** Draws a soft shape that follows the points and gets narrower towards the last one. */
function drawTail(context: Context, points: readonly Point[], width: number, colour: string): void {
  const left: Point[] = [];
  const right: Point[] = [];
  for (let i = 0; i < points.length; i++) {
    const before = points[Math.max(0, i - 1)]!;
    const after = points[Math.min(points.length - 1, i + 1)]!;
    const length = Math.hypot(after.x - before.x, after.y - before.y);
    if (length < 0.01) continue;
    const half = (width / 2) * (1 - i / points.length);
    const sideX = (-(after.y - before.y) / length) * half;
    const sideY = ((after.x - before.x) / length) * half;
    left.push({ x: points[i]!.x + sideX, y: points[i]!.y + sideY });
    right.push({ x: points[i]!.x - sideX, y: points[i]!.y - sideY });
  }
  context.fillStyle = colour;
  context.globalAlpha = 0.32;
  context.beginPath();
  for (const point of [...left, ...right.reverse()]) context.lineTo(point.x, point.y);
  context.fill();
  context.globalAlpha = 1;
}

function drawHint(context: Context, ghost: Ghost, step: number): void {
  context.strokeStyle = COLOURS.ghost;
  context.globalAlpha = 0.7;
  context.lineWidth = 2;
  context.lineCap = 'round';
  context.setLineDash([1, 5]);
  context.beginPath();
  for (let part = 0; part <= HINT_PARTS; part++) {
    const at = ghostPosition(ghost, step + (part / HINT_PARTS) * HINT_STEPS);
    context.lineTo(at.x, at.y);
  }
  context.stroke();
  context.setLineDash([]);
}

/**
 * The path that led a ghost to its position at `untilStep`, drawn backwards from there so the eye
 * follows it to where it came from. `share` is how much of it is visible, from 0 to 1.
 */
export function drawGhostPath(context: Context, ghost: Ghost, untilStep: number, share: number): void {
  context.strokeStyle = COLOURS.ghost;
  context.globalAlpha = 0.85;
  context.lineWidth = 2.4;
  context.lineJoin = 'round';
  context.beginPath();
  for (let step = untilStep; step >= untilStep * (1 - share); step -= PATH_STEP) {
    const at = ghostPosition(ghost, step);
    context.lineTo(at.x, at.y);
  }
  context.stroke();
  context.globalAlpha = 1;
}

/** The orb, slightly stretched in the direction of movement, with a short trail. */
export function drawOrb(context: Context, at: Point, trail: readonly Point[], colour: string): void {
  const radius = TUNING.orb.radius;
  drawTail(context, [at, ...trail], radius * 1.7, colour);
  drawGlow(context, at, radius * 4.2, colour);

  const previous = trail[0] ?? at;
  const dx = at.x - previous.x;
  const dy = at.y - previous.y;
  const stretch = Math.min(0.28, Math.hypot(dx, dy) * 0.018);
  context.save();
  context.translate(at.x, at.y);
  context.rotate(Math.atan2(dy, dx));
  context.scale(1 + stretch, 1 - stretch);
  context.fillStyle = colour;
  circle(context, { x: 0, y: 0 }, radius);
  context.fill();
  context.restore();
}
