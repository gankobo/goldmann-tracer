import { useAppStore } from '../store/useAppStore';
import type { ExportSnapshot } from '../store/types';

/**
 * Export the current app state as a JSON file.
 * Note: the image itself is NOT embedded (it can be large and may carry PHI metadata
 * even after anonymization). Re-attach the original image after loading the JSON.
 */
export function exportJSON() {
  const s = useAppStore.getState();
  const hasScotomas = s.scotomas.length > 0;
  const snapshot: ExportSnapshot = {
    schemaVersion: hasScotomas ? 2 : 1,
    exportedAt: new Date().toISOString(),
    patient: s.patient,
    eye: s.eye,
    image: s.image
      ? { width: s.image.width, height: s.image.height, filename: s.image.filename }
      : null,
    calibration: { points: s.calibrationPoints, matrix: s.affineMatrix },
    isopters: s.isopters,
    ...(hasScotomas ? { scotomas: s.scotomas } : {}),
  };

  const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filenameForExport(s, 'json');
  a.click();
  URL.revokeObjectURL(url);
}

export function importJSON(snapshot: unknown) {
  if (!snapshot || typeof snapshot !== 'object') throw new Error('Invalid JSON');
  const obj = snapshot as Partial<ExportSnapshot>;
  if (obj.schemaVersion !== 1 && obj.schemaVersion !== 2) {
    throw new Error(`Unsupported schemaVersion: ${(obj as ExportSnapshot).schemaVersion}`);
  }
  const s = useAppStore.getState();
  s.hydrate({
    eye: obj.eye,
    patient: obj.patient,
    isopters: obj.isopters,
    scotomas: obj.scotomas ?? [],
    calibrationPoints: obj.calibration?.points,
    affineMatrix: obj.calibration?.matrix ?? null,
  });
}

function filenameForExport(
  s: ReturnType<typeof useAppStore.getState>,
  ext: 'json' | 'png' | 'pdf' | 'csv'
): string {
  const id = s.patient.patientIdHash || 'unknown';
  const date = s.patient.examDate || new Date().toISOString().slice(0, 10);
  const eye = s.eye;
  return `goldmann_${id}_${date}_${eye}.${ext}`;
}

export function exportFilename(ext: 'json' | 'png' | 'pdf' | 'csv'): string {
  return filenameForExport(useAppStore.getState(), ext);
}
