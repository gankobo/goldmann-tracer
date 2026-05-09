import { useAppStore } from '../store/useAppStore';
import { useT } from '../i18n';

const RING_DEGREES = [10, 20, 30, 40, 50, 60, 70, 80, 90];
const MAJOR_RINGS = new Set([30, 60, 90]);
const MERIDIAN_ANGLES = Array.from({ length: 12 }, (_, i) => i * 30);

export function TemplateLayer() {
  const t = useT();
  const eye = useAppStore((s) => s.eye);
  const affineMatrix = useAppStore((s) => s.affineMatrix);
  const visible = !!affineMatrix;

  if (!visible) {
    return (
      <g pointerEvents="none">
        <line x1={-4} y1={0} x2={4} y2={0} stroke="#9ca3af" strokeWidth={0.4} />
        <line x1={0} y1={-4} x2={0} y2={4} stroke="#9ca3af" strokeWidth={0.4} />
      </g>
    );
  }

  const horizontalLabel = eye === 'OD'
    ? { left: t('template.nasal'), right: t('template.temporal') }
    : { left: t('template.temporal'), right: t('template.nasal') };

  return (
    <g pointerEvents="none">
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

      <text x={0} y={-95} textAnchor="middle" fontSize={5} fill="#374151" fontWeight={600}>
        {t('template.superior')}
      </text>
      <text x={0} y={99} textAnchor="middle" fontSize={5} fill="#374151" fontWeight={600}>
        {t('template.inferior')}
      </text>
      <text x={-95} y={1.5} textAnchor="end" fontSize={5} fill="#374151" fontWeight={600}>
        {horizontalLabel.left}
      </text>
      <text x={95} y={1.5} textAnchor="start" fontSize={5} fill="#374151" fontWeight={600}>
        {horizontalLabel.right}
      </text>

      <line x1={-2.5} y1={0} x2={2.5} y2={0} stroke="#1f2937" strokeWidth={0.5} />
      <line x1={0} y1={-2.5} x2={0} y2={2.5} stroke="#1f2937" strokeWidth={0.5} />
    </g>
  );
}
