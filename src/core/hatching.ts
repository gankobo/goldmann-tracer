import { sampleCatmullRomClosed } from './spline';
import type { Point } from '../store/types';

export type HatchDirection = 'down' | 'up' | 'horizontal' | 'vertical';

export interface HatchSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export function computeClosedHatchSegments(
  points: Point[],
  spacing = 4,
  samplesPerSegment = 16,
  direction: HatchDirection = 'down'
): HatchSegment[] {
  if (points.length < 3) return [];

  const sampled = sampleCatmullRomClosed(points, samplesPerSegment);
  if (sampled.length < 4) return [];

  return computePolygonHatchSegments(sampled, spacing, direction);
}

export function computeRectHatchSegments(
  x: number,
  y: number,
  width: number,
  height: number,
  spacing = 4,
  direction: HatchDirection = 'down'
): HatchSegment[] {
  return computePolygonHatchSegments(
    [
      { x, y },
      { x: x + width, y },
      { x: x + width, y: y + height },
      { x, y: y + height },
      { x, y },
    ],
    spacing,
    direction
  );
}

function computePolygonHatchSegments(
  polygon: Point[],
  spacing = 4,
  direction: HatchDirection = 'down'
): HatchSegment[] {
  if (polygon.length < 4) return [];

  const coordinate = coordinateForDirection(direction);
  const sortValue = sortValueForDirection(direction);
  const minC = Math.min(...polygon.map(coordinate));
  const maxC = Math.max(...polygon.map(coordinate));
  const start = Math.floor(minC / spacing) * spacing - spacing;
  const end = Math.ceil(maxC / spacing) * spacing + spacing;
  const segments: HatchSegment[] = [];

  for (let c = start; c <= end; c += spacing) {
    const intersections: Point[] = [];

    for (let i = 0; i < polygon.length - 1; i++) {
      const a = polygon[i];
      const b = polygon[i + 1];
      const da = coordinate(a) - c;
      const db = coordinate(b) - c;
      const denom = db - da;

      if (Math.abs(denom) < 1e-9) continue;
      if (!((da <= 0 && db > 0) || (db <= 0 && da > 0))) continue;

      const t = -da / denom;
      intersections.push({
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
      });
    }

    intersections.sort((a, b) => sortValue(a) - sortValue(b));

    for (let i = 0; i + 1 < intersections.length; i += 2) {
      const a = intersections[i];
      const b = intersections[i + 1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      if (dx * dx + dy * dy < 0.04) continue;
      segments.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y });
    }
  }

  return segments;
}

function coordinateForDirection(direction: HatchDirection): (point: Point) => number {
  switch (direction) {
    case 'up':
      return (point) => point.x - point.y;
    case 'horizontal':
      return (point) => point.y;
    case 'vertical':
      return (point) => point.x;
    case 'down':
    default:
      return (point) => point.x + point.y;
  }
}

function sortValueForDirection(direction: HatchDirection): (point: Point) => number {
  switch (direction) {
    case 'up':
      return (point) => point.x + point.y;
    case 'horizontal':
      return (point) => point.x;
    case 'vertical':
      return (point) => point.y;
    case 'down':
    default:
      return (point) => point.x - point.y;
  }
}
