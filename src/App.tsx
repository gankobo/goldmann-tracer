import { Toolbar } from './components/Toolbar';
import { CanvasStage } from './components/CanvasStage';
import { Sidebar } from './components/Sidebar';
import { ImageImporter } from './components/ImageImporter';
import { StimulusLegend } from './components/StimulusLegend';
import { useAppStore } from './store/useAppStore';

export default function App() {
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

  return (
    <div className="app">
      <Toolbar />
      <div className="app__stage">
        <CanvasStage />
        {!hasImage && <ImageImporter />}
        {hasImage && tool === 'calibrate' && calibrationCount < 4 && (
          <div className="calib-banner">
            Calibration {calibrationCount + 1}/4 - click in order: Top (70 deg Sup) - Right
            (90 deg) - Bottom (70 deg Inf) - Left (90 deg)
          </div>
        )}
        {hasImage && tool === 'trace' && (
          <div className="trace-banner">
            <span>Trace mode: click to add points. Double-click or press Enter to close.</span>
            {canCloseIsopter && (
              <button className="banner__finish-btn" onClick={closeActiveIsopter}>
                Close
              </button>
            )}
          </div>
        )}
        {hasImage && tool === 'trace-scotoma' && (
          <div className="trace-banner trace-banner--scotoma">
            <span>
              Scotoma mode: click to add boundary points. Double-click or press Enter to close.
            </span>
            {canCloseScotoma && (
              <button className="banner__finish-btn" onClick={closeActiveScotoma}>
                Close
              </button>
            )}
          </div>
        )}
        {hasImage && tool === 'edit' && (
          <div className="editor-banner">
            Edit mode: drag control points to move them. Shift-click a point to delete it.
          </div>
        )}
        <StimulusLegend />
      </div>
      <Sidebar />
    </div>
  );
}
