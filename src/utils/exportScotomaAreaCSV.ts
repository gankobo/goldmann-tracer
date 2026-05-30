import { computeScotomaSolidAngleByStimulus } from '../core/solidAngle';
import { useAppStore } from '../store/useAppStore';
import { exportFilename } from './exportJSON';

export function exportScotomaAreaCSV() {
  const csv = buildScotomaAreaCSV();
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = exportFilename('csv').replace(/\.csv$/, '_scotoma_solid_angle.csv');
  a.click();
  URL.revokeObjectURL(url);
}

export function buildScotomaAreaCSV(): string {
  const rows = computeScotomaSolidAngleByStimulus(useAppStore.getState().scotomas);
  const totalSr = rows.reduce((sum, row) => sum + row.solidAngleSr, 0);
  const totalDeg2 = rows.reduce((sum, row) => sum + row.solidAngleDeg2, 0);

  const csvRows = [
    ['stimulus', 'scotoma_angle_sr', 'scotoma_angle_deg2'],
    ...rows.map((row) => [row.stimulusId, formatSteradian(row.solidAngleSr), formatSquareDegrees(row.solidAngleDeg2)]),
    ['TOTAL', formatSteradian(totalSr), formatSquareDegrees(totalDeg2)],
  ];

  return csvRows.map((row) => row.map(csvCell).join(',')).join('\r\n') + '\r\n';
}

function formatSteradian(value: number): string {
  return value.toFixed(8);
}

function formatSquareDegrees(value: number): string {
  return value.toFixed(2);
}

function csvCell(value: string): string {
  if (!/[",\r\n]/.test(value)) return value;
  return `"${value.replace(/"/g, '""')}"`;
}
