import { useAppStore, useActiveIsopter } from '../store/useAppStore';
import { STIMULUS_PRESETS, getPresetById } from '../data/stimulusPresets';
import { isStimulusStyleRepresentative } from '../core/stimulusStyleGroups';

export function IsopterEditor() {
  const active = useActiveIsopter();
  const isopters = useAppStore((s) => s.isopters);
  const updateIsopter = useAppStore((s) => s.updateIsopter);

  if (!active) {
    return (
      <div style={{ color: '#9ca3af', fontSize: 12 }}>
        (Select an isopter from the list or create a new one.)
      </div>
    );
  }

  const canEditStyle = isStimulusStyleRepresentative(isopters, active);
  const styleLockTitle = canEditStyle
    ? undefined
    : 'Style is locked to the first isopter for this stimulus.';

  const onChangeStimulus = (newId: string) => {
    const preset = getPresetById(newId);
    if (!preset) return;
    updateIsopter(active.id, {
      stimulusId: preset.id,
      label: preset.label,
      color: preset.defaultColor,
      thickness: preset.defaultThickness,
      dashed: preset.defaultDashed,
    });
  };

  const onResetColor = () => {
    const preset = getPresetById(active.stimulusId);
    if (!preset) return;
    updateIsopter(active.id, {
      color: preset.defaultColor,
      thickness: preset.defaultThickness,
      dashed: preset.defaultDashed,
    });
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
          disabled={!canEditStyle}
          title={styleLockTitle}
        />
        <button
          className="toolbar__btn editor-secondary-btn"
          onClick={onResetColor}
          title={styleLockTitle ?? 'Restore the preset style'}
          disabled={!canEditStyle}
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
          disabled={!canEditStyle}
          title={styleLockTitle}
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
          disabled={!canEditStyle}
          title={styleLockTitle}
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
            className="toolbar__btn editor-secondary-btn"
            onClick={() => updateIsopter(active.id, { closed: false })}
            title="Reopen this isopter so more points can be added"
          >
            Reopen
          </button>
        ) : (
          <button
            className="toolbar__btn editor-close-btn"
            onClick={() => updateIsopter(active.id, { closed: true })}
            disabled={active.points.length < 3}
            title="Close and finish this isopter"
          >
            Close
          </button>
        )}
      </div>
    </div>
  );
}
