import { useAppStore } from '../store/useAppStore';

/**
 * Standard Goldmann grid template, drawn in degree-space.
 *
 * - Concentric rings every 10° from 10° to 90°.
 * - Major rings (30°, 60°, 90°) are darker.
 * - Meridians every 30°, plus emphasized horizontal/vertical (which are also at 0/90/180/270).
 * - Cardinal direction labels (Sup/Inf/Nasal/Temporal) depend on OD/OS.
 */

const RING_DEGREES = [10, 20, 30, 40, 50, 60, 70, 80, 90];
const MAJOR_RINGS = new Set([30, 60, 90]);

// Meridians: 0..360 step 30°
const MERIDIAN_ANGLES = Array.from({ length: 12 }, (_, i) => i * 30);

export function TemplateLayer() {
  const eye = useAppStore((s) => s.eye);
  const affineMatrix = useAppStore((s) => s.affineMatrix);
  const visible = !!affineMatrix; // hide grid until image is calibrated to avoid confusion

  if (!visible) {
    // Show only a small fixation cross so the user has a reference.
    return (
      <g pointerEvents="none">
        <line x1={-4} y1={0} x2={4} y2={0} stroke="#9ca3af" strokeWidth={0.4} />
        <line x1={0} y1={-4} x2={0} y2={4} stroke="#9ca3af" strokeWidth={0.4} />
      </g>
    );
  }

  const horizontalLabel = eye === 'OD' ? { left: 'Nasal', right: 'Temporal' } : { left: 'Temporal', right: 'Nasal' };

  return (
    <g pointerEvents="none">
      {/* Rings */}
      {RING_DEGREES.map((r) => (
        <circle
          key={r}
          cx={0}
          cy={0}
          r={r}
          fill="none"
          stroke={MAJOR_RINGS.has(r) ? '#4b5563' : '#9ca3af'}
          strokeWidth={MAJOR_RINGS.has(r) ? 0.35 : 0.18}
        />
      ))}

      {/* Meridians */}
      {MERIDIAN_ANGLES.map((deg) => {
        const rad = (deg * Math.PI) / 180;
        const x = 90 * Math.cos(rad);
        const y = 90 * Math.sin(rad);
        const isCardinal = deg === 0 || deg === 90 || deg === 180 || deg === 270;
        return (
          <line
            key={deg}
            x1={0}
            y1={0}
            x2={x}
            y2={y}
            stroke={isCardinal ? '#4b5563' : '#9ca3af'}
            strokeWidth={isCardinal ? 0.3 : 0.15}
          />
        );
      })}

      {/* Ring labels along the horizontal axis (right side) */}
      {RING_DEGREES.filter((r) => MAJOR_RINGS.has(r)).map((r) => (
        <text
          key={`label-${r}`}
          x={r}
          y={-1.5}
          textAnchor="middle"
          fontSize={3}
          fill="#6b7280"
        >
          {r}°
        </text>
      ))}

      {/* Cardinal labels */}
      <text x={0} y={-95} textAnchor="middle" fontSize={5} fill="#374151" fontWeight={600}>
        Superior
      </text>
      <text x={0} y={99} textAnchor="middle" fontSize={5} fill="#374151" fontWeight={600}>
        Inferior
      </text>
      <text x={-95} y={1.5} textAnchor="end" fontSize={5} fill="#374151" fontWeight={600}>
        {horizontalLabel.left}
      </text>
      <text x={95} y={1.5} textAnchor="start" fontSize={5} fill="#374151" fontWeight={600}>
        {horizontalLabel.right}
      </text>

      {/* Fixation cross at origin */}
      <line x1={-2.5} y1={0} x2={2.5} y2={0} stroke="#1f2937" strokeWidth={0.5} />
      <line x1={0} y1={-2.5} x2={0} y2={2.5} stroke="#1f2937" strokeWidth={0.5} />
    </g>
  );
}
