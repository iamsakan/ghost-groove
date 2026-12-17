export interface Point {
  x: number;
  y: number;
}

export function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function lerp(from: number, to: number, t: number): number {
  return from + (to - from) * t;
}

/** Moves a point back inside a circle around (0, 0) if it is outside. */
export function clampToCircle(point: Point, radius: number): Point {
  const length = Math.hypot(point.x, point.y);
  if (length <= radius) return point;
  return { x: (point.x / length) * radius, y: (point.y / length) * radius };
}

/** Do two circles touch? `forgiveness` below 1 demands a real overlap. */
export function circlesTouch(
  a: Point,
  radiusA: number,
  b: Point,
  radiusB: number,
  forgiveness = 1,
): boolean {
  return distance(a, b) < (radiusA + radiusB) * forgiveness;
}
