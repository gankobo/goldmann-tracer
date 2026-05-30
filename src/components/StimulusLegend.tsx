import { useAppStore, useStimulusIdsInUse } from '../store/useAppStore';
import { STIMULUS_PRESETS, getPresetById } from '../data/stimulusPresets';
import { computeScotomaSolidAngleByStimulus } from '../core/solidAngle';
import { useT } from '../i18n';

export function StimulusLegend() {
  const t = useT();
  const presets = STIMULUS_PRESETS;
  const inUse = useStimulusIdsInUse();
  const isopters = useAppStore((s) => s.isopters);
  const scotomas = useAppStore((s) => s.scotomas);
  const createFromPreset = useAppStore((s) => s.createIsopterFromPreset);
  const deleteIsopter = useAppStore((s) => s.deleteIsopter);
  const setActiveIsopter = useAppStore((s) => s.setActiveIsopter);
  const setSelectedStimulusId = useAppStore((s) => s.setSelectedStimulusId);
  const setTool = useAppStore((s) => s.setTool);
  const affineMatrix = useAppStore((s) => s.affineMatrix);

  const onToggle = (stimulusId: string, willCheck: boolean) => {
    if (willCheck) {
      if (!affineMatrix) {
        alert(t('legend.calibrateFirst'));
        return;
      }
      const id = createFromPreset(stimulusId);
      setActiveIsopter(id);
      setSelectedStimulusId(stimulusId);
      setTool('trace');
    } else {
      const matching = isopters.filter((i) => i.stimulusId === stimulusId);
      if (matching.length === 0) return;
      const ok = confirm(t('legend.deleteAll', { stimulus: stimulusId, n: matching.length }));
      if (!ok) return;
      matching.forEach((i) => deleteIsopter(i.id));
    }
  };

  const colorFor = (stimulusId: string): string => {
    const matches = isopters.filter((i) => i.stimulusId === stimulusId);
    if (matches.length > 0) return matches[matches.length - 1].color;
    const preset = presets.find((p) => p.id === stimulusId);
    return preset?.defaultColor ?? '#888';
  };

  const solidAngleRows = computeScotomaSolidAngleByStimulus(scotomas);
  const totalDeg2 = solidAngleRows.reduce((sum, row) => sum + row.solidAngleDeg2, 0);
  const stimulusLabel = (stimulusId: string) => getPresetById(stimulusId)?.label ?? stimulusId;
  const formatDeg2 = (value: number) => `${value.toFixed(1)} deg²`;

  return (
    <div className="legend" onMouseDown={(e) => e.stopPropagation()}>
      <h4>{t('legend.stimuli')}</h4>
      {presets.map((p) => {
        const checked = inUse.has(p.id);
        return (
          <label key={p.id} className="legend__row">
            <input
              type="checkbox"
              checked={checked}
              onChange={(e) => onToggle(p.id, e.target.checked)}
            />
            <span
              className="legend__row__swatch"
              style={{ background: colorFor(p.id) }}
            />
            <span
              className={`legend__row__label ${checked ? 'legend__row__label--inuse' : ''}`}
            >
              {p.label}
            </span>
          </label>
        );
      })}

      <h4 style={{ marginTop: 12 }}>{t('legend.scotomaSolidAngle')}</h4>
      {solidAngleRows.length === 0 ? (
        <div className="legend__row legend__row--note">{t('legend.none')}</div>
      ) : (
        <>
          {solidAngleRows.map((row) => (
            <div key={row.stimulusId} className="legend__row legend__row--metric">
              <span className="legend__row__label">{stimulusLabel(row.stimulusId)}</span>
              <span className="legend__row__value">{formatDeg2(row.solidAngleDeg2)}</span>
            </div>
          ))}
          <div className="legend__row legend__row--metric legend__row--total">
            <span className="legend__row__label">{t('legend.total')}</span>
            <span className="legend__row__value">{formatDeg2(totalDeg2)}</span>
          </div>
        </>
      )}
    </div>
  );
}
