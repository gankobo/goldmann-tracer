import { useAppStore } from '../store/useAppStore';
import { getPresetById } from '../data/stimulusPresets';

export function ScotomaList() {
  const scotomas = useAppStore((s) => s.scotomas);
  const activeScotomaId = useAppStore((s) => s.activeScotomaId);
  const setActiveScotoma = useAppStore((s) => s.setActiveScotoma);
  const updateScotoma = useAppStore((s) => s.updateScotoma);
  const deleteScotoma = useAppStore((s) => s.deleteScotoma);

  if (scotomas.length === 0) {
    return <div style={{ color: '#9ca3af', fontSize: 12 }}>(No scotomas yet)</div>;
  }

  return (
    <div>
      {scotomas.map((sc) => {
        const isActive = sc.id === activeScotomaId;
        return (
          <div
            key={sc.id}
            className={`scotoma-row ${isActive ? 'scotoma-row--active' : ''}`}
            onClick={() => setActiveScotoma(sc.id)}
          >
            <input
              type="checkbox"
              checked={sc.visible}
              onChange={(e) => updateScotoma(sc.id, { visible: e.target.checked })}
              onClick={(e) => e.stopPropagation()}
              title="Show or hide"
            />
            <span className="scotoma-row__swatch" style={{ background: sc.color }} />
            <span className="scotoma-row__label">
              {sc.label}
              <span style={{ fontSize: 10, color: '#6b7280', marginLeft: 4 }}>
                [{getPresetById(sc.stimulusId)?.label ?? sc.stimulusId}]
              </span>
            </span>
            <span className="scotoma-row__count">
              {sc.points.length} pts {sc.closed ? '' : '(open)'}
            </span>
            <button
              className="scotoma-row__btn"
              title="Delete"
              onClick={(e) => {
                e.stopPropagation();
                if (confirm(`Delete scotoma "${sc.label}"?`)) {
                  deleteScotoma(sc.id);
                }
              }}
            >
              x
            </button>
          </div>
        );
      })}
    </div>
  );
}
