import { useState, useCallback } from 'react';
import { useAppStore } from '../store/useAppStore';
import { getPresetById } from '../data/stimulusPresets';
import { useT } from '../i18n';

function formatTime(ms: number): string {
  const d = new Date(ms);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function ScotomaList() {
  const t = useT();
  const scotomas = useAppStore((s) => s.scotomas);
  const activeScotomaId = useAppStore((s) => s.activeScotomaId);
  const setActiveScotoma = useAppStore((s) => s.setActiveScotoma);
  const updateScotoma = useAppStore((s) => s.updateScotoma);
  const deleteScotoma = useAppStore((s) => s.deleteScotoma);
  const reorderScotomas = useAppStore((s) => s.reorderScotomas);

  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dropTarget, setDropTarget] = useState<number | null>(null);

  const numbering = useCallback(() => {
    const groups = new Map<string, string[]>();
    for (const sc of scotomas) {
      const arr = groups.get(sc.stimulusId) ?? [];
      arr.push(sc.id);
      groups.set(sc.stimulusId, arr);
    }
    const map = new Map<string, string>();
    for (const [, ids] of groups) {
      if (ids.length >= 2) {
        const sorted = [...ids].sort((a, b) => {
          const sa = scotomas.find((s) => s.id === a)!;
          const sb = scotomas.find((s) => s.id === b)!;
          return sa.createdAt - sb.createdAt;
        });
        sorted.forEach((id, i) => map.set(id, `#${i + 1}`));
      }
    }
    return map;
  }, [scotomas]);

  const numbers = numbering();

  if (scotomas.length === 0) {
    return <div style={{ color: '#9ca3af', fontSize: 12 }}>{t('list.noScotomas')}</div>;
  }

  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDragIndex(index);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(index));
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDropTarget(index);
  };

  const handleDragLeave = () => {
    setDropTarget(null);
  };

  const handleDrop = (e: React.DragEvent, toIndex: number) => {
    e.preventDefault();
    if (dragIndex !== null && dragIndex !== toIndex) {
      reorderScotomas(dragIndex, toIndex);
    }
    setDragIndex(null);
    setDropTarget(null);
  };

  const handleDragEnd = () => {
    setDragIndex(null);
    setDropTarget(null);
  };

  return (
    <div>
      {scotomas.map((sc, index) => {
        const isActive = sc.id === activeScotomaId;
        const num = numbers.get(sc.id);
        const isDragOver = dropTarget === index && dragIndex !== index;
        return (
          <div
            key={sc.id}
            className={`scotoma-row ${isActive ? 'scotoma-row--active' : ''}`}
            style={{
              borderTop: isDragOver ? '2px solid #b91c1c' : '2px solid transparent',
              opacity: dragIndex === index ? 0.4 : 1,
            }}
            draggable
            onDragStart={(e) => handleDragStart(e, index)}
            onDragOver={(e) => handleDragOver(e, index)}
            onDragLeave={handleDragLeave}
            onDrop={(e) => handleDrop(e, index)}
            onDragEnd={handleDragEnd}
            onClick={() => setActiveScotoma(sc.id)}
          >
            <input
              type="checkbox"
              checked={sc.visible}
              onChange={(e) => updateScotoma(sc.id, { visible: e.target.checked })}
              onClick={(e) => e.stopPropagation()}
              title={t('list.showHide')}
            />
            <span className="scotoma-row__swatch" style={{ background: sc.color }} />
            <span className="scotoma-row__label">
              {sc.label}
              {num && <span style={{ fontSize: 10, color: '#6b7280', marginLeft: 2 }}>{num}</span>}
              <span style={{ fontSize: 10, color: '#6b7280', marginLeft: 4 }}>
                [{getPresetById(sc.stimulusId)?.label ?? sc.stimulusId}]
              </span>
            </span>
            <span className="scotoma-row__count">
              {t('list.pts', { n: sc.points.length })} {sc.closed ? '' : t('list.open')}
            </span>
            <span style={{ fontSize: 10, color: '#9ca3af', marginLeft: 2 }}>
              {formatTime(sc.createdAt)}
            </span>
            <button
              className="scotoma-row__btn"
              title={t('list.delete')}
              onClick={(e) => {
                e.stopPropagation();
                if (confirm(t('list.deleteScotoma', { name: sc.label }))) {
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
