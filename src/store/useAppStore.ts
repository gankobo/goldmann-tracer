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
import { findStimulusStyleRepresentative } from '../core/stimulusStyleGroups';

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

const DEFAULT_SCOTOMA_COLOR = '#000000';
const DEFAULT_SCOTOMA_THICKNESS = 0.6;

function hasOwn<T extends object>(value: T, key: PropertyKey): boolean {
  return Object.prototype.hasOwnProperty.call(value, key);
}

function pickIsopterStyle(iso: Isopter): Pick<Isopter, 'color' | 'thickness' | 'dashed'> {
  return {
    color: iso.color,
    thickness: iso.thickness,
    dashed: iso.dashed,
  };
}

function pickScotomaStyle(sc: Scotoma): Pick<Scotoma, 'color' | 'thickness'> {
  return {
    color: sc.color,
    thickness: sc.thickness,
  };
}

function presetIsopterStyle(presetId: string): Pick<Isopter, 'color' | 'thickness' | 'dashed'> {
  const preset = getPresetById(presetId);
  return {
    color: preset?.defaultColor ?? '#000000',
    thickness: preset?.defaultThickness ?? 0.9,
    dashed: preset?.defaultDashed ?? false,
  };
}

function defaultScotomaStyle(): Pick<Scotoma, 'color' | 'thickness'> {
  return {
    color: DEFAULT_SCOTOMA_COLOR,
    thickness: DEFAULT_SCOTOMA_THICKNESS,
  };
}

function hasIsopterStyleUpdate(updates: Partial<Isopter>): boolean {
  return hasOwn(updates, 'color') || hasOwn(updates, 'thickness') || hasOwn(updates, 'dashed');
}

function hasScotomaStyleUpdate(updates: Partial<Scotoma>): boolean {
  return hasOwn(updates, 'color') || hasOwn(updates, 'thickness');
}

function normalizeIsopterStyles(isopters: Isopter[]): Isopter[] {
  return isopters.map((iso) => {
    const representative = findStimulusStyleRepresentative(isopters, iso.stimulusId);
    if (!representative) return iso;
    const style = pickIsopterStyle(representative);
    if (iso.color === style.color && iso.thickness === style.thickness && iso.dashed === style.dashed) {
      return iso;
    }
    return { ...iso, ...style };
  });
}

function normalizeScotomaStyles(scotomas: Scotoma[]): Scotoma[] {
  return scotomas.map((sc) => {
    const representative = findStimulusStyleRepresentative(scotomas, sc.stimulusId);
    if (!representative) return sc;
    const style = pickScotomaStyle(representative);
    if (sc.color === style.color && sc.thickness === style.thickness) {
      return sc;
    }
    return { ...sc, ...style };
  });
}

function applyIsopterUpdate(isopters: Isopter[], id: string, updates: Partial<Isopter>): Isopter[] {
  const current = isopters.find((iso) => iso.id === id);
  if (!current) return isopters;

  const targetStimulusId = updates.stimulusId ?? current.stimulusId;
  const changesStimulus = targetStimulusId !== current.stimulusId;
  let nextCurrent: Isopter = { ...current, ...updates, stimulusId: targetStimulusId };

  if (changesStimulus) {
    const targetRepresentative = findStimulusStyleRepresentative(isopters, targetStimulusId, id);
    if (targetRepresentative) {
      nextCurrent = { ...nextCurrent, ...pickIsopterStyle(targetRepresentative) };
    } else {
      const fallback = presetIsopterStyle(targetStimulusId);
      nextCurrent = {
        ...nextCurrent,
        color: hasOwn(updates, 'color') ? nextCurrent.color : fallback.color,
        thickness: hasOwn(updates, 'thickness') ? nextCurrent.thickness : fallback.thickness,
        dashed: hasOwn(updates, 'dashed') ? nextCurrent.dashed : fallback.dashed,
      };
    }
  } else if (hasIsopterStyleUpdate(updates)) {
    const representative = findStimulusStyleRepresentative(isopters, current.stimulusId);
    if (representative && representative.id !== id) {
      nextCurrent = { ...nextCurrent, ...pickIsopterStyle(representative) };
    }
  }

  return normalizeIsopterStyles(isopters.map((iso) => (iso.id === id ? nextCurrent : iso)));
}

function applyScotomaUpdate(scotomas: Scotoma[], id: string, updates: Partial<Scotoma>): Scotoma[] {
  const current = scotomas.find((sc) => sc.id === id);
  if (!current) return scotomas;

  const targetStimulusId = updates.stimulusId ?? current.stimulusId;
  const changesStimulus = targetStimulusId !== current.stimulusId;
  let nextCurrent: Scotoma = { ...current, ...updates, stimulusId: targetStimulusId };

  if (changesStimulus) {
    const targetRepresentative = findStimulusStyleRepresentative(scotomas, targetStimulusId, id);
    if (targetRepresentative) {
      nextCurrent = { ...nextCurrent, ...pickScotomaStyle(targetRepresentative) };
    } else {
      const fallback = defaultScotomaStyle();
      nextCurrent = {
        ...nextCurrent,
        color: hasOwn(updates, 'color') ? nextCurrent.color : fallback.color,
        thickness: hasOwn(updates, 'thickness') ? nextCurrent.thickness : fallback.thickness,
      };
    }
  } else if (hasScotomaStyleUpdate(updates)) {
    const representative = findStimulusStyleRepresentative(scotomas, current.stimulusId);
    if (representative && representative.id !== id) {
      nextCurrent = { ...nextCurrent, ...pickScotomaStyle(representative) };
    }
  }

  return normalizeScotomaStyles(scotomas.map((sc) => (sc.id === id ? nextCurrent : sc)));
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
    set((state) => {
      const representative = findStimulusStyleRepresentative(state.isopters, preset.id);
      const style = representative ? pickIsopterStyle(representative) : presetIsopterStyle(preset.id);
      const isopter: Isopter = {
        id,
        stimulusId: preset.id,
        label: preset.label,
        points: [],
        ...style,
        visible: true,
        closed: false,
        createdAt: Date.now(),
      };
      return { isopters: [...state.isopters, isopter], activeIsopterId: id };
    });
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
      isopters: applyIsopterUpdate(state.isopters, id, updates),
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
    set((state) => {
      const representative = findStimulusStyleRepresentative(state.scotomas, preset.id);
      const style = representative ? pickScotomaStyle(representative) : defaultScotomaStyle();
      return {
        scotomas: [
          ...state.scotomas,
          {
            id,
            stimulusId: preset.id,
            label: `${preset.label} scotoma`,
            points: [],
            ...style,
            visible: true,
            closed: false,
            createdAt: Date.now(),
          },
        ],
        activeScotomaId: id,
        activeIsopterId: null,
      };
    });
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
      scotomas: applyScotomaUpdate(state.scotomas, id, updates),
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
    set((state) => {
      const isopters = (snapshot.isopters ?? state.isopters).map((iso) => ({
        ...iso,
        ...{
          color: iso.color ?? presetIsopterStyle(iso.stimulusId).color,
          thickness: iso.thickness ?? presetIsopterStyle(iso.stimulusId).thickness,
          dashed: iso.dashed ?? presetIsopterStyle(iso.stimulusId).dashed,
        },
        closed: iso.closed ?? true, // legacy data without `closed` is treated as closed
      }));
      const scotomas = (snapshot.scotomas ?? state.scotomas).map((sc) => ({
        ...sc,
        stimulusId: sc.stimulusId ?? 'I/4e', // legacy data without stimulusId
        color: sc.color ?? DEFAULT_SCOTOMA_COLOR,
        thickness: sc.thickness ?? DEFAULT_SCOTOMA_THICKNESS,
        closed: sc.closed ?? true, // legacy data without `closed` is treated as closed
      }));

      return {
        eye: snapshot.eye ?? state.eye,
        patient: snapshot.patient ?? state.patient,
        isopters: normalizeIsopterStyles(isopters),
        scotomas: normalizeScotomaStyles(scotomas),
        calibrationPoints: snapshot.calibrationPoints ?? state.calibrationPoints,
        affineMatrix:
          snapshot.affineMatrix !== undefined ? snapshot.affineMatrix : state.affineMatrix,
      };
    }),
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
