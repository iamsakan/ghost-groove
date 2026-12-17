import { describe, expect, it } from 'vitest';
import { LOOP_STEPS, TUNING } from '../src/config.ts';
import { ghostRadius } from '../src/game/ghost.ts';
import { Recording } from '../src/game/recording.ts';

describe('Recording', () => {
  it('replays exactly the positions it was given', () => {
    const recording = new Recording();
    recording.add({ x: 1, y: 2 });
    recording.add({ x: 3, y: 6 });
    expect(recording.positionAt(0)).toEqual({ x: 1, y: 2 });
    expect(recording.positionAt(1)).toEqual({ x: 3, y: 6 });
  });

  it('blends between two steps', () => {
    const recording = new Recording();
    recording.add({ x: 0, y: 0 });
    recording.add({ x: 10, y: 20 });
    expect(recording.positionAt(0.5)).toEqual({ x: 5, y: 10 });
  });

  it('holds the first and last position outside its range', () => {
    const recording = new Recording();
    recording.add({ x: 1, y: 1 });
    recording.add({ x: 2, y: 2 });
    expect(recording.positionAt(-5)).toEqual({ x: 1, y: 1 });
    expect(recording.positionAt(500)).toEqual({ x: 2, y: 2 });
  });

  it('never grows beyond one loop', () => {
    const recording = new Recording();
    for (let i = 0; i < LOOP_STEPS + 50; i++) recording.add({ x: i, y: 0 });
    expect(recording.length).toBe(LOOP_STEPS);
  });

  it('remembers at which step a dot was collected', () => {
    const recording = new Recording();
    recording.add({ x: 0, y: 0 });
    recording.addPickup(4);
    expect(recording.pickups).toEqual([{ step: 1, note: 4 }]);
  });
});

describe('ghostRadius', () => {
  it('grows with age and then stops', () => {
    const radiusAt = (age: number) => ghostRadius({ id: 1, recording: new Recording(), age });
    expect(radiusAt(0)).toBe(TUNING.ghost.startRadius);
    expect(radiusAt(3)).toBeGreaterThan(radiusAt(2));
    expect(radiusAt(1000)).toBe(TUNING.ghost.maxRadius);
  });
});
