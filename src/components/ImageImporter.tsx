import { useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import { useT } from '../i18n';

export function ImageImporter() {
  const t = useT();
  const loadImage = useAppStore((s) => s.loadImage);
  const setTool = useAppStore((s) => s.setTool);
  const [dragOver, setDragOver] = useState(false);

  const handleFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      alert(t('importer.invalidFile'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const url = reader.result as string;
      const img = new Image();
      img.onload = () => {
        loadImage({ url, width: img.naturalWidth, height: img.naturalHeight, filename: file.name });
        setTool('calibrate');
      };
      img.src = url;
    };
    reader.readAsDataURL(file);
  };

  return (
    <div
      className={`importer importer--active ${dragOver ? 'importer--drag' : ''}`}
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        const file = e.dataTransfer.files?.[0];
        if (file) handleFile(file);
      }}
      onClick={() => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/*';
        input.onchange = () => {
          const file = input.files?.[0];
          if (file) handleFile(file);
        };
        input.click();
      }}
      style={{ cursor: 'pointer', background: dragOver ? '#dbeafe' : 'rgba(244, 245, 247, 0.95)' }}
    >
      <div className="importer__inner">
        <h2>{t('importer.title')}</h2>
        <p>{t('importer.instruction')}</p>
        <p style={{ fontSize: 12, marginTop: 8, color: '#9ca3af' }}>
          {t('importer.formats')}
        </p>
      </div>
    </div>
  );
}
