/**
 * Coordinate conversion helpers.
 *
 * The SVG stage has its viewBox set such that 1 SVG unit = 1 degree of visual angle.
 * The viewBox is centered on (0, 0) (fixation point), with extents typically ±100°.
 *
 * Therefore: ScreenPoint -> SvgPoint(=DegreePoint) requires only the matrix inverse
 * of the SVG's CTM (current transform matrix), which we get via SVGGraphicsElement APIs.
 */

import type { DegreePoint, ScreenPoint } from '../store/types';

/**
 * Convert a browser MouseEvent into the local coordinate space of an SVG element (= degrees).
 *
 * IMPORTANT: Pass the element whose local coordinate system you want to convert into.
 * For trace/edit operations, this should be the inner pan/zoom <g> (or any element inside it),
 * NOT the root <svg>, so that zoom and pan transforms are correctly accounted for.
 */
export function screenToSvg(el: SVGGraphicsElement, evt: { clientX: number; clientY: number }): DegreePoint {
  const svg = el instanceof SVGSVGElement ? el : el.ownerSVGElement;
  if (!svg) return { x: 0, y: 0 };
  const pt = svg.createSVGPoint();
  pt.x = evt.clientX;
  pt.y = evt.clientY;
  const ctm = el.getScreenCTM();
  if (!ctm) return { x: 0, y: 0 };
  const transformed = pt.matrixTransform(ctm.inverse());
  return { x: transformed.x, y: transformed.y };
}

/**
 * Convert a click on the image element into the original image's pixel coordinates.
 * `imgGroup` must be the <g> element that wraps the <image> with the affine transform applied.
 * Equivalently: pass the <image> directly. We use its inverse CTM to map screen -> image local.
 */
export function screenToImagePixel(
  imgEl: SVGGraphicsElement,
  evt: { clientX: number; clientY: number }
): { x: number; y: number } {
  const ctm = imgEl.getScreenCTM();
  if (!ctm) return { x: 0, y: 0 };
  const svg = imgEl.ownerSVGElement;
  if (!svg) return { x: 0, y: 0 };
  const pt = svg.createSVGPoint();
  pt.x = evt.clientX;
  pt.y = evt.clientY;
  const transformed = pt.matrixTransform(ctm.inverse());
  return { x: transformed.x, y: transformed.y };
}

/**
 * SvgPoint and DegreePoint are the same coordinate system, but this alias makes intent explicit.
 */
export function svgToDegree(p: DegreePoint): DegreePoint {
  return p;
}

/**
 * Default viewBox extents: ±100° each axis. Tweak if you want more padding.
 */
export const VIEW_BOX_HALF_EXTENT = 100;
export const VIEW_BOX_STRING = `${-VIEW_BOX_HALF_EXTENT} ${-VIEW_BOX_HALF_EXTENT} ${
  2 * VIEW_BOX_HALF_EXTENT
} ${2 * VIEW_BOX_HALF_EXTENT}`;

/** Convert a screen point relative to a container element to local coords. */
export function clientToLocal(el: Element, pt: ScreenPoint): ScreenPoint {
  const r = el.getBoundingClientRect();
  return { x: pt.x - r.left, y: pt.y - r.top };
}
