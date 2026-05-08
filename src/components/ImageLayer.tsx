import { forwardRef } from 'react';
import { useAppStore } from '../store/useAppStore';
import { affineToSvgMatrix } from '../core/registration';

/**
 * Renders the loaded image at its native pixel dimensions inside a <g> whose transform
 * is the affine matrix mapping image pixels -> degrees. This lets all our other layers
 * draw directly in degree-space without worrying about image alignment.
 *
 * Before calibration is complete, we render the image with an identity transform so the
 * user can see and click it (we still need the click positions in image pixels, so the
 * image's local coord system being "pixels" is what we want anyway).
 *
 * After calibration, the image is transformed into degree-space and aligns with the template.
 */
export const ImageLayer = forwardRef<SVGGElement>(function ImageLayer(_props, ref) {
  const image = useAppStore((s) => s.image);
  const affineMatrix = useAppStore((s) => s.affineMatrix);

  if (!image) return null;

  // Identity transform (calibration in progress): draw image at native size, but place its center
  // roughly at fixation so clicks can land in the visible viewBox (±100°).
  // We pick a scale that fits the longer edge of the image into ~140° so it's comfortably visible.
  let transform: string;
  if (affineMatrix) {
    transform = affineToSvgMatrix(affineMatrix);
  } else {
    const longer = Math.max(image.width, image.height);
    const scale = 140 / longer;
    const tx = -image.width * scale * 0.5;
    const ty = -image.height * scale * 0.5;
    transform = `translate(${tx} ${ty}) scale(${scale})`;
  }

  return (
    <g ref={ref} transform={transform} pointerEvents="none">
      <image
        href={image.url}
        width={image.width}
        height={image.height}
        opacity={0.85}
      />
    </g>
  );
});
