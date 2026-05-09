import { useAppStore } from '../store/useAppStore';
import { IsopterList } from './IsopterList';
import { IsopterEditor } from './IsopterEditor';
import { ScotomaList } from './ScotomaList';
import { ScotomaEditor } from './ScotomaEditor';
import { STIMULUS_PRESETS } from '../data/stimulusPresets';
import { useT } from '../i18n';
import type { Eye } from '../store/types';

export function Sidebar() {
  const t = useT();
  const eye = useAppStore((s) => s.eye);
  const setEye = useAppStore((s) => s.setEye);
  const patient = useAppStore((s) => s.patient);
  const setPatient = useAppStore((s) => s.setPatient);
  const selectedStimulusId = useAppStore((s) => s.selectedStimulusId);
  const setSelectedStimulusId = useAppStore((s) => s.setSelectedStimulusId);
  const createIsopterFromPreset = useAppStore((s) => s.createIsopterFromPreset);
  const createScotomaFromPreset = useAppStore((s) => s.createScotomaFromPreset);
  const setTool = useAppStore((s) => s.setTool);
  const affineMatrix = useAppStore((s) => s.affineMatrix);

  const eyes: Eye[] = ['OD', 'OS'];

  return (
    <aside className="app__sidebar">
      <div className="sidebar__section release-note">
        <strong>{t('sidebar.disclaimer')}</strong>
        <span>{t('sidebar.disclaimerDetail')}</span>
      </div>

      <div className="sidebar__section">
        <h3>{t('sidebar.eye')}</h3>
        <div className="eye-toggle">
          {eyes.map((e) => (
            <button
              key={e}
              className={eye === e ? 'eye-toggle--active' : ''}
              onClick={() => setEye(e)}
            >
              {e}
            </button>
          ))}
        </div>
      </div>

      <div className="sidebar__section patient-form">
        <h3>{t('sidebar.patient')}</h3>
        <div className="sidebar__field">
          <label>{t('sidebar.idHash')}</label>
          <input
            value={patient.patientIdHash}
            onChange={(e) => setPatient({ patientIdHash: e.target.value })}
          />
        </div>
        <div className="sidebar__field">
          <label>{t('sidebar.date')}</label>
          <input
            type="date"
            value={patient.examDate}
            onChange={(e) => setPatient({ examDate: e.target.value })}
          />
        </div>
        <div className="sidebar__field">
          <label>{t('sidebar.examiner')}</label>
          <input value={patient.examiner} onChange={(e) => setPatient({ examiner: e.target.value })} />
        </div>
        <div className="sidebar__field">
          <label>{t('sidebar.va')}</label>
          <input
            placeholder={t('sidebar.vaPlaceholder')}
            value={patient.visualAcuity}
            onChange={(e) => setPatient({ visualAcuity: e.target.value })}
          />
        </div>
        <div className="sidebar__field">
          <label>{t('sidebar.refraction')}</label>
          <input
            placeholder={t('sidebar.refractionPlaceholder')}
            value={patient.refraction}
            onChange={(e) => setPatient({ refraction: e.target.value })}
          />
        </div>
        <div className="sidebar__field">
          <label>{t('sidebar.fixation')}</label>
          <input
            placeholder={t('sidebar.fixationPlaceholder')}
            value={patient.fixationQuality}
            onChange={(e) => setPatient({ fixationQuality: e.target.value })}
          />
        </div>
        <div className="sidebar__field">
          <label>{t('sidebar.comments')}</label>
          <textarea value={patient.comments} onChange={(e) => setPatient({ comments: e.target.value })} />
        </div>
      </div>

      <div className="sidebar__section">
        <h3>{t('sidebar.newIsopter')}</h3>
        <div className="sidebar__field">
          <label>{t('sidebar.stimulus')}</label>
          <select value={selectedStimulusId} onChange={(e) => setSelectedStimulusId(e.target.value)}>
            {STIMULUS_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </div>
        <button
          className="toolbar__btn primary-action"
          disabled={!affineMatrix}
          title={affineMatrix ? '' : t('sidebar.calibrateFirst')}
          onClick={() => {
            createIsopterFromPreset(selectedStimulusId);
            setTool('trace');
          }}
        >
          {t('sidebar.createAndTrace')}
        </button>
      </div>

      <div className="sidebar__section">
        <h3>{t('sidebar.isopters')}</h3>
        <IsopterList />
      </div>

      <div className="sidebar__section">
        <h3>{t('sidebar.editActiveIsopter')}</h3>
        <IsopterEditor />
      </div>

      <div className="sidebar__section">
        <h3>{t('sidebar.scotoma')}</h3>
        <button
          className="toolbar__btn scotoma-action"
          disabled={!affineMatrix}
          title={affineMatrix ? '' : t('sidebar.calibrateFirst')}
          onClick={() => {
            createScotomaFromPreset(selectedStimulusId);
            setTool('trace-scotoma');
          }}
        >
          {t('sidebar.newScotoma')}
        </button>
        <ScotomaList />
      </div>

      <div className="sidebar__section">
        <h3>{t('sidebar.editActiveScotoma')}</h3>
        <ScotomaEditor />
      </div>
    </aside>
  );
}
