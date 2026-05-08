/**
 * Centripetal Catmull-Rom spline for closed and open curves.
 *
 * Why centripetal: handles non-uniform point spacing without overshoot or self-intersection,
 * which is important when users click sparse points along an isopter.
 *
 * We use α = 0.5 (centripetal) following Yuksel et al., "Parameterization and applications of
 * Catmull-Rom curves" (2011).
 *
 * Closed functions (loop wraps around):
 *   - catmullRomClosedPath(): SVG path string ending with "Z".
 *   - sampleCatmullRomClosed(): dense polyline (closed loop).
 *
 * Open functions (start to end, clamped endpoints):
 *   - catmullRomOpenPath(): SVG path string without "Z".
 *   - sampleCatmullRomOpen(): dense polyline (open).
 */

import type { Point } from '../store/types';

const ALPHA = 0.5;

/** Convert four control points into a single cubic Bezier segment from p1 to p2 (centripetal CR). */
function catmullRomSegmentToBezier(
  p0: Point,
  p1: Point,
  p2: Point,
  p3: Point
): { c1: Point; c2: Point } {
  const d1 = Math.pow(distSq(p0, p1), ALPHA / 2);
  const d2 = Math.pow(distSq(p1, p2), ALPHA / 2);
  const d3 = Math.pow(distSq(p2, p3), ALPHA / 2);

  // Avoid divide-by-zero on coincident points.
  const d1Safe = d1 < 1e-9 ? 1e-9 : d1;
  const d2Safe = d2 < 1e-9 ? 1e-9 : d2;
  const d3Safe = d3 < 1e-9 ? 1e-9 : d3;

  // Standard centripetal CR -> Bezier control point formulas
  const b1x =
    (d1Safe * d1Safe * p2.x -
      d2Safe * d2Safe * p0.x +
      (2 * d1Safe * d1Safe + 3 * d1Safe * d2Safe + d2Safe * d2Safe) * p1.x) /
    (3 * d1Safe * (d1Safe + d2Safe));
  const b1y =
    (d1Safe * d1Safe * p2.y -
      d2Safe * d2Safe * p0.y +
      (2 * d1Safe * d1Safe + 3 * d1Safe * d2Safe + d2Safe * d2Safe) * p1.y) /
    (3 * d1Safe * (d1Safe + d2Safe));

  const b2x =
    (d3Safe * d3Safe * p1.x -
      d2Safe * d2Safe * p3.x +
      (2 * d3Safe * d3Safe + 3 * d3Safe * d2Safe + d2Safe * d2Safe) * p2.x) /
    (3 * d3Safe * (d3Safe + d2Safe));
  const b2y =
    (d3Safe * d3Safe * p1.y -
      d2Safe * d2Safe * p3.y +
      (2 * d3Safe * d3Safe + 3 * d3Safe * d2Safe + d2Safe * d2Safe) * p2.y) /
    (3 * d3Safe * (d3Safe + d2Safe));

  return { c1: { x: b1x, y: b1y }, c2: { x: b2x, y: b2y } };
}

function distSq(a: Point, b: Point): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
}

/**
 * Build an SVG path string for a closed Catmull-Rom curve through `points`.
 * Returns an empty string for fewer than 3 points.
 *
 * For 1 point: caller may render a marker.
 * For 2 points: caller may render a line; we don't try to spline 2 points.
 */
export function catmullRomClosedPath(points: Point[]): string {
  if (points.length < 3) return '';

  const n = points.length;
  let d = `M ${fmt(points[0].x)} ${fmt(points[0].y)}`;

  for (let i = 0; i < n; i++) {
    const p0 = points[(i - 1 + n) % n];
    const p1 = points[i];
    const p2 = points[(i + 1) % n];
    const p3 = points[(i + 2) % n];
    const { c1, c2 } = catmullRomSegmentToBezier(p0, p1, p2, p3);
    d += ` C ${fmt(c1.x)} ${fmt(c1.y)} ${fmt(c2.x)} ${fmt(c2.y)} ${fmt(p2.x)} ${fmt(p2.y)}`;
  }
  d += ' Z';
  return d;
}

/**
 * Sample the closed Catmull-Rom curve into a dense polyline.
 * @param samplesPerSegment number of straight-line segments per CR segment. Default 16.
 */
export function sampleCatmullRomClosed(points: Point[], samplesPerSegment = 16): Point[] {
  if (points.length < 3) return [...points];

  const n = points.length;
  const out: Point[] = [];

  for (let i = 0; i < n; i++) {
    const p0 = points[(i - 1 + n) % n];
    const p1 = points[i];
    const p2 = points[(i + 1) % n];
    const p3 = points[(i + 2) % n];
    const { c1, c2 } = catmullRomSegmentToBezier(p0, p1, p2, p3);

    for (let s = 0; s < samplesPerSegment; s++) {
      const t = s / samplesPerSegment;
      out.push(cubicBezierAt(p1, c1, c2, p2, t));
    }
  }
  // close
  out.push(out[0]);
  return out;
}

function cubicBezierAt(p0: Point, p1: Point, p2: Point, p3: Point, t: number): Point {
  const u = 1 - t;
  const w0 = u * u * u;
  const w1 = 3 * u * u * t;
  const w2 = 3 * u * t * t;
  const w3 = t * t * t;
  return {
    x: w0 * p0.x + w1 * p1.x + w2 * p2.x + w3 * p3.x,
    y: w0 * p0.y + w1 * p1.y + w2 * p2.y + w3 * p3.y,
  };
}

/**
 * Build an SVG path string for an open Catmull-Rom curve through `points`.
 * Returns an empty string for fewer than 3 points.
 *
 * Endpoint handling: the first and last points are duplicated to serve as
 * virtual neighbours (clamped endpoints), so the curve starts exactly at
 * points[0] and ends exactly at points[n-1].
 */
export function catmullRomOpenPath(points: Point[]): string {
  if (points.length < 3) return '';

  const n = points.length;
  let d = `M ${fmt(points[0].x)} ${fmt(points[0].y)}`;

  for (let i = 0; i < n - 1; i++) {
    const p0 = i === 0 ? points[0] : points[i - 1];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = i + 2 < n ? points[i + 2] : points[n - 1];
    const { c1, c2 } = catmullRomSegmentToBezier(p0, p1, p2, p3);
    d += ` C ${fmt(c1.x)} ${fmt(c1.y)} ${fmt(c2.x)} ${fmt(c2.y)} ${fmt(p2.x)} ${fmt(p2.y)}`;
  }
  // No "Z" — curve stays open.
  return d;
}

/**
 * Sample the open Catmull-Rom curve into a dense polyline.
 * @param samplesPerSegment number of straight-line segments per CR segment. Default 16.
 */
export function sampleCatmullRomOpen(points: Point[], samplesPerSegment = 16): Point[] {
  if (points.length < 3) return [...points];

  const n = points.length;
  const out: Point[] = [];

  for (let i = 0; i < n - 1; i++) {
    const p0 = i === 0 ? points[0] : points[i - 1];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = i + 2 < n ? points[i + 2] : points[n - 1];
    const { c1, c2 } = catmullRomSegmentToBezier(p0, p1, p2, p3);

    for (let s = 0; s < samplesPerSegment; s++) {
      const t = s / samplesPerSegment;
      out.push(cubicBezierAt(p1, c1, c2, p2, t));
    }
  }
  // Add final point
  out.push(points[n - 1]);
  return out;
}

function fmt(n: number): string {
  // Trim to 3 decimals to keep path strings short but accurate enough for sub-pixel rendering.
  return Math.abs(n) < 1e-4 ? '0' : n.toFixed(3);
}
