import { useRef } from 'react';
import { useAppStore } from '../store/useAppStore';
import { exportPNG } from '../utils/exportPNG';
import { exportPDF } from '../utils/exportPDF';
import { exportJSON, importJSON } from '../utils/exportJSON';
import { exportScotomaAreaCSV } from '../utils/exportScotomaAreaCSV';
import { useI18n, useT } from '../i18n';
import type { Tool } from '../store/types';
import type { Locale } from '../i18n';

const TOOL_KEYS: { id: Tool; labelKey: string; hintKey: string }[] = [
  { id: 'pan', labelKey: 'tool.pan', hintKey: 'tool.panHint' },
  { id: 'calibrate', labelKey: 'tool.calibrate', hintKey: 'tool.calibrateHint' },
  { id: 'trace', labelKey: 'tool.trace', hintKey: 'tool.traceHint' },
  { id: 'trace-scotoma', labelKey: 'tool.traceScotoma', hintKey: 'tool.traceScotomaHint' },
  { id: 'edit', labelKey: 'tool.edit', hintKey: 'tool.editHint' },
];

export function Toolbar() {
  const t = useT();
  const { locale, setLocale } = useI18n();
  const tool = useAppStore((s) => s.tool);
  const setTool = useAppStore((s) => s.setTool);
  const image = useAppStore((s) => s.image);
  const loadImage = useAppStore((s) => s.loadImage);
  const resetAll = useAppStore((s) => s.resetAll);
  const resetCalibration = useAppStore((s) => s.resetCalibration);
  const undo = useAppStore((s) => s.undo);
  const redo = useAppStore((s) => s.redo);
  const canUndo = useAppStore((s) => s._canUndo);
  const canRedo = useAppStore((s) => s._canRedo);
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
      <span className="toolbar__title">{t('toolbar.title')}</span>

      <div className="toolbar__group">
        <button className="toolbar__btn" onClick={onPickImage} title={t('toolbar.openImageHint')}>
          {t('toolbar.openImage')}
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
          title={t('toolbar.recalibrateHint')}
        >
          {t('toolbar.recalibrate')}
        </button>
      </div>

      <div className="toolbar__group">
        {TOOL_KEYS.map((tk) => (
          <button
            key={tk.id}
            className={`toolbar__btn ${tool === tk.id ? 'toolbar__btn--active' : ''}`}
            onClick={() => setTool(tk.id)}
            title={t(tk.hintKey as any)}
            disabled={!image && tk.id !== 'pan'}
          >
            {t(tk.labelKey as any)}
          </button>
        ))}
      </div>

      <div className="toolbar__group">
        <button className="toolbar__btn" onClick={undo} disabled={!canUndo} title={`${t('toolbar.undo')} (Ctrl+Z)`}>
          {t('toolbar.undo')}
        </button>
        <button className="toolbar__btn" onClick={redo} disabled={!canRedo} title={`${t('toolbar.redo')} (Ctrl+Shift+Z)`}>
          {t('toolbar.redo')}
        </button>
      </div>

      <div style={{ flex: 1 }} />

      <div className="toolbar__group">
        <button className="toolbar__btn" onClick={onPickJson} title={t('toolbar.loadJsonHint')}>
          {t('toolbar.loadJson')}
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
                  alert(t('export.jsonFailed') + (err as Error).message);
                }
              });
            }
            e.target.value = '';
          }}
        />
        <button className="toolbar__btn" onClick={() => exportJSON()} title={t('toolbar.exportJsonHint')}>
          {t('toolbar.exportJson')}
        </button>
        <button className="toolbar__btn" onClick={() => exportScotomaAreaCSV()} title={t('toolbar.exportScotomaCsvHint')}>
          {t('toolbar.exportScotomaCsv')}
        </button>
        <button className="toolbar__btn" onClick={() => exportPNG()} title={t('toolbar.exportPngHint')}>
          {t('toolbar.exportPng')}
        </button>
        <button className="toolbar__btn" onClick={() => exportPDF()} title={t('toolbar.exportPdfHint')}>
          {t('toolbar.exportPdf')}
        </button>
        <button
          className="toolbar__btn"
          onClick={() => {
            if (confirm(t('toolbar.resetConfirm'))) {
              resetAll();
            }
          }}
          title={t('toolbar.resetHint')}
        >
          {t('toolbar.reset')}
        </button>
        <select
          className="toolbar__select"
          value={locale}
          onChange={(e) => setLocale(e.target.value as Locale)}
          title={t('toolbar.language')}
          style={{ width: 56 }}
        >
          <option value="en">EN</option>
          <option value="ja">JA</option>
        </select>
      </div>
    </header>
  );
}
