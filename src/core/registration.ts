/**
 * Image-to-degree registration.
 *
 * The user clicks 4 points on the imported image, identifying the locations of:
 *   1. Top    (70° superior)        -> degree (0, -70)   [SVG y-down: superior is negative y]
 *   2. Right  (90° right)           -> degree (90, 0)
 *   3. Bottom (70° inferior)        -> degree (0, 70)
 *   4. Left   (90° left)            -> degree (-90, 0)
 *
 * Top/Bottom use 70° instead of 90° because many printed Goldmann charts have
 * the superior/inferior 90° marks cut off at the edge of the image.
 *
 * We solve a 6-parameter affine [a, b, c, d, e, f] with:
 *     x_deg = a*x_px + b*y_px + c
 *     y_deg = d*x_px + e*y_px + f
 *
 * 4 point pairs = 8 equations, 6 unknowns -> least squares (handles small jitter / scan skew).
 *
 * The inverse transform (degree -> pixel) is also computed and used to render the image
 * with a transform that places it correctly under the standard template grid.
 */

import type { AffineMatrix, PixelPoint, DegreePoint } from '../store/types';

/** Target degree coordinates for the four calibration clicks, in click order. */
export const CALIBRATION_TARGETS: DegreePoint[] = [
  { x: 0, y: -70 }, // Top (superior, y up = -y in SVG) — 70° to avoid clipped edges
  { x: 90, y: 0 },  // Right
  { x: 0, y: 70 },  // Bottom (inferior) — 70° to avoid clipped edges
  { x: -90, y: 0 }, // Left
];

export const CALIBRATION_LABELS = ['Top (70° Sup)', 'Right (90°)', 'Bottom (70° Inf)', 'Left (90°)'];

/**
 * Compute affine transform mapping image pixels -> degrees, using 4 click pairs.
 * Returns null if the system is degenerate (collinear points, etc.).
 */
export function computeAffineFromCalibration(
  pixels: PixelPoint[],
  targets: DegreePoint[] = CALIBRATION_TARGETS
): AffineMatrix | null {
  if (pixels.length !== targets.length || pixels.length < 3) {
    return null;
  }

  // Solve x_deg = a*x_px + b*y_px + c   and   y_deg = d*x_px + e*y_px + f
  // separately. Each is a 3-unknown least squares problem with the same A matrix.
  const N = pixels.length;
  const A: number[][] = pixels.map((p) => [p.x, p.y, 1]);
  const bx = targets.map((t) => t.x);
  const by = targets.map((t) => t.y);

  // Normal equations: (A^T A) v = A^T b
  const ATA: number[][] = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  const ATbx = [0, 0, 0];
  const ATby = [0, 0, 0];
  for (let k = 0; k < N; k++) {
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) ATA[i][j] += A[k][i] * A[k][j];
      ATbx[i] += A[k][i] * bx[k];
      ATby[i] += A[k][i] * by[k];
    }
  }

  const inv = invert3x3(ATA);
  if (!inv) return null;

  const [a, b, c] = mulMatVec3(inv, ATbx);
  const [d, e, f] = mulMatVec3(inv, ATby);
  return [a, b, c, d, e, f];
}

/** Apply image-to-degree affine to a pixel point. */
export function imageToDegree(m: AffineMatrix, p: PixelPoint): DegreePoint {
  return {
    x: m[0] * p.x + m[1] * p.y + m[2],
    y: m[3] * p.x + m[4] * p.y + m[5],
  };
}

/** Compute the inverse affine (degree -> pixel). Returns null if non-invertible. */
export function invertAffine(m: AffineMatrix): AffineMatrix | null {
  const [a, b, c, d, e, f] = m;
  const det = a * e - b * d;
  if (Math.abs(det) < 1e-12) return null;
  const inv = 1 / det;
  // Inverse of 2x3 affine [[a,b,c],[d,e,f],[0,0,1]]
  const ai = e * inv;
  const bi = -b * inv;
  const ci = (b * f - c * e) * inv;
  const di = -d * inv;
  const ei = a * inv;
  const fi = (c * d - a * f) * inv;
  return [ai, bi, ci, di, ei, fi];
}

/**
 * Render an affine matrix as an SVG `transform="matrix(...)"` string.
 * Note: SVG matrix() takes (a, b, c, d, e, f) where the column-major form is:
 *   [ a c e ]
 *   [ b d f ]
 * So an affine [m00, m01, m02, m10, m11, m12] (row-major) maps to matrix(m00, m10, m01, m11, m02, m12).
 */
export function affineToSvgMatrix(m: AffineMatrix): string {
  const [a, b, c, d, e, f] = m;
  return `matrix(${a} ${d} ${b} ${e} ${c} ${f})`;
}

function invert3x3(m: number[][]): number[][] | null {
  const a = m[0][0],
    b = m[0][1],
    c = m[0][2];
  const d = m[1][0],
    e = m[1][1],
    f = m[1][2];
  const g = m[2][0],
    h = m[2][1],
    i = m[2][2];

  const det = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
  if (Math.abs(det) < 1e-12) return null;
  const invDet = 1 / det;

  return [
    [(e * i - f * h) * invDet, (c * h - b * i) * invDet, (b * f - c * e) * invDet],
    [(f * g - d * i) * invDet, (a * i - c * g) * invDet, (c * d - a * f) * invDet],
    [(d * h - e * g) * invDet, (b * g - a * h) * invDet, (a * e - b * d) * invDet],
  ];
}

function mulMatVec3(m: number[][], v: number[]): [number, number, number] {
  return [
    m[0][0] * v[0] + m[0][1] * v[1] + m[0][2] * v[2],
    m[1][0] * v[0] + m[1][1] * v[1] + m[1][2] * v[2],
    m[2][0] * v[0] + m[2][1] * v[1] + m[2][2] * v[2],
  ];
}
