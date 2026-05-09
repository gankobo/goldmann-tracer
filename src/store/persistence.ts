import { useAppStore } from './useAppStore';
import type {
  Isopter,
  Scotoma,
  PixelPoint,
  AffineMatrix,
  PatientInfo,
  Eye,
} from './types';

const STORAGE_KEY = 'goldmann-autosave';
const DEBOUNCE_MS = 2000;

interface SavedData {
  isopters: Isopter[];
  scotomas: Scotoma[];
  calibrationPoints: PixelPoint[];
  affineMatrix: AffineMatrix | null;
  patient: PatientInfo;
  eye: Eye;
  selectedStimulusId: string;
  savedAt: number;
}

let debounceTimer: ReturnType<typeof setTimeout> | null = null;

/**
 * Initialize the auto-save subscription.
 * Call once at app startup (e.g. in App.tsx useEffect).
 */
export function initAutoSave(): void {
  useAppStore.subscribe((state) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      const data: SavedData = {
        isopters: state.isopters,
        scotomas: state.scotomas,
        calibrationPoints: state.calibrationPoints,
        affineMatrix: state.affineMatrix,
        patient: state.patient,
        eye: state.eye,
        selectedStimulusId: state.selectedStimulusId,
        savedAt: Date.now(),
      };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      } catch {
        // Quota exceeded or private mode — silently ignore
      }
    }, DEBOUNCE_MS);
  });
}

/**
 * Check if there is a saved session in localStorage.
 * Returns the saved data or null.
 */
export function loadSavedSession(): SavedData | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as SavedData;
    // Validate minimally: must have at least one piece of meaningful data
    if (
      (!data.isopters || data.isopters.length === 0) &&
      (!data.scotomas || data.scotomas.length === 0) &&
      (!data.calibrationPoints || data.calibrationPoints.length === 0) &&
      !data.patient?.patientIdHash
    ) {
      return null;
    }
    return data;
  } catch {
    return null;
  }
}

/**
 * Restore saved session data into the store.
 */
export function restoreSession(data: SavedData): void {
  const store = useAppStore.getState();
  store.hydrate({
    isopters: data.isopters,
    scotomas: data.scotomas,
    calibrationPoints: data.calibrationPoints,
    affineMatrix: data.affineMatrix,
    patient: data.patient,
    eye: data.eye,
  });
  if (data.selectedStimulusId) {
    store.setSelectedStimulusId(data.selectedStimulusId);
  }
}

/**
 * Clear saved session from localStorage.
 */
export function clearSavedSession(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}
