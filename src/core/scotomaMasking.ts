import { sampleCatmullRomClosed } from './spline';
import { isSameOrHigherStimulusLevel } from './stimulusLevel';
import type { Isopter, Point, Scotoma } from '../store/types';

export function isScotomaClearanceIsopter(scotoma: Scotoma, isopter: Isopter): boolean {
  if (!scotoma.closed || !isopter.closed) return false;
  if (!isSameOrHigherStimulusLevel(isopter.stimulusId, scotoma.stimulusId)) return false;
  if (scotoma.points.length < 3 || isopter.points.length < 3) return false;

  const scotomaPolygon = sampleCatmullRomClosed(scotoma.points, 16);
  const isopterPolygon = sampleCatmullRomClosed(isopter.points, 16);
  const openIsopterPolygon = withoutClosingDuplicate(isopterPolygon);
  if (scotomaPolygon.length < 4 || openIsopterPolygon.length < 3) return false;

  const isopterPointsInsideScotoma = openIsopterPolygon.filter((point) =>
    pointInPolygon(point, scotomaPolygon)
  ).length;
  const isopterInsideRatio = isopterPointsInsideScotoma / openIsopterPolygon.length;

  return isopterInsideRatio >= 0.08;
}

function withoutClosingDuplicate(points: Point[]): Point[] {
  if (points.length < 2) return points;
  const first = points[0];
  const last = points[points.length - 1];
  return first.x === last.x && first.y === last.y ? points.slice(0, -1) : points;
}

function pointInPolygon(point: Point, polygon: Point[]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i];
    const b = polygon[j];
    const crosses = a.y > point.y !== b.y > point.y;
    if (!crosses) continue;

    const x = ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x;
    if (point.x < x) inside = !inside;
  }
  return inside;
}
