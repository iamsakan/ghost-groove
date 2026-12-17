import { describe, expect, it } from 'vitest';
import { HARMLESS_STEPS, LOOP_STEPS, STEPS_PER_SECOND, TUNING } from '../src/config.ts';
import { Recording } from '../src/game/recording.ts';
import { World } from '../src/game/world.ts';

function run(world: World, steps: number): void {
  for (let i = 0; i < steps; i++) world.step();
}

/** Starts the clock with a movement away from the first dot, so nothing is collected. */
function startWithoutCollecting(world: World): void {
  world.dots = [{ id: 999, x: 150, y: 0 }, { id: 998, x: 150, y: 60 }, { id: 997, x: 150, y: -60 }];
  world.steer(0, 40);
  world.step();
}

function addMotionlessGhost(world: World, x: number, y: number, age = 0): void {
  const recording = new Recording();
  for (let i = 0; i < LOOP_STEPS; i++) recording.add({ x, y });
  world.ghosts.push({ id: 1000 + world.ghosts.length, recording, age });
}

describe('starting', () => {
  it('waits until the player moves', () => {
    const world = new World(1);
    run(world, 500);
    expect(world.phase).toBe('waiting');
    expect(world.loopStep).toBe(0);
    world.steer(0, -20);
    world.step();
    expect(world.phase).toBe('playing');
  });

  it('waits again after a pause, with the loop where it was', () => {
    const world = new World(1);
    startWithoutCollecting(world);
    run(world, 100);
    const step = world.loopStep;
    world.waitForInput();
    run(world, 100);
    expect(world.loopStep).toBe(step);
  });
});

describe('movement', () => {
  it('never exceeds the top speed', () => {
    const world = new World(1);
    world.steer(170, 0);
    world.step();
    const perStep = TUNING.orb.maxSpeed / STEPS_PER_SECOND;
    expect(world.orb.x).toBeGreaterThan(0);
    expect(world.orb.x).toBeLessThanOrEqual(perStep + 1e-9);
  });

  it('cannot leave the arena', () => {
    const world = new World(1);
    world.steer(5000, 0);
    run(world, 300);
    expect(Math.hypot(world.orb.x, world.orb.y)).toBeLessThanOrEqual(180 - TUNING.orb.radius + 1e-9);
  });
});

describe('scoring', () => {
  it('gives one point per dot and puts a new dot on screen', () => {
    const world = new World(1);
    world.steer(0, -TUNING.dots.firstDotDistance);
    run(world, STEPS_PER_SECOND / 2);
    expect(world.score).toBe(1);
    expect(world.dots).toHaveLength(TUNING.dots.countOnScreen);
    expect(world.takeEvents().map((event) => event.type)).toContain('dotCollected');
  });

  it('counts a ghost as survived after its first full loop, and only once', () => {
    const world = new World(1);
    startWithoutCollecting(world);
    addMotionlessGhost(world, -150, 0);
    expect(world.ghostsSurvived).toBe(0);
    run(world, LOOP_STEPS);
    expect(world.ghostsSurvived).toBe(1);
    run(world, LOOP_STEPS);
    expect(world.ghostsSurvived).toBe(1);
  });
});

describe('loops', () => {
  it('turns a loop with a pickup into a ghost that repeats the same path', () => {
    const world = new World(1);
    world.steer(0, -TUNING.dots.firstDotDistance);
    const path = [];
    for (let i = 0; i < LOOP_STEPS; i++) {
      world.step();
      path.push(world.orb);
    }
    expect(world.ghosts).toHaveLength(1);
    expect(world.loopStep).toBe(0);
    for (const step of [0, 30, 500, LOOP_STEPS - 1]) {
      const replayed = world.ghosts[0]!.recording.positionAt(step);
      expect(replayed.x).toBeCloseTo(path[step]!.x, 3);
      expect(replayed.y).toBeCloseTo(path[step]!.y, 3);
    }
  });

  it('leaves no ghost when nothing was collected', () => {
    const world = new World(1);
    startWithoutCollecting(world);
    run(world, LOOP_STEPS);
    expect(world.ghosts).toHaveLength(0);
    expect(world.ghostsSurvived).toBe(0);
  });
});

describe('ghost hits', () => {
  it('ends the run, but only after the harmless moment', () => {
    const world = new World(1);
    startWithoutCollecting(world);
    addMotionlessGhost(world, 0, 40);
    run(world, HARMLESS_STEPS - 1);
    expect(world.phase).toBe('playing');
    run(world, 2);
    expect(world.phase).toBe('dead');
    expect(world.killer).toBe(world.ghosts[0]);
  });

  it('freezes the world afterwards', () => {
    const world = new World(1);
    startWithoutCollecting(world);
    addMotionlessGhost(world, 0, 40);
    run(world, HARMLESS_STEPS + 10);
    const step = world.loopStep;
    run(world, 50);
    expect(world.loopStep).toBe(step);
  });
});

describe('eraser', () => {
  it('removes the oldest ghost', () => {
    const world = new World(1);
    startWithoutCollecting(world);
    addMotionlessGhost(world, -150, 0, 5);
    addMotionlessGhost(world, 0, -150, 1);
    const youngest = world.ghosts[1];
    world.eraser = { x: 0, y: 40, stepsLeft: 1000 };
    run(world, STEPS_PER_SECOND / 2);
    expect(world.ghosts).toEqual([youngest]);
    expect(world.eraser).toBeNull();
  });

  it('disappears when nobody takes it', () => {
    const world = new World(1);
    startWithoutCollecting(world);
    world.eraser = { x: -150, y: 0, stepsLeft: 10 };
    run(world, 11);
    expect(world.eraser).toBeNull();
  });
});

it('plays out identically for the same seed and input', () => {
  const play = () => {
    const world = new World(42);
    for (let i = 0; i < 3000; i++) {
      world.steer(Math.sin(i / 40) * 3, Math.cos(i / 55) * 3);
      world.step();
    }
    return { orb: world.orb, score: world.score, dots: world.dots };
  };
  expect(play()).toEqual(play());
});
