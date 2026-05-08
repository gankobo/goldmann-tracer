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

  // Whether the active isopter/scotoma is open (not yet closed) and has enough points
  const canCloseIsopter = useAppStore((s) => {
    const iso = s.isopters.find((i) => i.id === s.activeIsopterId);
    return iso ? !iso.closed && iso.points.length >= 3 : false;
  });
  const canCloseScotoma = useAppStore((s) => {
    const sc = s.scotomas.find((sc) => sc.id === s.activeScotomaId);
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
            キャリブレーション {calibrationCount + 1}/4 — クリック順:
            上 (70° Sup) → 右 (90°) → 下 (70° Inf) → 左 (90°)
          </div>
        )}
        {hasImage && tool === 'trace' && (
          <div className="trace-banner">
            <span>トレースモード: クリックで描画 / ダブルクリック or Enter で完了</span>
            {canCloseIsopter && (
              <button className="banner__finish-btn" onClick={closeActiveIsopter}>
                完了
              </button>
            )}
          </div>
        )}
        {hasImage && tool === 'trace-scotoma' && (
          <div className="trace-banner trace-banner--scotoma">
            <span>暗点トレース: クリックで輪郭を描画 / ダブルクリック or Enter で完了</span>
            {canCloseScotoma && (
              <button className="banner__finish-btn" onClick={closeActiveScotoma}>
                完了
              </button>
            )}
          </div>
        )}
        {hasImage && tool === 'edit' && (
          <div className="editor-banner">
            編集モード: 制御点をドラッグで移動 / Shift+クリックで削除
          </div>
        )}
        <StimulusLegend />
      </div>
      <Sidebar />
    </div>
  );
}
