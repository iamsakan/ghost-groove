import { describe, expect, it } from 'vitest';
import { circlesTouch, clampToCircle } from '../src/game/math.ts';

describe('circlesTouch', () => {
  it('is true when circles overlap and false when they are apart', () => {
    expect(circlesTouch({ x: 0, y: 0 }, 5, { x: 8, y: 0 }, 5)).toBe(true);
    expect(circlesTouch({ x: 0, y: 0 }, 5, { x: 12, y: 0 }, 5)).toBe(false);
  });

  it('measures real distance, not distance per axis', () => {
    expect(circlesTouch({ x: 0, y: 0 }, 5, { x: 8, y: 8 }, 5)).toBe(false);
  });

  it('needs a deeper overlap when it is forgiving', () => {
    expect(circlesTouch({ x: 0, y: 0 }, 5, { x: 9, y: 0 }, 5, 0.8)).toBe(false);
    expect(circlesTouch({ x: 0, y: 0 }, 5, { x: 7, y: 0 }, 5, 0.8)).toBe(true);
  });
});

describe('clampToCircle', () => {
  it('leaves points inside alone', () => {
    expect(clampToCircle({ x: 3, y: 4 }, 10)).toEqual({ x: 3, y: 4 });
  });

  it('pulls points outside back to the edge in the same direction', () => {
    const point = clampToCircle({ x: 30, y: 40 }, 10);
    expect(point.x).toBeCloseTo(6);
    expect(point.y).toBeCloseTo(8);
  });
});
