import { jsPDF } from 'jspdf';
import 'svg2pdf.js';
import { useAppStore } from '../store/useAppStore';
import { exportFilename } from './exportJSON';
import { VIEW_BOX_HALF_EXTENT } from '../core/coordinates';

/**
 * Export the current Goldmann perimetry chart as a PDF report.
 *
 * Layout: A4 landscape (297 x 210 mm)
 *   - Header (top ~25mm): title, patient info, exam date, eye, examiner, VA
 *   - Chart (left ~160mm): SVG rendered as vector via svg2pdf.js
 *   - Info panel (right ~80mm): stimulus legend, isopter details, scotoma list, comments
 *   - Footer (bottom ~8mm): app name, version, generation date
 */
export async function exportPDF() {
  const svg = document.querySelector('svg.stage-svg') as SVGSVGElement | null;
  if (!svg) {
    alert('Stage SVG not found.');
    return;
  }

  const s = useAppStore.getState();
  const { patient, eye, isopters, scotomas } = s;

  // ── Prepare a clean SVG clone for PDF rendering ──
  const cloned = svg.cloneNode(true) as SVGSVGElement;
  cloned.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  cloned.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');

  // Reset pan/zoom: show full visual field
  const ext = VIEW_BOX_HALF_EXTENT;
  cloned.setAttribute('viewBox', `${-ext} ${-ext} ${2 * ext} ${2 * ext}`);
  // Remove pan/zoom transform from the outer <g>
  const outerG = cloned.querySelector('g');
  if (outerG) {
    outerG.setAttribute('transform', 'scale(1) translate(0 0)');
  }

  // ── PDF document ──
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const pageW = 297;
  const pageH = 210;

  // ── Header ──
  const headerY = 15;
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text('Goldmann Perimetry Report', 14, headerY);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  const infoCol1 = 14;
  const infoCol2 = 90;
  let infoY = headerY + 8;

  doc.text(`Patient ID: ${patient.patientIdHash || '---'}`, infoCol1, infoY);
  doc.text(`Eye: ${eye}`, infoCol2, infoY);
  infoY += 5;
  doc.text(`Date: ${patient.examDate || '---'}`, infoCol1, infoY);
  doc.text(`VA: ${patient.visualAcuity || '---'}`, infoCol2, infoY);
  infoY += 5;
  doc.text(`Examiner: ${patient.examiner || '---'}`, infoCol1, infoY);
  doc.text(`Refraction: ${patient.refraction || '---'}`, infoCol2, infoY);

  // ── Chart area ──
  const chartTop = 38;
  const chartLeft = 14;
  const chartSize = Math.min(pageW * 0.54, pageH - chartTop - 12); // ~155mm square
  const chartWidth = chartSize;
  const chartHeight = chartSize;

  // Light border around chart area
  doc.setDrawColor(200, 200, 200);
  doc.setLineWidth(0.3);
  doc.rect(chartLeft, chartTop, chartWidth, chartHeight);

  // Render SVG into PDF as vector
  try {
    await doc.svg(cloned, {
      x: chartLeft,
      y: chartTop,
      width: chartWidth,
      height: chartHeight,
    });
  } catch (err) {
    console.warn('svg2pdf rendering failed, falling back to raster:', err);
    // Fallback: render as raster image
    const canvas = document.createElement('canvas');
    const scale = 2;
    canvas.width = 800 * scale;
    canvas.height = 800 * scale;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const xml = new XMLSerializer().serializeToString(cloned);
    const blob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('SVG raster load failed'));
      img.src = url;
    });
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    URL.revokeObjectURL(url);

    const dataUrl = canvas.toDataURL('image/png');
    doc.addImage(dataUrl, 'PNG', chartLeft, chartTop, chartWidth, chartHeight);
  }

  // ── Info panel (right side) ──
  const panelLeft = chartLeft + chartWidth + 10;
  const panelWidth = pageW - panelLeft - 10;
  let panelY = chartTop;

  // Stimulus legend
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text('Isopters', panelLeft, panelY);
  panelY += 6;

  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');

  if (isopters.length === 0) {
    doc.text('(none)', panelLeft, panelY);
    panelY += 5;
  } else {
    for (const iso of isopters) {
      // Color swatch
      const hex = iso.color;
      const r = parseInt(hex.slice(1, 3), 16) || 0;
      const g = parseInt(hex.slice(3, 5), 16) || 0;
      const b = parseInt(hex.slice(5, 7), 16) || 0;
      doc.setFillColor(r, g, b);
      doc.rect(panelLeft, panelY - 2.5, 4, 2.5, 'F');

      doc.setTextColor(0, 0, 0);
      doc.text(`${iso.label}  (${iso.points.length} pts)`, panelLeft + 6, panelY);
      panelY += 4.5;

      if (panelY > pageH - 20) break;
    }
  }

  panelY += 3;

  // Scotomas
  if (scotomas.length > 0) {
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text('Scotomas', panelLeft, panelY);
    panelY += 6;

    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');

    for (const sc of scotomas) {
      const hex = sc.color;
      const r = parseInt(hex.slice(1, 3), 16) || 0;
      const g = parseInt(hex.slice(3, 5), 16) || 0;
      const b = parseInt(hex.slice(5, 7), 16) || 0;
      doc.setFillColor(r, g, b);
      doc.rect(panelLeft, panelY - 2.5, 4, 2.5, 'F');

      doc.setTextColor(0, 0, 0);
      doc.text(`${sc.label}  (${sc.points.length} pts)`, panelLeft + 6, panelY);
      panelY += 4.5;

      if (panelY > pageH - 20) break;
    }

    panelY += 3;
  }

  // Comments
  if (patient.comments) {
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text('Comments', panelLeft, panelY);
    panelY += 5;

    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    // Wrap long comments
    const lines = doc.splitTextToSize(patient.comments, panelWidth);
    doc.text(lines, panelLeft, panelY);
  }

  // ── Footer ──
  doc.setFontSize(7);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(150, 150, 150);
  doc.text(
    `Goldmann Tracer v0.1.0 — Generated ${new Date().toISOString().slice(0, 16)}`,
    14,
    pageH - 6
  );

  // ── Save ──
  doc.save(exportFilename('pdf'));
}
