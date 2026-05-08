import { useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import { CALIBRATION_LABELS } from '../core/registration';
import { affineToSvgMatrix } from '../core/registration';
import { invertAffine } from '../core/registration';
import { screenToImagePixel } from '../core/coordinates';

/**
 * Renders the four calibration markers.
 *
 * The markers are stored in IMAGE PIXEL coords. To render them in degree-space:
 *   - If we have a matrix: just apply it to the pixel coords -> degrees.
 *   - If not: render inside a <g> with the same identity transform used by ImageLayer
 *     (so they sit on top of the unaligned image).
 *
 * Markers are draggable in 'calibrate' tool mode for fine adjustment.
 */
export function CalibrationLayer() {
  const tool = useAppStore((s) => s.tool);
  const image = useAppStore((s) => s.image);
  const calibrationPoints = useAppStore((s) => s.calibrationPoints);
  const affineMatrix = useAppStore((s) => s.affineMatrix);
  const updateCalibrationPoint = useAppStore((s) => s.updateCalibrationPoint);

  const [dragIndex, setDragIndex] = useState<number | null>(null);

  if (!image || calibrationPoints.length === 0) return null;

  // We render markers at image-pixel positions wrapped in the same transform the ImageLayer uses.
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

  // Marker visual size: in IMAGE PIXEL coords. Inversely scaled by the affine so on-screen size is stable.
  // For the identity branch, screen scale = 140/longer; for the affine branch, we use the affine's pixel-per-degree.
  let markerRadiusPx = 8;
  if (affineMatrix) {
    // Estimate pixel-per-degree by inverting the affine and looking at the magnitude of (1,0) -> px.
    const inv = invertAffine(affineMatrix);
    if (inv) {
      const dx = inv[0]; // px change when x_deg increases by 1
      const dy = inv[3];
      const pxPerDeg = Math.sqrt(dx * dx + dy * dy);
      markerRadiusPx = pxPerDeg * 1.2; // ~1.2° equivalent
    }
  } else {
    const longer = Math.max(image.width, image.height);
    const scale = 140 / longer;
    markerRadiusPx = 1.5 / scale; // ~1.5° equivalent in pixel space
  }

  const onMouseDown = (idx: number) => (e: React.MouseEvent) => {
    if (tool !== 'calibrate') return;
    e.stopPropagation();
    e.preventDefault();
    setDragIndex(idx);
  };

  const onMouseMove = (e: React.MouseEvent<SVGGElement>) => {
    if (dragIndex === null) return;
    const groupEl = e.currentTarget;
    const px = screenToImagePixel(groupEl, e);
    updateCalibrationPoint(dragIndex, px);
  };

  const onMouseUp = () => setDragIndex(null);

  return (
    <g
      transform={transform}
      onMouseMove={onMouseMove}
      onMouseUp={onMouseUp}
      onMouseLeave={onMouseUp}
    >
      {calibrationPoints.map((p, i) => (
        <g key={i} transform={`translate(${p.x} ${p.y})`}>
          <circle
            r={markerRadiusPx}
            fill="#fef3c7"
            stroke="#b45309"
            strokeWidth={markerRadiusPx * 0.18}
            cursor={tool === 'calibrate' ? 'grab' : 'default'}
            onMouseDown={onMouseDown(i)}
          />
          <text
            x={0}
            y={markerRadiusPx * 0.3}
            textAnchor="middle"
            fontSize={markerRadiusPx * 0.9}
            fill="#78350f"
            fontWeight={700}
            pointerEvents="none"
          >
            {i + 1}
          </text>
          {/* Labels rendered in screen-stable size: only when marker is the latest one */}
          {i === calibrationPoints.length - 1 && tool === 'calibrate' && (
            <text
              x={markerRadiusPx * 1.5}
              y={0}
              fontSize={markerRadiusPx * 0.9}
              fill="#78350f"
              pointerEvents="none"
            >
              {CALIBRATION_LABELS[i]}
            </text>
          )}
        </g>
      ))}
    </g>
  );
}
