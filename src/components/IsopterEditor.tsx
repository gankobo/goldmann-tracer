import { useAppStore, useActiveIsopter } from '../store/useAppStore';
import { STIMULUS_PRESETS, getPresetById } from '../data/stimulusPresets';

export function IsopterEditor() {
  const active = useActiveIsopter();
  const updateIsopter = useAppStore((s) => s.updateIsopter);

  if (!active) {
    return (
      <div style={{ color: '#9ca3af', fontSize: 12 }}>
        (左のリストでイソプターを選択するか、新規作成してください)
      </div>
    );
  }

  const onChangeStimulus = (newId: string) => {
    const preset = getPresetById(newId);
    if (!preset) return;
    // Update label and stimulus reference; KEEP existing color/thickness so user-customized
    // colors don't get lost. They can manually re-pick the default color if they want.
    updateIsopter(active.id, { stimulusId: preset.id, label: preset.label });
  };

  const onResetColor = () => {
    const preset = getPresetById(active.stimulusId);
    if (!preset) return;
    updateIsopter(active.id, { color: preset.defaultColor, thickness: preset.defaultThickness });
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
        <label>Color</label>
        <input
          type="color"
          value={active.color}
          onChange={(e) => updateIsopter(active.id, { color: e.target.value })}
        />
        <button
          className="toolbar__btn"
          style={{ background: '#fff', color: '#374151', border: '1px solid #d1d5db' }}
          onClick={onResetColor}
          title="プリセットの既定色に戻す"
        >
          Reset
        </button>
      </div>
      <div className="sidebar__field">
        <label>Thickness</label>
        <input
          type="range"
          min={0.2}
          max={2.5}
          step={0.1}
          value={active.thickness}
          onChange={(e) => updateIsopter(active.id, { thickness: Number(e.target.value) })}
        />
        <span style={{ width: 32, fontSize: 11, color: '#6b7280' }}>
          {active.thickness.toFixed(1)}
        </span>
      </div>
      <div className="sidebar__field">
        <label>Dashed</label>
        <input
          type="checkbox"
          checked={active.dashed}
          onChange={(e) => updateIsopter(active.id, { dashed: e.target.checked })}
        />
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
            onClick={() => updateIsopter(active.id, { closed: false })}
            title="再び開いて点を追加できるようにする"
          >
            Reopen
          </button>
        ) : (
          <button
            className="toolbar__btn"
            style={{ background: '#10b981', color: '#fff', border: '1px solid #059669' }}
            onClick={() => updateIsopter(active.id, { closed: true })}
            disabled={active.points.length < 3}
            title="イソプターを閉じて完了する"
          >
            Close
          </button>
        )}
      </div>
    </div>
  );
}
