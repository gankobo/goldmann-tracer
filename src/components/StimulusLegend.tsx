import { useAppStore, useStimulusIdsInUse } from '../store/useAppStore';
import { STIMULUS_PRESETS } from '../data/stimulusPresets';

/**
 * Bottom-right legend showing all stimulus presets, with checkboxes that auto-check
 * whenever an isopter of that stimulus exists. Clicking the checkbox creates or
 * deletes the corresponding isopter.
 *
 * This realizes the original spec: "右下のサイズ・輝度に対応するチェックボックスも連動して変更される."
 */
export function StimulusLegend() {
  const presets = STIMULUS_PRESETS;
  const inUse = useStimulusIdsInUse();
  const isopters = useAppStore((s) => s.isopters);
  const createFromPreset = useAppStore((s) => s.createIsopterFromPreset);
  const deleteIsopter = useAppStore((s) => s.deleteIsopter);
  const setActiveIsopter = useAppStore((s) => s.setActiveIsopter);
  const setSelectedStimulusId = useAppStore((s) => s.setSelectedStimulusId);
  const setTool = useAppStore((s) => s.setTool);
  const affineMatrix = useAppStore((s) => s.affineMatrix);

  const onToggle = (stimulusId: string, willCheck: boolean) => {
    if (willCheck) {
      if (!affineMatrix) {
        alert('まずキャリブレーションを完了してください。');
        return;
      }
      const id = createFromPreset(stimulusId);
      setActiveIsopter(id);
      setSelectedStimulusId(stimulusId);
      setTool('trace');
    } else {
      // Delete *all* isopters with this stimulus (user can delete one-by-one in sidebar if needed).
      const matching = isopters.filter((i) => i.stimulusId === stimulusId);
      if (matching.length === 0) return;
      const ok = confirm(
        `${stimulusId} のイソプター ${matching.length} 個を削除しますか?`
      );
      if (!ok) return;
      matching.forEach((i) => deleteIsopter(i.id));
    }
  };

  // For visualization: pick the color of the most-recent isopter for that stimulus, else preset default.
  const colorFor = (stimulusId: string): string => {
    const matches = isopters.filter((i) => i.stimulusId === stimulusId);
    if (matches.length > 0) return matches[matches.length - 1].color;
    const preset = presets.find((p) => p.id === stimulusId);
    return preset?.defaultColor ?? '#888';
  };

  return (
    <div className="legend" onMouseDown={(e) => e.stopPropagation()}>
      <h4>Stimuli</h4>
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
    </div>
  );
}
