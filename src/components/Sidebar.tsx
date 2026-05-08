import { useAppStore } from '../store/useAppStore';
import { IsopterList } from './IsopterList';
import { IsopterEditor } from './IsopterEditor';
import { ScotomaList } from './ScotomaList';
import { ScotomaEditor } from './ScotomaEditor';
import { STIMULUS_PRESETS } from '../data/stimulusPresets';
import type { Eye } from '../store/types';

export function Sidebar() {
  const eye = useAppStore((s) => s.eye);
  const setEye = useAppStore((s) => s.setEye);
  const patient = useAppStore((s) => s.patient);
  const setPatient = useAppStore((s) => s.setPatient);
  const selectedStimulusId = useAppStore((s) => s.selectedStimulusId);
  const setSelectedStimulusId = useAppStore((s) => s.setSelectedStimulusId);
  const createIsopterFromPreset = useAppStore((s) => s.createIsopterFromPreset);
  const setTool = useAppStore((s) => s.setTool);
  const affineMatrix = useAppStore((s) => s.affineMatrix);
  const createScotomaFromPreset = useAppStore((s) => s.createScotomaFromPreset);

  const eyes: Eye[] = ['OD', 'OS'];

  return (
    <aside className="app__sidebar">
      <div className="sidebar__section">
        <h3>Eye / 検査眼</h3>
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
        <h3>Patient / 患者情報</h3>
        <div className="sidebar__field">
          <label>ID hash</label>
          <input
            value={patient.patientIdHash}
            onChange={(e) => setPatient({ patientIdHash: e.target.value })}
          />
        </div>
        <div className="sidebar__field">
          <label>Date</label>
          <input
            type="date"
            value={patient.examDate}
            onChange={(e) => setPatient({ examDate: e.target.value })}
          />
        </div>
        <div className="sidebar__field">
          <label>Examiner</label>
          <input
            value={patient.examiner}
            onChange={(e) => setPatient({ examiner: e.target.value })}
          />
        </div>
        <div className="sidebar__field">
          <label>VA</label>
          <input
            placeholder="20/20 etc."
            value={patient.visualAcuity}
            onChange={(e) => setPatient({ visualAcuity: e.target.value })}
          />
        </div>
        <div className="sidebar__field">
          <label>Refraction</label>
          <input
            placeholder="−1.50 cyl..."
            value={patient.refraction}
            onChange={(e) => setPatient({ refraction: e.target.value })}
          />
        </div>
        <div className="sidebar__field">
          <label>Fixation</label>
          <input
            placeholder="Good / Fair / Poor"
            value={patient.fixationQuality}
            onChange={(e) => setPatient({ fixationQuality: e.target.value })}
          />
        </div>
        <div className="sidebar__field">
          <label>Comments</label>
          <textarea
            value={patient.comments}
            onChange={(e) => setPatient({ comments: e.target.value })}
          />
        </div>
      </div>

      <div className="sidebar__section">
        <h3>New Isopter / 新規イソプター</h3>
        <div className="sidebar__field">
          <label>Stimulus</label>
          <select
            value={selectedStimulusId}
            onChange={(e) => setSelectedStimulusId(e.target.value)}
          >
            {STIMULUS_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </div>
        <button
          className="toolbar__btn"
          style={{
            width: '100%',
            background: '#2563eb',
            color: '#fff',
            borderColor: '#2563eb',
            padding: 6,
          }}
          disabled={!affineMatrix}
          title={affineMatrix ? '' : 'まずキャリブレーションを完了してください'}
          onClick={() => {
            createIsopterFromPreset(selectedStimulusId);
            setTool('trace');
          }}
        >
          + Create &amp; Start Tracing
        </button>
      </div>

      <div className="sidebar__section">
        <h3>Isopters</h3>
        <IsopterList />
      </div>

      <div className="sidebar__section">
        <h3>Edit Active Isopter</h3>
        <IsopterEditor />
      </div>

      <div className="sidebar__section">
        <h3>Scotoma / 暗点</h3>
        <button
          className="toolbar__btn"
          style={{
            width: '100%',
            background: '#b91c1c',
            color: '#fff',
            borderColor: '#b91c1c',
            padding: 6,
            marginBottom: 8,
          }}
          disabled={!affineMatrix}
          title={affineMatrix ? '' : 'まずキャリブレーションを完了してください'}
          onClick={() => {
            createScotomaFromPreset(selectedStimulusId);
            setTool('trace-scotoma');
          }}
        >
          + New Scotoma
        </button>
        <ScotomaList />
      </div>

      <div className="sidebar__section">
        <h3>Edit Active Scotoma</h3>
        <ScotomaEditor />
      </div>
    </aside>
  );
}
