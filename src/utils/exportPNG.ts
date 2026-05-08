import { buildExportChartSvg, serializeSvg } from './exportChartSvg';
import { exportFilename } from './exportJSON';

/**
 * Rasterize the export-only chart SVG to PNG.
 *
 * The exported chart is generated from app state and excludes the source image,
 * calibration markers, edit handles, and other screen-only helpers.
 */
export async function exportPNG(scale = 2) {
  const { svg, width, height } = buildExportChartSvg();
  const xml = serializeSvg(svg);
  if (xml.includes('<image')) {
    throw new Error('Export chart SVG unexpectedly contains an image element.');
  }
  const svgBlob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
  const svgUrl = URL.createObjectURL(svgBlob);

  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('SVG load failed'));
      img.src = svgUrl;
    });

    const canvas = document.createElement('canvas');
    canvas.width = width * scale;
    canvas.height = height * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context is unavailable.');

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    const blob: Blob = await new Promise((resolve, reject) => {
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/png');
    });

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = exportFilename('png');
    a.click();
    URL.revokeObjectURL(url);
  } finally {
    URL.revokeObjectURL(svgUrl);
  }
}
