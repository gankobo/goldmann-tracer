import { useAppStore } from '../store/useAppStore';

export function IsopterList() {
  const isopters = useAppStore((s) => s.isopters);
  const activeIsopterId = useAppStore((s) => s.activeIsopterId);
  const setActiveIsopter = useAppStore((s) => s.setActiveIsopter);
  const updateIsopter = useAppStore((s) => s.updateIsopter);
  const deleteIsopter = useAppStore((s) => s.deleteIsopter);

  if (isopters.length === 0) {
    return <div style={{ color: '#9ca3af', fontSize: 12 }}>(No isopters yet)</div>;
  }

  return (
    <div>
      {isopters.map((iso) => {
        const isActive = iso.id === activeIsopterId;
        return (
          <div
            key={iso.id}
            className={`isopter-row ${isActive ? 'isopter-row--active' : ''}`}
            onClick={() => setActiveIsopter(iso.id)}
          >
            <input
              type="checkbox"
              checked={iso.visible}
              onChange={(e) => updateIsopter(iso.id, { visible: e.target.checked })}
              onClick={(e) => e.stopPropagation()}
              title="Show or hide"
            />
            <span className="isopter-row__swatch" style={{ background: iso.color }} />
            <span className="isopter-row__label">{iso.label}</span>
            <span className="isopter-row__count">
              {iso.points.length} pts {iso.closed ? '' : '(open)'}
            </span>
            <button
              className="isopter-row__btn"
              title="Delete"
              onClick={(e) => {
                e.stopPropagation();
                if (confirm(`Delete isopter "${iso.label}"?`)) {
                  deleteIsopter(iso.id);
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
