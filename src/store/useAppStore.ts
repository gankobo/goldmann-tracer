import { create } from 'zustand';
import type {
  Isopter,
  Scotoma,
  Tool,
  Eye,
  PatientInfo,
  LoadedImage,
  PixelPoint,
  DegreePoint,
  AffineMatrix,
} from './types';
import { computeAffineFromCalibration } from '../core/registration';
import { STIMULUS_PRESETS, getPresetById } from '../data/stimulusPresets';

interface AppState {
  // ── Image ─────────────────────────────
  image: LoadedImage | null;
  loadImage: (img: LoadedImage) => void;
  clearImage: () => void;

  // ── Calibration ───────────────────────
  calibrationPoints: PixelPoint[]; // image-pixel coords; in click order top, right, bottom, left
  affineMatrix: AffineMatrix | null;
  addCalibrationPoint: (p: PixelPoint) => void;
  resetCalibration: () => void;
  /** Move an existing calibration point (e.g. drag-to-fix). Recomputes matrix if 4 set. */
  updateCalibrationPoint: (index: number, p: PixelPoint) => void;

  // ── Isopters ──────────────────────────
  isopters: Isopter[];
  activeIsopterId: string | null;
  /** Create a new isopter from a preset and make it active. Returns the new id. */
  createIsopterFromPreset: (presetId: string) => string;
  setActiveIsopter: (id: string | null) => void;
  addPointToActiveIsopter: (p: DegreePoint) => void;
  updateIsopter: (id: string, updates: Partial<Isopter>) => void;
  movePoint: (isopterId: string, pointIndex: number, p: DegreePoint) => void;
  deletePoint: (isopterId: string, pointIndex: number) => void;
  deleteIsopter: (id: string) => void;
  /** Close (finish) the active isopter. Removes duplicate trailing point from double-click. */
  closeActiveIsopter: () => void;

  // ── Scotomas ─────────────────────────
  scotomas: Scotoma[];
  activeScotomaId: string | null;
  /** Create a new scotoma from a stimulus preset and make it active. Returns the new id. */
  createScotomaFromPreset: (presetId: string) => string;
  setActiveScotoma: (id: string | null) => void;
  addPointToActiveScotoma: (p: DegreePoint) => void;
  updateScotoma: (id: string, updates: Partial<Scotoma>) => void;
  moveScotomaPoint: (scotomaId: string, pointIndex: number, p: DegreePoint) => void;
  deleteScotomaPoint: (scotomaId: string, pointIndex: number) => void;
  deleteScotoma: (id: string) => void;
  /** Close (finish) the active scotoma. Removes duplicate trailing point from double-click. */
  closeActiveScotoma: () => void;

  // ── Selection / UI ────────────────────
  tool: Tool;
  setTool: (t: Tool) => void;
  selectedStimulusId: string;
  setSelectedStimulusId: (id: string) => void;

  // ── Patient / exam ────────────────────
  eye: Eye;
  setEye: (e: Eye) => void;
  patient: PatientInfo;
  setPatient: (info: Partial<PatientInfo>) => void;

  // ── Hydration (for JSON load) ─────────
  hydrate: (snapshot: {
    eye?: Eye;
    patient?: PatientInfo;
    isopters?: Isopter[];
    scotomas?: Scotoma[];
    calibrationPoints?: PixelPoint[];
    affineMatrix?: AffineMatrix | null;
  }) => void;
  resetAll: () => void;
}

const defaultPatient: PatientInfo = {
  patientIdHash: '',
  examDate: new Date().toISOString().slice(0, 10),
  examiner: '',
  visualAcuity: '',
  refraction: '',
  fixationQuality: '',
  comments: '',
};

function uid(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

export const useAppStore = create<AppState>((set) => ({
  // Image
  image: null,
  loadImage: (img) =>
    set((state) => {
      // If a different image (or same image after explicit reload) is being loaded,
      // invalidate calibration. Isopters remain (they live in degree space and may
      // still be useful if the user re-calibrates the new image).
      const isNewImage = !state.image || state.image.url !== img.url;
      return {
        image: img,
        ...(isNewImage ? { calibrationPoints: [], affineMatrix: null } : {}),
      };
    }),
  clearImage: () => set({ image: null }),

  // Calibration
  calibrationPoints: [],
  affineMatrix: null,
  addCalibrationPoint: (p) =>
    set((state) => {
      if (state.calibrationPoints.length >= 4) return {};
      const next = [...state.calibrationPoints, p];
      const matrix = next.length === 4 ? computeAffineFromCalibration(next) : null;
      return { calibrationPoints: next, affineMatrix: matrix };
    }),
  resetCalibration: () => set({ calibrationPoints: [], affineMatrix: null }),
  updateCalibrationPoint: (index, p) =>
    set((state) => {
      const next = [...state.calibrationPoints];
      if (index < 0 || index >= next.length) return {};
      next[index] = p;
      const matrix = next.length === 4 ? computeAffineFromCalibration(next) : state.affineMatrix;
      return { calibrationPoints: next, affineMatrix: matrix };
    }),

  // Isopters
  isopters: [],
  activeIsopterId: null,
  createIsopterFromPreset: (presetId) => {
    const preset = getPresetById(presetId);
    if (!preset) {
      console.warn(`Unknown stimulus preset: ${presetId}`);
      return '';
    }
    const id = uid();
    const isopter: Isopter = {
      id,
      stimulusId: preset.id,
      label: preset.label,
      points: [],
      color: preset.defaultColor,
      thickness: preset.defaultThickness,
      dashed: preset.defaultDashed,
      visible: true,
      closed: false,
      createdAt: Date.now(),
    };
    set((state) => ({ isopters: [...state.isopters, isopter], activeIsopterId: id }));
    return id;
  },
  setActiveIsopter: (id) => set({ activeIsopterId: id, activeScotomaId: null }),
  addPointToActiveIsopter: (p) =>
    set((state) => {
      const id = state.activeIsopterId;
      if (!id) return {};
      const isopters = state.isopters.map((iso) =>
        iso.id === id ? { ...iso, points: [...iso.points, p] } : iso
      );
      return { isopters };
    }),
  updateIsopter: (id, updates) =>
    set((state) => ({
      isopters: state.isopters.map((iso) => (iso.id === id ? { ...iso, ...updates } : iso)),
    })),
  movePoint: (isopterId, pointIndex, p) =>
    set((state) => ({
      isopters: state.isopters.map((iso) => {
        if (iso.id !== isopterId) return iso;
        if (pointIndex < 0 || pointIndex >= iso.points.length) return iso;
        const points = [...iso.points];
        points[pointIndex] = p;
        return { ...iso, points };
      }),
    })),
  deletePoint: (isopterId, pointIndex) =>
    set((state) => ({
      isopters: state.isopters.map((iso) => {
        if (iso.id !== isopterId) return iso;
        const points = iso.points.filter((_, i) => i !== pointIndex);
        return { ...iso, points };
      }),
    })),
  deleteIsopter: (id) =>
    set((state) => ({
      isopters: state.isopters.filter((iso) => iso.id !== id),
      activeIsopterId: state.activeIsopterId === id ? null : state.activeIsopterId,
    })),
  closeActiveIsopter: () =>
    set((state) => {
      const id = state.activeIsopterId;
      if (!id) return {};
      return {
        isopters: state.isopters.map((iso) => {
          if (iso.id !== id) return iso;
          // Remove duplicate trailing point from double-click (within 0.5 deg)
          let pts = iso.points;
          if (pts.length >= 2) {
            const a = pts[pts.length - 2];
            const b = pts[pts.length - 1];
            const dx = a.x - b.x;
            const dy = a.y - b.y;
            if (dx * dx + dy * dy < 0.25) {
              pts = pts.slice(0, -1);
            }
          }
          return { ...iso, points: pts, closed: true };
        }),
      };
    }),

  // Scotomas
  scotomas: [],
  activeScotomaId: null,
  createScotomaFromPreset: (presetId) => {
    const preset = getPresetById(presetId);
    if (!preset) {
      console.warn(`Unknown stimulus preset: ${presetId}`);
      return '';
    }
    const id = uid();
    const scotoma: Scotoma = {
      id,
      stimulusId: preset.id,
      label: `${preset.label} scotoma`,
      points: [],
      color: '#000000',
      thickness: 0.6,
      visible: true,
      closed: false,
      createdAt: Date.now(),
    };
    set((state) => ({
      scotomas: [...state.scotomas, scotoma],
      activeScotomaId: id,
      activeIsopterId: null,
    }));
    return id;
  },
  setActiveScotoma: (id) => set({ activeScotomaId: id, activeIsopterId: null }),
  addPointToActiveScotoma: (p) =>
    set((state) => {
      const id = state.activeScotomaId;
      if (!id) return {};
      return {
        scotomas: state.scotomas.map((sc) =>
          sc.id === id ? { ...sc, points: [...sc.points, p] } : sc
        ),
      };
    }),
  updateScotoma: (id, updates) =>
    set((state) => ({
      scotomas: state.scotomas.map((sc) => (sc.id === id ? { ...sc, ...updates } : sc)),
    })),
  moveScotomaPoint: (scotomaId, pointIndex, p) =>
    set((state) => ({
      scotomas: state.scotomas.map((sc) => {
        if (sc.id !== scotomaId) return sc;
        if (pointIndex < 0 || pointIndex >= sc.points.length) return sc;
        const points = [...sc.points];
        points[pointIndex] = p;
        return { ...sc, points };
      }),
    })),
  deleteScotomaPoint: (scotomaId, pointIndex) =>
    set((state) => ({
      scotomas: state.scotomas.map((sc) => {
        if (sc.id !== scotomaId) return sc;
        const points = sc.points.filter((_, i) => i !== pointIndex);
        return { ...sc, points };
      }),
    })),
  deleteScotoma: (id) =>
    set((state) => ({
      scotomas: state.scotomas.filter((sc) => sc.id !== id),
      activeScotomaId: state.activeScotomaId === id ? null : state.activeScotomaId,
    })),
  closeActiveScotoma: () =>
    set((state) => {
      const id = state.activeScotomaId;
      if (!id) return {};
      return {
        scotomas: state.scotomas.map((sc) => {
          if (sc.id !== id) return sc;
          // Remove duplicate trailing point from double-click (within 0.5 deg)
          let pts = sc.points;
          if (pts.length >= 2) {
            const a = pts[pts.length - 2];
            const b = pts[pts.length - 1];
            const dx = a.x - b.x;
            const dy = a.y - b.y;
            if (dx * dx + dy * dy < 0.25) {
              pts = pts.slice(0, -1);
            }
          }
          return { ...sc, points: pts, closed: true };
        }),
      };
    }),

  // UI
  tool: 'pan',
  setTool: (t) => set({ tool: t }),
  selectedStimulusId: STIMULUS_PRESETS[3].id, // I/4e default
  setSelectedStimulusId: (id) => set({ selectedStimulusId: id }),

  // Patient
  eye: 'OD',
  setEye: (e) => set({ eye: e }),
  patient: defaultPatient,
  setPatient: (info) => set((state) => ({ patient: { ...state.patient, ...info } })),

  // Hydration
  hydrate: (snapshot) =>
    set((state) => ({
      eye: snapshot.eye ?? state.eye,
      patient: snapshot.patient ?? state.patient,
      isopters: (snapshot.isopters ?? state.isopters).map((iso) => ({
        ...iso,
        closed: iso.closed ?? true, // legacy data without `closed` is treated as closed
      })),
      scotomas: (snapshot.scotomas ?? state.scotomas).map((sc) => ({
        ...sc,
        stimulusId: sc.stimulusId ?? 'I/4e', // legacy data without stimulusId
        closed: sc.closed ?? true, // legacy data without `closed` is treated as closed
      })),
      calibrationPoints: snapshot.calibrationPoints ?? state.calibrationPoints,
      affineMatrix:
        snapshot.affineMatrix !== undefined ? snapshot.affineMatrix : state.affineMatrix,
    })),
  resetAll: () =>
    set({
      image: null,
      calibrationPoints: [],
      affineMatrix: null,
      isopters: [],
      activeIsopterId: null,
      scotomas: [],
      activeScotomaId: null,
      tool: 'pan',
      patient: defaultPatient,
    }),
}));

/** Convenience selector: returns the currently active isopter or null. */
export function useActiveIsopter(): Isopter | null {
  return useAppStore((s) => s.isopters.find((i) => i.id === s.activeIsopterId) ?? null);
}

/** Convenience selector: returns the currently active scotoma or null. */
export function useActiveScotoma(): Scotoma | null {
  return useAppStore((s) => s.scotomas.find((sc) => sc.id === s.activeScotomaId) ?? null);
}

/** Convenience: get the list of stimulus IDs that have at least one isopter. */
export function useStimulusIdsInUse(): Set<string> {
  return useAppStore((s) => new Set(s.isopters.map((i) => i.stimulusId)));
}
