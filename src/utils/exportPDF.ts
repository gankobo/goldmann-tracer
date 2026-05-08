import { jsPDF } from 'jspdf';
import 'svg2pdf.js';
import { buildExportChartSvg, serializeSvg } from './exportChartSvg';
import { exportFilename } from './exportJSON';

/**
 * Export the chart-only view as PDF.
 *
 * Output contains the reference template, traced isopters/scotomas, and legend.
 * The original image and screen-only edit/calibration layers are intentionally
 * excluded.
 */
export async function exportPDF() {
  const { svg } = buildExportChartSvg();
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });

  try {
    await doc.svg(svg, {
      x: 8,
      y: 8,
      width: 281,
      height: 194,
    });
  } catch (err) {
    console.warn('svg2pdf rendering failed, falling back to raster:', err);
    const dataUrl = await rasterizeSvgToDataUrl(svg);
    doc.addImage(dataUrl, 'PNG', 8, 8, 281, 194);
  }

  doc.save(exportFilename('pdf'));
}

async function rasterizeSvgToDataUrl(svg: SVGSVGElement): Promise<string> {
  const xml = serializeSvg(svg);
  const blob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('SVG raster load failed'));
      img.src = url;
    });

    const canvas = document.createElement('canvas');
    canvas.width = 1400;
    canvas.height = 1000;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context is unavailable.');

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/png');
  } finally {
    URL.revokeObjectURL(url);
  }
}
