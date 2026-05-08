import { exportFilename } from './exportJSON';

/**
 * Rasterize the current SVG stage to a PNG file and trigger download.
 *
 * Method: clone the on-screen <svg>, inline the image (already a data URL in our case),
 * serialize, then draw into a Canvas at 2x resolution.
 */
export async function exportPNG(scale = 2) {
  const svg = document.querySelector('svg.stage-svg') as SVGSVGElement | null;
  if (!svg) {
    alert('Stage SVG not found.');
    return;
  }

  const cloned = svg.cloneNode(true) as SVGSVGElement;
  // Make sure xmlns is set on the cloned root for standalone serialization.
  cloned.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  cloned.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');

  // Determine dimensions from the current SVG layout.
  const rect = svg.getBoundingClientRect();
  const w = Math.round(rect.width);
  const h = Math.round(rect.height);
  cloned.setAttribute('width', String(w));
  cloned.setAttribute('height', String(h));

  const xml = new XMLSerializer().serializeToString(cloned);
  const svgBlob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
  const svgUrl = URL.createObjectURL(svgBlob);

  const img = new Image();
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('SVG load failed'));
    img.src = svgUrl;
  });

  const canvas = document.createElement('canvas');
  canvas.width = w * scale;
  canvas.height = h * scale;
  const ctx = canvas.getContext('2d')!;
  // White background so PNG isn't transparent (better for printing).
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  URL.revokeObjectURL(svgUrl);

  const blob: Blob = await new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/png');
  });

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = exportFilename('png');
  a.click();
  URL.revokeObjectURL(url);
}
