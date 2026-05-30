import { sampleCatmullRomClosed } from './spline';
import { compareStimulusDisplayLevelDesc } from './stimulusLevel';
import type { Point, Scotoma } from '../store/types';

const DEG_TO_RAD = Math.PI / 180;
const EXPORT_RADIUS_DEG = 90;
const CLIP_POLYGON_SIDES = 720;
const INTEGRATION_STEP_DEG = 0.5;
const EPS = 1e-9;

/** 1 steradian expressed in square degrees: (180/π)². */
export const STERADIAN_TO_SQ_DEG = (180 / Math.PI) ** 2;

export function steradianToSquareDegrees(sr: number): number {
  return sr * STERADIAN_TO_SQ_DEG;
}

export interface ScotomaSolidAngleByStimulus {
  stimulusId: string;
  solidAngleSr: number;
  solidAngleDeg2: number;
}

/**
 * Sum scotoma solid angles by stimulus id, sorted from brightest stimulus to dimmest.
 * Scotomas that contribute 0 sr (hidden, open, or degenerate) are skipped entirely.
 */
export function computeScotomaSolidAngleByStimulus(scotomas: Scotoma[]): ScotomaSolidAngleByStimulus[] {
  const byStimulus = new Map<string, number>();

  for (const scotoma of scotomas) {
    const sr = computeScotomaSolidAngleSteradians(scotoma);
    if (sr <= 0) continue;
    byStimulus.set(scotoma.stimulusId, (byStimulus.get(scotoma.stimulusId) ?? 0) + sr);
  }

  return Array.from(byStimulus.entries())
    .map(([stimulusId, solidAngleSr]) => ({
      stimulusId,
      solidAngleSr,
      solidAngleDeg2: steradianToSquareDegrees(solidAngleSr),
    }))
    .sort((a, b) => compareStimulusDisplayLevelDesc(a.stimulusId, b.stimulusId));
}

export function computeScotomaSolidAngleSteradians(scotoma: Scotoma): number {
  if (!scotoma.visible || !scotoma.closed || scotoma.points.length < 3) return 0;

  const sampled = removeClosingDuplicate(sampleCatmullRomClosed(scotoma.points, 24));
  const clipped = clipPolygonToRadius(sampled, EXPORT_RADIUS_DEG);
  if (clipped.length < 3) return 0;

  return solidAngleOfDegreePolygon(clipped);
}

function solidAngleOfDegreePolygon(points: Point[]): number {
  let omega = 0;

  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    const length = distance(a, b);
    const steps = Math.max(1, Math.ceil(length / INTEGRATION_STEP_DEG));
    let prev = a;

    for (let step = 1; step <= steps; step++) {
      const t = step / steps;
      const curr = {
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
      };
      const dPhi = unwrapDelta(Math.atan2(curr.y, curr.x) - Math.atan2(prev.y, prev.x));
      omega += 0.5 * (solidAngleIntegrand(prev) + solidAngleIntegrand(curr)) * dPhi;
      prev = curr;
    }
  }

  return Math.abs(omega);
}

function solidAngleIntegrand(point: Point): number {
  const eccentricityRad = Math.min(EXPORT_RADIUS_DEG, distance(point, { x: 0, y: 0 })) * DEG_TO_RAD;
  return 1 - Math.cos(eccentricityRad);
}

function clipPolygonToRadius(points: Point[], radius: number): Point[] {
  let output = [...points];
  const clipPolygon = regularPolygon(radius, CLIP_POLYGON_SIDES);

  for (let i = 0; i < clipPolygon.length && output.length > 0; i++) {
    const a = clipPolygon[i];
    const b = clipPolygon[(i + 1) % clipPolygon.length];
    output = clipAgainstHalfPlane(output, a, b);
  }

  return removeNearlyDuplicateNeighbors(output);
}

function clipAgainstHalfPlane(points: Point[], a: Point, b: Point): Point[] {
  const output: Point[] = [];

  for (let i = 0; i < points.length; i++) {
    const current = points[i];
    const previous = points[(i - 1 + points.length) % points.length];
    const currentInside = isLeftOfEdge(current, a, b);
    const previousInside = isLeftOfEdge(previous, a, b);

    if (currentInside) {
      if (!previousInside) output.push(lineIntersection(previous, current, a, b));
      output.push(current);
    } else if (previousInside) {
      output.push(lineIntersection(previous, current, a, b));
    }
  }

  return output;
}

function isLeftOfEdge(point: Point, a: Point, b: Point): boolean {
  return cross({ x: b.x - a.x, y: b.y - a.y }, { x: point.x - a.x, y: point.y - a.y }) >= -EPS;
}

function lineIntersection(p1: Point, p2: Point, a: Point, b: Point): Point {
  const r = { x: p2.x - p1.x, y: p2.y - p1.y };
  const s = { x: b.x - a.x, y: b.y - a.y };
  const denom = cross(r, s);
  if (Math.abs(denom) < EPS) return p2;

  const t = cross({ x: a.x - p1.x, y: a.y - p1.y }, s) / denom;
  return {
    x: p1.x + r.x * t,
    y: p1.y + r.y * t,
  };
}

function regularPolygon(radius: number, sides: number): Point[] {
  return Array.from({ length: sides }, (_, i) => {
    const angle = (2 * Math.PI * i) / sides;
    return {
      x: radius * Math.cos(angle),
      y: radius * Math.sin(angle),
    };
  });
}

function removeClosingDuplicate(points: Point[]): Point[] {
  if (points.length < 2) return points;
  const first = points[0];
  const last = points[points.length - 1];
  return distance(first, last) < EPS ? points.slice(0, -1) : points;
}

function removeNearlyDuplicateNeighbors(points: Point[]): Point[] {
  const output: Point[] = [];
  for (const point of points) {
    const previous = output[output.length - 1];
    if (!previous || distance(previous, point) > 1e-5) output.push(point);
  }
  if (output.length > 1 && distance(output[0], output[output.length - 1]) <= 1e-5) {
    output.pop();
  }
  return output;
}

function unwrapDelta(delta: number): number {
  if (delta > Math.PI) return delta - 2 * Math.PI;
  if (delta < -Math.PI) return delta + 2 * Math.PI;
  return delta;
}

function distance(a: Point, b: Point): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}

function cross(a: Point, b: Point): number {
  return a.x * b.y - a.y * b.x;
}
