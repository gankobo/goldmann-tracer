import { useState, useCallback } from 'react';
import { useAppStore } from '../store/useAppStore';
import { useT } from '../i18n';

function formatTime(ms: number): string {
  const d = new Date(ms);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function IsopterList() {
  const t = useT();
  const isopters = useAppStore((s) => s.isopters);
  const activeIsopterId = useAppStore((s) => s.activeIsopterId);
  const setActiveIsopter = useAppStore((s) => s.setActiveIsopter);
  const updateIsopter = useAppStore((s) => s.updateIsopter);
  const deleteIsopter = useAppStore((s) => s.deleteIsopter);
  const reorderIsopters = useAppStore((s) => s.reorderIsopters);

  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dropTarget, setDropTarget] = useState<number | null>(null);

  const numbering = useCallback(() => {
    const groups = new Map<string, string[]>();
    for (const iso of isopters) {
      const arr = groups.get(iso.stimulusId) ?? [];
      arr.push(iso.id);
      groups.set(iso.stimulusId, arr);
    }
    const map = new Map<string, string>();
    for (const [, ids] of groups) {
      if (ids.length >= 2) {
        const sorted = [...ids].sort((a, b) => {
          const ia = isopters.find((i) => i.id === a)!;
          const ib = isopters.find((i) => i.id === b)!;
          return ia.createdAt - ib.createdAt;
        });
        sorted.forEach((id, i) => map.set(id, `#${i + 1}`));
      }
    }
    return map;
  }, [isopters]);

  const numbers = numbering();

  if (isopters.length === 0) {
    return <div style={{ color: '#9ca3af', fontSize: 12 }}>{t('list.noIsopters')}</div>;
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
      reorderIsopters(dragIndex, toIndex);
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
      {isopters.map((iso, index) => {
        const isActive = iso.id === activeIsopterId;
        const num = numbers.get(iso.id);
        const isDragOver = dropTarget === index && dragIndex !== index;
        return (
          <div
            key={iso.id}
            className={`isopter-row ${isActive ? 'isopter-row--active' : ''}`}
            style={{
              borderTop: isDragOver ? '2px solid #2563eb' : '2px solid transparent',
              opacity: dragIndex === index ? 0.4 : 1,
            }}
            draggable
            onDragStart={(e) => handleDragStart(e, index)}
            onDragOver={(e) => handleDragOver(e, index)}
            onDragLeave={handleDragLeave}
            onDrop={(e) => handleDrop(e, index)}
            onDragEnd={handleDragEnd}
            onClick={() => setActiveIsopter(iso.id)}
          >
            <input
              type="checkbox"
              checked={iso.visible}
              onChange={(e) => updateIsopter(iso.id, { visible: e.target.checked })}
              onClick={(e) => e.stopPropagation()}
              title={t('list.showHide')}
            />
            <span className="isopter-row__swatch" style={{ background: iso.color }} />
            <span className="isopter-row__label">
              {iso.label}
              {num && <span style={{ fontSize: 10, color: '#6b7280', marginLeft: 2 }}>{num}</span>}
            </span>
            <span className="isopter-row__count">
              {t('list.pts', { n: iso.points.length })} {iso.closed ? '' : t('list.open')}
            </span>
            <span style={{ fontSize: 10, color: '#9ca3af', marginLeft: 2 }}>
              {formatTime(iso.createdAt)}
            </span>
            <button
              className="isopter-row__btn"
              title={t('list.delete')}
              onClick={(e) => {
                e.stopPropagation();
                if (confirm(t('list.deleteIsopter', { name: iso.label }))) {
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
