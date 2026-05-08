import { useRef } from 'react';
import { useAppStore } from '../store/useAppStore';
import { exportPNG } from '../utils/exportPNG';
import { exportPDF } from '../utils/exportPDF';
import { exportJSON, importJSON } from '../utils/exportJSON';
import type { Tool } from '../store/types';

const TOOLS: { id: Tool; label: string; hint: string }[] = [
  { id: 'pan', label: 'Pan', hint: 'Move the stage (V)' },
  { id: 'calibrate', label: 'Calibrate', hint: 'Calibrate image alignment (C)' },
  { id: 'trace', label: 'Trace', hint: 'Trace an isopter (T)' },
  { id: 'trace-scotoma', label: 'Scotoma', hint: 'Trace a scotoma (S)' },
  { id: 'edit', label: 'Edit', hint: 'Edit traced points (E)' },
];

export function Toolbar() {
  const tool = useAppStore((s) => s.tool);
  const setTool = useAppStore((s) => s.setTool);
  const image = useAppStore((s) => s.image);
  const loadImage = useAppStore((s) => s.loadImage);
  const resetAll = useAppStore((s) => s.resetAll);
  const resetCalibration = useAppStore((s) => s.resetCalibration);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const jsonInputRef = useRef<HTMLInputElement>(null);

  const onPickImage = () => fileInputRef.current?.click();
  const onPickJson = () => jsonInputRef.current?.click();

  const onImageFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const url = reader.result as string;
      const img = new Image();
      img.onload = () => {
        loadImage({ url, width: img.naturalWidth, height: img.naturalHeight, filename: file.name });
      };
      img.src = url;
    };
    reader.readAsDataURL(file);
  };

  return (
    <header className="app__toolbar">
      <span className="toolbar__title">Goldmann Tracer</span>

      <div className="toolbar__group">
        <button className="toolbar__btn" onClick={onPickImage} title="Open a visual field image">
          Open Image
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          style={{ display: 'none' }}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onImageFile(file);
            e.target.value = '';
          }}
        />
        <button
          className="toolbar__btn"
          disabled={!image}
          onClick={resetCalibration}
          title="Clear calibration points and recalibrate"
        >
          Re-calibrate
        </button>
      </div>

      <div className="toolbar__group">
        {TOOLS.map((t) => (
          <button
            key={t.id}
            className={`toolbar__btn ${tool === t.id ? 'toolbar__btn--active' : ''}`}
            onClick={() => setTool(t.id)}
            title={t.hint}
            disabled={!image && t.id !== 'pan'}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div style={{ flex: 1 }} />

      <div className="toolbar__group">
        <button className="toolbar__btn" onClick={onPickJson} title="Load a tracing JSON file">
          Load JSON
        </button>
        <input
          ref={jsonInputRef}
          type="file"
          accept="application/json"
          style={{ display: 'none' }}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              file.text().then((txt) => {
                try {
                  importJSON(JSON.parse(txt));
                } catch (err) {
                  alert('JSON import failed: ' + (err as Error).message);
                }
              });
            }
            e.target.value = '';
          }}
        />
        <button className="toolbar__btn" onClick={() => exportJSON()} title="Export tracing JSON">
          Export JSON
        </button>
        <button className="toolbar__btn" onClick={() => exportPNG()} title="Export PNG image">
          Export PNG
        </button>
        <button className="toolbar__btn" onClick={() => exportPDF()} title="Export PDF report">
          Export PDF
        </button>
        <button className="toolbar__btn" onClick={resetAll} title="Clear all app data">
          Reset
        </button>
      </div>
    </header>
  );
}
