import { useAppStore, useActiveScotoma } from '../store/useAppStore';
import { STIMULUS_PRESETS, getPresetById } from '../data/stimulusPresets';
import { isStimulusStyleRepresentative } from '../core/stimulusStyleGroups';
import { useT } from '../i18n';

export function ScotomaEditor() {
  const t = useT();
  const active = useActiveScotoma();
  const scotomas = useAppStore((s) => s.scotomas);
  const updateScotoma = useAppStore((s) => s.updateScotoma);

  if (!active) {
    return (
      <div style={{ color: '#9ca3af', fontSize: 12 }}>
        {t('editor.selectScotoma')}
      </div>
    );
  }

  const canEditStyle = isStimulusStyleRepresentative(scotomas, active);
  const styleLockTitle = canEditStyle
    ? undefined
    : t('editor.scotomaStyleLocked');

  const onChangeStimulus = (newId: string) => {
    const preset = getPresetById(newId);
    if (!preset) return;
    updateScotoma(active.id, { stimulusId: preset.id, label: `${preset.label} scotoma` });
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
        <label>{t('editor.label')}</label>
        <input value={active.label} onChange={(e) => updateScotoma(active.id, { label: e.target.value })} />
      </div>
      <div className="sidebar__field">
        <label>{t('editor.color')}</label>
        <input
          type="color"
          value={active.color}
          onChange={(e) => updateScotoma(active.id, { color: e.target.value })}
          disabled={!canEditStyle}
          title={styleLockTitle}
        />
      </div>
      <div className="sidebar__field">
        <label>{t('editor.thickness')}</label>
        <input
          type="range"
          min={0.2}
          max={2.5}
          step={0.1}
          value={active.thickness}
          onChange={(e) => updateScotoma(active.id, { thickness: Number(e.target.value) })}
          disabled={!canEditStyle}
          title={styleLockTitle}
        />
        <span style={{ width: 32, fontSize: 11, color: '#6b7280' }}>
          {active.thickness.toFixed(1)}
        </span>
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
            onClick={() => updateScotoma(active.id, { closed: false })}
            title={t('editor.reopenScotomaHint')}
          >
            {t('editor.reopen')}
          </button>
        ) : (
          <button
            className="toolbar__btn editor-close-btn"
            onClick={() => updateScotoma(active.id, { closed: true })}
            disabled={active.points.length < 3}
            title={t('editor.closeScotomaHint')}
          >
            {t('editor.close')}
          </button>
        )}
      </div>
    </div>
  );
}
