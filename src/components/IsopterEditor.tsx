import { useAppStore, useActiveIsopter } from '../store/useAppStore';
import { STIMULUS_PRESETS, getPresetById } from '../data/stimulusPresets';
import { isStimulusStyleRepresentative } from '../core/stimulusStyleGroups';
import { useT } from '../i18n';

export function IsopterEditor() {
  const t = useT();
  const active = useActiveIsopter();
  const isopters = useAppStore((s) => s.isopters);
  const updateIsopter = useAppStore((s) => s.updateIsopter);

  if (!active) {
    return (
      <div style={{ color: '#9ca3af', fontSize: 12 }}>
        {t('editor.selectIsopter')}
      </div>
    );
  }

  const canEditStyle = isStimulusStyleRepresentative(isopters, active);
  const styleLockTitle = canEditStyle
    ? undefined
    : t('editor.styleLocked');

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
        <label>{t('editor.stimulus')}</label>
        <select value={active.stimulusId} onChange={(e) => onChangeStimulus(e.target.value)}>
          {STIMULUS_PRESETS.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
        </select>
      </div>
      <div className="sidebar__field">
        <label>{t('editor.color')}</label>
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
          title={styleLockTitle ?? t('editor.resetStyleHint')}
          disabled={!canEditStyle}
        >
          {t('editor.resetStyle')}
        </button>
      </div>
      <div className="sidebar__field">
        <label>{t('editor.thickness')}</label>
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
        <label>{t('editor.dashed')}</label>
        <input
          type="checkbox"
          checked={active.dashed}
          onChange={(e) => updateIsopter(active.id, { dashed: e.target.checked })}
          disabled={!canEditStyle}
          title={styleLockTitle}
        />
      </div>
      <div className="sidebar__field">
        <label>{t('editor.points')}</label>
        <span style={{ fontSize: 12, color: '#374151' }}>{active.points.length}</span>
      </div>
      <div className="sidebar__field">
        <label>{t('editor.status')}</label>
        {active.closed ? (
          <button
            className="toolbar__btn editor-secondary-btn"
            onClick={() => updateIsopter(active.id, { closed: false })}
            title={t('editor.reopenIsopterHint')}
          >
            {t('editor.reopen')}
          </button>
        ) : (
          <button
            className="toolbar__btn editor-close-btn"
            onClick={() => updateIsopter(active.id, { closed: true })}
            disabled={active.points.length < 3}
            title={t('editor.closeIsopterHint')}
          >
            {t('editor.close')}
          </button>
        )}
      </div>
    </div>
  );
}
