import { useState } from 'react';
import { useAppStore } from '../store/useAppStore';

/**
 * Full-stage overlay shown only when no image is loaded.
 * Drag-and-drop or click-to-pick.
 */
export function ImageImporter() {
  const loadImage = useAppStore((s) => s.loadImage);
  const setTool = useAppStore((s) => s.setTool);
  const [dragOver, setDragOver] = useState(false);

  const handleFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      alert('画像ファイルを指定してください。');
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
        <h2>Goldmann 視野検査画像を読み込み</h2>
        <p>画像をドラッグ&ドロップ または クリックしてファイルを選択</p>
        <p style={{ fontSize: 12, marginTop: 8, color: '#9ca3af' }}>
          PNG / JPEG / TIFF 等。読み込み後にキャリブレーションへ進みます。
        </p>
      </div>
    </div>
  );
}
