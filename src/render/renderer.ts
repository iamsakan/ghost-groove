import { ARENA_RADIUS, STEPS_PER_SECOND, TUNING } from '../config.ts';
import { clamp, clampToCircle, distance, lerp, type Point } from '../game/math.ts';
import type { World } from '../game/world.ts';
import { drawDot, drawEraser, drawGhost, drawGhostPath, drawOrb } from './actors.ts';
import { Background } from './background.ts';
import { Effects } from './effects.ts';
import { drawGestureHint } from './gestureHint.ts';
import { drawGrooves } from './record.ts';
import { drawRim } from './rim.ts';
import { COLOURS } from './theme.ts';
import type { View } from './view.ts';

const TRAIL_POINTS = 8;
const TRAIL_SECONDS = 0.14;

/** After a hit, the path of the ghost lights up first. Then the arena turns into the record. */
const PATH_SECONDS = 0.45;
const RECORD_DELAY = 0.65;
const RECORD_FADE = 0.5;
const RECORD_TURN_SECONDS = 24;

export interface Scene {
  world: World;
  /** Progress from the previous simulation step to the current one, from 0 to 1. */
  blend: number;
  orbColour: string;
  showGesture: boolean;
  /** Turn the arena into the finished record once the run is over. */
  showRecord: boolean;
  frameSeconds: number;
}

/** Draws the world. It only reads the simulation and never changes it. */
export class Renderer {
  readonly effects = new Effects();
  private readonly view: View;
  private readonly background = new Background();
  private seconds = 0;
  private secondsSinceDeath = 0;
  /** When each dot was first drawn, so it can pop into view. */
  private dotBirths = new Map<number, number>();

  constructor(view: View) {
    this.view = view;
  }

  /** Call when a new world starts. */
  startWorld(): void {
    this.background.invalidate();
    this.effects.clear();
    this.dotBirths.clear();
    this.secondsSinceDeath = 0;
  }

  /** Call when the size of the view has changed. */
  resized(): void {
    this.background.invalidate();
  }

  draw(scene: Scene): void {
    const { world, frameSeconds } = scene;
    const { context } = this.view;
    this.seconds += frameSeconds;
    if (world.phase === 'dead') this.secondsSinceDeath += frameSeconds;
    this.effects.update(frameSeconds);

    const { shakeX, shakeY } = this.effects;
    this.background.draw(this.view, world.history, shakeX, shakeY);
    this.view.useWorldUnits(shakeX, shakeY);
    this.effects.drawRipples(context);

    const recordShare = scene.showRecord
      ? clamp((this.secondsSinceDeath - RECORD_DELAY) / RECORD_FADE, 0, 1)
      : 0;
    if (recordShare > 0) this.drawFinishedRecord(world, recordShare);
    else if (world.phase === 'dead') this.drawHit(scene);
    else this.drawPlay(scene);
    this.effects.drawParticles(context);
  }

  private drawPlay(scene: Scene): void {
    const { world, blend, orbColour } = scene;
    const { context } = this.view;
    // Drawing runs one step behind the simulation, so it can blend between two known states.
    const step = world.phase === 'waiting' ? world.loopStep : world.loopStep - 1 + blend;
    const orb = {
      x: lerp(world.previousOrb.x, world.orb.x, blend),
      y: lerp(world.previousOrb.y, world.orb.y, blend),
    };

    drawRim(context, world.recording, world.loopStep, orbColour, this.effects.rimFlash);
    for (const dot of world.dots) drawDot(context, dot, this.ageOfDot(dot.id), this.seconds);
    if (world.eraser) drawEraser(context, world.eraser, this.seconds);
    world.ghosts.forEach((ghost, index) => {
      const marked = index === 0 && world.eraser !== null;
      drawGhost(context, ghost, step, marked);
    });
    drawOrb(context, orb, this.orbTrail(world), orbColour);
    if (scene.showGesture && world.phase === 'waiting') this.drawGesture(world, orbColour);
  }

  /** The moment after a hit: everything disappears except the ghost that did it, and its path. */
  private drawHit(scene: Scene): void {
    const { world, orbColour } = scene;
    const { context } = this.view;
    drawRim(context, world.recording, world.loopStep, orbColour, 0);
    if (!world.killer) return;
    const share = clamp(this.secondsSinceDeath / PATH_SECONDS, 0, 1);
    drawGhostPath(context, world.killer, world.loopStep, share);
    drawGhost(context, world.killer, world.loopStep, false);
  }

  private drawFinishedRecord(world: World, share: number): void {
    const { context } = this.view;
    const turningSeconds = this.effects.reducedMotion ? 0 : this.secondsSinceDeath - RECORD_DELAY;

    context.save();
    context.rotate((turningSeconds / RECORD_TURN_SECONDS) * Math.PI * 2);
    drawGrooves(
      context,
      [...world.history, world.recording].map((recording) => {
        const caughtPlayer = recording === world.killer?.recording;
        return {
          recording,
          colour: caughtPlayer ? COLOURS.ghost : COLOURS.groove,
          opacity: share * (caughtPlayer ? 1 : 0.62),
          width: caughtPlayer ? 2.6 : 1.4,
        };
      }),
    );
    context.restore();
  }

  private orbTrail(world: World): Point[] {
    const { recording } = world;
    if (recording.length === 0 || world.phase === 'waiting') return [];
    return Array.from({ length: TRAIL_POINTS }, (_, index) => {
      const stepsBack = ((index + 1) / TRAIL_POINTS) * TRAIL_SECONDS * STEPS_PER_SECOND;
      return recording.positionAt(recording.length - 1 - stepsBack);
    });
  }

  private ageOfDot(id: number): number {
    const birth = this.dotBirths.get(id) ?? this.seconds;
    this.dotBirths.set(id, birth);
    return this.seconds - birth;
  }

  /** Demonstrates a drag towards the nearest dot, in the free space where a thumb would rest. */
  private drawGesture(world: World, colour: string): void {
    const { orb } = world;
    const nearest = world.dots.reduce((best, dot) =>
      distance(dot, orb) < distance(best, orb) ? dot : best,
    );
    const movement = clampToCircle(
      { x: nearest.x - orb.x, y: nearest.y - orb.y },
      TUNING.dots.firstDotDistance,
    );
    const screenBottom = (this.view.height - this.view.centreY) / this.view.scale;
    const thumb = { x: 0, y: (ARENA_RADIUS + screenBottom) / 2 + 15 };
    const fingerStart = { x: thumb.x - movement.x / 2, y: thumb.y - movement.y / 2 };
    drawGestureHint(this.view.context, orb, movement, fingerStart, this.seconds, colour);
  }
}
