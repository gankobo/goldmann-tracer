import { jsPDF } from 'jspdf';
import { buildExportChartSvg, serializeSvg } from './exportChartSvg';
import { exportFilename } from './exportJSON';
import { useAppStore } from '../store/useAppStore';
import { tStatic } from '../i18n';

/**
 * Export the chart-only view as PDF with a patient info header.
 *
 * Layout (A4 landscape 297x210mm):
 *   - Top: title + patient/exam metadata
 *   - Separator line
 *   - Chart image filling remaining space (aspect ratio 1.4:1, centred)
 */
export async function exportPDF() {
  const state = useAppStore.getState();
  const { svg } = buildExportChartSvg();
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });

  const pageW = 297;
  const marginX = 10;
  const contentW = pageW - marginX * 2;
  let cursorY = 12;

  // ── Title ──────────────────────────────
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text(tStatic('pdf.title'), marginX, cursorY);
  cursorY += 8;

  // ── Patient info rows ──────────────────
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');

  const row1: string[] = [];
  if (state.patient.patientIdHash) {
    row1.push(`${tStatic('pdf.patientId')}: ${state.patient.patientIdHash}`);
  }
  if (state.patient.examDate) {
    row1.push(`${tStatic('pdf.examDate')}: ${state.patient.examDate}`);
  }
  row1.push(`${tStatic('pdf.eye')}: ${state.eye}`);
  doc.text(row1.join('   '), marginX, cursorY);
  cursorY += 5;

  const row2: string[] = [];
  if (state.patient.examiner) {
    row2.push(`${tStatic('pdf.examiner')}: ${state.patient.examiner}`);
  }
  if (state.patient.visualAcuity) {
    row2.push(`${tStatic('pdf.va')}: ${state.patient.visualAcuity}`);
  }
  if (state.patient.refraction) {
    row2.push(`${tStatic('pdf.refraction')}: ${state.patient.refraction}`);
  }
  if (row2.length > 0) {
    doc.text(row2.join('   '), marginX, cursorY);
    cursorY += 5;
  }

  if (state.patient.fixationQuality) {
    doc.text(`${tStatic('pdf.fixation')}: ${state.patient.fixationQuality}`, marginX, cursorY);
    cursorY += 5;
  }

  if (state.patient.comments) {
    doc.text(`${tStatic('pdf.comments')}: ${state.patient.comments}`, marginX, cursorY, { maxWidth: contentW });
    // Estimate how many lines comments take
    const lines = doc.splitTextToSize(
      `${tStatic('pdf.comments')}: ${state.patient.comments}`,
      contentW
    );
    cursorY += lines.length * 4;
  }

  // ── Separator line ─────────────────────
  cursorY += 2;
  doc.setDrawColor(200);
  doc.setLineWidth(0.3);
  doc.line(marginX, cursorY, pageW - marginX, cursorY);
  cursorY += 4;

  // ── Chart image ────────────────────────
  const dataUrl = await rasterizeSvgToDataUrl(svg);
  const remainingH = 210 - cursorY - 4; // bottom margin
  const chartAspect = 1.4; // width / height
  let chartW = contentW;
  let chartH = chartW / chartAspect;
  if (chartH > remainingH) {
    chartH = remainingH;
    chartW = chartH * chartAspect;
  }
  const chartX = marginX + (contentW - chartW) / 2;
  doc.addImage(dataUrl, 'PNG', chartX, cursorY, chartW, chartH);

  doc.save(exportFilename('pdf'));
}

async function rasterizeSvgToDataUrl(svg: SVGSVGElement): Promise<string> {
  const xml = serializeSvg(svg);
  if (xml.includes('<image')) {
    throw new Error('Export chart SVG unexpectedly contains an image element.');
  }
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
