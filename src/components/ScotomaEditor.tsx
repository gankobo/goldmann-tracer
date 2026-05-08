import { useAppStore, useActiveScotoma } from '../store/useAppStore';
import { STIMULUS_PRESETS, getPresetById } from '../data/stimulusPresets';

export function ScotomaEditor() {
  const active = useActiveScotoma();
  const updateScotoma = useAppStore((s) => s.updateScotoma);

  if (!active) {
    return (
      <div style={{ color: '#9ca3af', fontSize: 12 }}>
        (暗点を選択するか、新規作成してください)
      </div>
    );
  }

  const onChangeStimulus = (newId: string) => {
    const preset = getPresetById(newId);
    if (!preset) return;
    updateScotoma(active.id, { stimulusId: preset.id, label: `${preset.label} scotoma` });
  };

  return (
    <div>
      <div className="sidebar__field">
        <label>Stimulus</label>
        <select value={active.stimulusId} onChange={(e) => onChangeStimulus(e.target.value)}>
          {STIMULUS_PRESETS.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
        </select>
      </div>
      <div className="sidebar__field">
        <label>Label</label>
        <input
          value={active.label}
          onChange={(e) => updateScotoma(active.id, { label: e.target.value })}
        />
      </div>
      <div className="sidebar__field">
        <label>Color</label>
        <input
          type="color"
          value={active.color}
          onChange={(e) => updateScotoma(active.id, { color: e.target.value })}
        />
      </div>
      <div className="sidebar__field">
        <label>Thickness</label>
        <input
          type="range"
          min={0.2}
          max={2.5}
          step={0.1}
          value={active.thickness}
          onChange={(e) => updateScotoma(active.id, { thickness: Number(e.target.value) })}
        />
        <span style={{ width: 32, fontSize: 11, color: '#6b7280' }}>
          {active.thickness.toFixed(1)}
        </span>
      </div>
      <div className="sidebar__field">
        <label>Points</label>
        <span style={{ fontSize: 12, color: '#374151' }}>{active.points.length}</span>
      </div>
      <div className="sidebar__field">
        <label>Status</label>
        {active.closed ? (
          <button
            className="toolbar__btn"
            style={{ background: '#fff', color: '#374151', border: '1px solid #d1d5db' }}
            onClick={() => updateScotoma(active.id, { closed: false })}
            title="再び開いて点を追加できるようにする"
          >
            Reopen
          </button>
        ) : (
          <button
            className="toolbar__btn"
            style={{ background: '#10b981', color: '#fff', border: '1px solid #059669' }}
            onClick={() => updateScotoma(active.id, { closed: true })}
            disabled={active.points.length < 3}
            title="暗点を閉じて完了する"
          >
            Close
          </button>
        )}
      </div>
    </div>
  );
}
