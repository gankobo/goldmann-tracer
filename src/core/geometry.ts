import type { Point } from '../store/types';

export function distance(a: Point, b: Point): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}

/** Angle from origin to point in radians, [-π, π]. SVG y-down, so 0 = right, π/2 = down. */
export function angleFromOrigin(p: Point): number {
  return Math.atan2(p.y, p.x);
}

/** Sort points by angle around the origin (counter-clockwise in math sense / clockwise in SVG). */
export function sortByAngle(points: Point[]): Point[] {
  return [...points].sort((a, b) => angleFromOrigin(a) - angleFromOrigin(b));
}

/** 2D shoelace area (signed). Positive if counter-clockwise in math sense. */
export function polygonArea(points: Point[]): number {
  let sum = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    sum += a.x * b.y - b.x * a.y;
  }
  return Math.abs(sum) / 2;
}

/** Linear interpolation. */
export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function clamp(x: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, x));
}

/**
 * For ophthalmology labels: given an eye, return a function that converts
 * a degree-coordinate point into a (vertical, horizontal) clinical descriptor.
 *
 *   OD (right eye): nasal = -x (left of chart), temporal = +x (right)
 *   OS (left eye):  nasal = +x (right of chart), temporal = -x (left)
 *   superior = -y (up in SVG), inferior = +y
 */
export function clinicalLabel(eye: 'OD' | 'OS', p: Point): string {
  const vertical = p.y < 0 ? 'Superior' : p.y > 0 ? 'Inferior' : '';
  let horizontal = '';
  if (eye === 'OD') {
    horizontal = p.x < 0 ? 'Nasal' : p.x > 0 ? 'Temporal' : '';
  } else {
    horizontal = p.x < 0 ? 'Temporal' : p.x > 0 ? 'Nasal' : '';
  }
  return [vertical, horizontal].filter(Boolean).join(' ');
}
