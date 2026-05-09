import { computeScotomaSolidAngleSteradians } from '../core/solidAngle';
import { compareStimulusDisplayLevelDesc } from '../core/stimulusLevel';
import { useAppStore } from '../store/useAppStore';
import { exportFilename } from './exportJSON';

interface ScotomaAreaRow {
  stimulusId: string;
  solidAngleSr: number;
}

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
  const rows = computeScotomaAreaRows();
  const total = rows.reduce((sum, row) => sum + row.solidAngleSr, 0);
  const csvRows = [
    ['stimulus', 'scotoma_angle_sr'],
    ...rows.map((row) => [row.stimulusId, formatSteradian(row.solidAngleSr)]),
    ['TOTAL', formatSteradian(total)],
  ];

  return csvRows.map((row) => row.map(csvCell).join(',')).join('\r\n') + '\r\n';
}

function computeScotomaAreaRows(): ScotomaAreaRow[] {
  const state = useAppStore.getState();
  const byStimulus = new Map<string, number>();

  for (const scotoma of state.scotomas) {
    const solidAngleSr = computeScotomaSolidAngleSteradians(scotoma);
    if (solidAngleSr <= 0) continue;
    byStimulus.set(scotoma.stimulusId, (byStimulus.get(scotoma.stimulusId) ?? 0) + solidAngleSr);
  }

  return Array.from(byStimulus.entries())
    .map(([stimulusId, solidAngleSr]) => ({ stimulusId, solidAngleSr }))
    .sort((a, b) => compareStimulusDisplayLevelDesc(a.stimulusId, b.stimulusId));
}

function formatSteradian(value: number): string {
  return value.toFixed(8);
}

function csvCell(value: string): string {
  if (!/[",\r\n]/.test(value)) return value;
  return `"${value.replace(/"/g, '""')}"`;
}
