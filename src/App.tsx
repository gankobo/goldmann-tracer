import { useState, useEffect } from 'react';
import { Toolbar } from './components/Toolbar';
import { CanvasStage } from './components/CanvasStage';
import { Sidebar } from './components/Sidebar';
import { ImageImporter } from './components/ImageImporter';
import { StimulusLegend } from './components/StimulusLegend';
import { useAppStore } from './store/useAppStore';
import { useT } from './i18n';
import {
  initAutoSave,
  loadSavedSession,
  restoreSession,
  clearSavedSession,
} from './store/persistence';

export default function App() {
  const t = useT();
  const tool = useAppStore((s) => s.tool);
  const calibrationCount = useAppStore((s) => s.calibrationPoints.length);
  const hasImage = useAppStore((s) => !!s.image);

  const closeActiveIsopter = useAppStore((s) => s.closeActiveIsopter);
  const closeActiveScotoma = useAppStore((s) => s.closeActiveScotoma);

  const canCloseIsopter = useAppStore((s) => {
    const iso = s.isopters.find((i) => i.id === s.activeIsopterId);
    return iso ? !iso.closed && iso.points.length >= 3 : false;
  });
  const canCloseScotoma = useAppStore((s) => {
    const sc = s.scotomas.find((scotoma) => scotoma.id === s.activeScotomaId);
    return sc ? !sc.closed && sc.points.length >= 3 : false;
  });

  // Auto-save: restore banner
  const [savedSession, setSavedSession] = useState<ReturnType<typeof loadSavedSession>>(null);
  const [showRestoreBanner, setShowRestoreBanner] = useState(false);

  useEffect(() => {
    const data = loadSavedSession();
    if (data) {
      setSavedSession(data);
      setShowRestoreBanner(true);
    }
    initAutoSave();
  }, []);

  const onRestore = () => {
    if (savedSession) {
      restoreSession(savedSession);
    }
    setShowRestoreBanner(false);
  };

  const onDismiss = () => {
    setShowRestoreBanner(false);
  };

  const onClear = () => {
    clearSavedSession();
    setShowRestoreBanner(false);
  };

  return (
    <div className="app">
      <Toolbar />
      <div className="app__stage">
        <CanvasStage />
        {!hasImage && <ImageImporter />}
        {showRestoreBanner && (
          <div className="restore-banner">
            <span>{t('autosave.banner')}</span>
            <button className="restore-banner__btn restore-banner__btn--primary" onClick={onRestore}>
              {t('autosave.restore')}
            </button>
            <button className="restore-banner__btn" onClick={onDismiss}>
              {t('autosave.dismiss')}
            </button>
            <button className="restore-banner__btn restore-banner__btn--danger" onClick={onClear}>
              {t('autosave.clear')}
            </button>
          </div>
        )}
        {hasImage && tool === 'calibrate' && calibrationCount < 4 && (
          <div className="calib-banner">
            {t('banner.calibration', { n: String(calibrationCount + 1) })}
          </div>
        )}
        {hasImage && tool === 'trace' && (
          <div className="trace-banner">
            <span>{t('banner.trace')}</span>
            {canCloseIsopter && (
              <button className="banner__finish-btn" onClick={closeActiveIsopter}>
                {t('banner.traceClose')}
              </button>
            )}
          </div>
        )}
        {hasImage && tool === 'trace-scotoma' && (
          <div className="trace-banner trace-banner--scotoma">
            <span>{t('banner.scotoma')}</span>
            {canCloseScotoma && (
              <button className="banner__finish-btn" onClick={closeActiveScotoma}>
                {t('banner.traceClose')}
              </button>
            )}
          </div>
        )}
        {hasImage && tool === 'edit' && (
          <div className="editor-banner">
            {t('banner.edit')}
          </div>
        )}
        <StimulusLegend />
      </div>
      <Sidebar />
    </div>
  );
}
