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

// ── Undo/Redo snapshot system ─────────────────────────────────────────────────

interface Snapshot {
  isopters: Isopter[];
  scotomas: Scotoma[];
  calibrationPoints: PixelPoint[];
  affineMatrix: AffineMatrix | null;
  patient: PatientInfo;
  eye: Eye;
}

interface UndoState {
  past: Snapshot[];
  future: Snapshot[];
  transactionBase: Snapshot | null;
}

const MAX_HISTORY = 50;

const undoState: UndoState = {
  past: [],
  future: [],
  transactionBase: null,
};

function takeSnapshot(s: AppState): Snapshot {
  return {
    isopters: s.isopters,
    scotomas: s.scotomas,
    calibrationPoints: s.calibrationPoints,
    affineMatrix: s.affineMatrix,
    patient: s.patient,
    eye: s.eye,
  };
}

function refreshUndoFlags() {
  // Trigger a minimal state update so _canUndo/_canRedo selectors re-fire
  useAppStore.setState({
    _canUndo: undoState.past.length > 0,
    _canRedo: undoState.future.length > 0,
  });
}

// ── App state interface ───────────────────────────────────────────────────────

interface AppState {
  // ── Image ─────────────────────────────
  image: LoadedImage | null;
  loadImage: (img: LoadedImage) => void;
  clearImage: () => void;

  // ── Calibration ───────────────────────
  calibrationPoints: PixelPoint[];
  affineMatrix: AffineMatrix | null;
  addCalibrationPoint: (p: PixelPoint) => void;
  resetCalibration: () => void;
  updateCalibrationPoint: (index: number, p: PixelPoint) => void;

  // ── Isopters ──────────────────────────
  isopters: Isopter[];
  activeIsopterId: string | null;
  createIsopterFromPreset: (presetId: string) => string;
  setActiveIsopter: (id: string | null) => void;
  addPointToActiveIsopter: (p: DegreePoint) => void;
  updateIsopter: (id: string, updates: Partial<Isopter>) => void;
  movePoint: (isopterId: string, pointIndex: number, p: DegreePoint) => void;
  deletePoint: (isopterId: string, pointIndex: number) => void;
  deleteIsopter: (id: string) => void;
  closeActiveIsopter: () => void;

  // ── Scotomas ─────────────────────────
  scotomas: Scotoma[];
  activeScotomaId: string | null;
  createScotomaFromPreset: (presetId: string) => string;
  setActiveScotoma: (id: string | null) => void;
  addPointToActiveScotoma: (p: DegreePoint) => void;
  updateScotoma: (id: string, updates: Partial<Scotoma>) => void;
  moveScotomaPoint: (scotomaId: string, pointIndex: number, p: DegreePoint) => void;
  deleteScotomaPoint: (scotomaId: string, pointIndex: number) => void;
  deleteScotoma: (id: string) => void;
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

  // ── Reorder (drag & drop) ────────────
  reorderIsopters: (fromIndex: number, toIndex: number) => void;
  reorderScotomas: (fromIndex: number, toIndex: number) => void;

  // ── Undo/Redo ─────────────────────────
  _canUndo: boolean;
  _canRedo: boolean;
  undo: () => void;
  redo: () => void;
  beginTransaction: () => void;
  commitTransaction: () => void;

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

// ── Helpers ───────────────────────────────────────────────────────────────────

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

/**
 * Push the current state onto the undo stack.
 * Called before each undoable mutation.
 * Skipped during a drag transaction (beginTransaction/commitTransaction handles it).
 */
function pushUndo() {
  if (undoState.transactionBase) return; // Inside a drag transaction
  const state = useAppStore.getState();
  undoState.past.push(takeSnapshot(state));
  if (undoState.past.length > MAX_HISTORY) undoState.past.shift();
  undoState.future = [];
  refreshUndoFlags();
}

// ── Store ─────────────────────────────────────────────────────────────────────

export const useAppStore = create<AppState>((set, get) => ({
  // Image
  image: null,
  loadImage: (img) =>
    set((state) => {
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
  addCalibrationPoint: (p) => {
    pushUndo();
    set((state) => {
      if (state.calibrationPoints.length >= 4) return {};
      const next = [...state.calibrationPoints, p];
      const matrix = next.length === 4 ? computeAffineFromCalibration(next) : null;
      return { calibrationPoints: next, affineMatrix: matrix };
    });
  },
  resetCalibration: () => {
    pushUndo();
    set({ calibrationPoints: [], affineMatrix: null });
  },
  updateCalibrationPoint: (index, p) => {
    pushUndo();
    set((state) => {
      const next = [...state.calibrationPoints];
      if (index < 0 || index >= next.length) return {};
      next[index] = p;
      const matrix = next.length === 4 ? computeAffineFromCalibration(next) : state.affineMatrix;
      return { calibrationPoints: next, affineMatrix: matrix };
    });
  },

  // Isopters
  isopters: [],
  activeIsopterId: null,
  createIsopterFromPreset: (presetId) => {
    const preset = getPresetById(presetId);
    if (!preset) {
      console.warn(`Unknown stimulus preset: ${presetId}`);
      return '';
    }
    pushUndo();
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
  addPointToActiveIsopter: (p) => {
    pushUndo();
    set((state) => {
      const id = state.activeIsopterId;
      if (!id) return {};
      const isopters = state.isopters.map((iso) =>
        iso.id === id ? { ...iso, points: [...iso.points, p] } : iso
      );
      return { isopters };
    });
  },
  updateIsopter: (id, updates) => {
    pushUndo();
    set((state) => ({
      isopters: applyIsopterUpdate(state.isopters, id, updates),
    }));
  },
  movePoint: (isopterId, pointIndex, p) => {
    pushUndo();
    set((state) => ({
      isopters: state.isopters.map((iso) => {
        if (iso.id !== isopterId) return iso;
        if (pointIndex < 0 || pointIndex >= iso.points.length) return iso;
        const points = [...iso.points];
        points[pointIndex] = p;
        return { ...iso, points };
      }),
    }));
  },
  deletePoint: (isopterId, pointIndex) => {
    pushUndo();
    set((state) => ({
      isopters: state.isopters.map((iso) => {
        if (iso.id !== isopterId) return iso;
        const points = iso.points.filter((_, i) => i !== pointIndex);
        return { ...iso, points };
      }),
    }));
  },
  deleteIsopter: (id) => {
    pushUndo();
    set((state) => ({
      isopters: state.isopters.filter((iso) => iso.id !== id),
      activeIsopterId: state.activeIsopterId === id ? null : state.activeIsopterId,
    }));
  },
  closeActiveIsopter: () => {
    pushUndo();
    set((state) => {
      const id = state.activeIsopterId;
      if (!id) return {};
      return {
        isopters: state.isopters.map((iso) => {
          if (iso.id !== id) return iso;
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
    });
  },

  // Scotomas
  scotomas: [],
  activeScotomaId: null,
  createScotomaFromPreset: (presetId) => {
    const preset = getPresetById(presetId);
    if (!preset) {
      console.warn(`Unknown stimulus preset: ${presetId}`);
      return '';
    }
    pushUndo();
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
  addPointToActiveScotoma: (p) => {
    pushUndo();
    set((state) => {
      const id = state.activeScotomaId;
      if (!id) return {};
      return {
        scotomas: state.scotomas.map((sc) =>
          sc.id === id ? { ...sc, points: [...sc.points, p] } : sc
        ),
      };
    });
  },
  updateScotoma: (id, updates) => {
    pushUndo();
    set((state) => ({
      scotomas: applyScotomaUpdate(state.scotomas, id, updates),
    }));
  },
  moveScotomaPoint: (scotomaId, pointIndex, p) => {
    pushUndo();
    set((state) => ({
      scotomas: state.scotomas.map((sc) => {
        if (sc.id !== scotomaId) return sc;
        if (pointIndex < 0 || pointIndex >= sc.points.length) return sc;
        const points = [...sc.points];
        points[pointIndex] = p;
        return { ...sc, points };
      }),
    }));
  },
  deleteScotomaPoint: (scotomaId, pointIndex) => {
    pushUndo();
    set((state) => ({
      scotomas: state.scotomas.map((sc) => {
        if (sc.id !== scotomaId) return sc;
        const points = sc.points.filter((_, i) => i !== pointIndex);
        return { ...sc, points };
      }),
    }));
  },
  deleteScotoma: (id) => {
    pushUndo();
    set((state) => ({
      scotomas: state.scotomas.filter((sc) => sc.id !== id),
      activeScotomaId: state.activeScotomaId === id ? null : state.activeScotomaId,
    }));
  },
  closeActiveScotoma: () => {
    pushUndo();
    set((state) => {
      const id = state.activeScotomaId;
      if (!id) return {};
      return {
        scotomas: state.scotomas.map((sc) => {
          if (sc.id !== id) return sc;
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
    });
  },

  // UI
  tool: 'pan',
  setTool: (t) => set({ tool: t }),
  selectedStimulusId: STIMULUS_PRESETS[3].id,
  setSelectedStimulusId: (id) => set({ selectedStimulusId: id }),

  // Patient
  eye: 'OD',
  setEye: (e) => {
    pushUndo();
    set({ eye: e });
  },
  patient: defaultPatient,
  setPatient: (info) => {
    pushUndo();
    set((state) => ({ patient: { ...state.patient, ...info } }));
  },

  // Reorder
  reorderIsopters: (fromIndex, toIndex) => {
    pushUndo();
    set((state) => {
      const arr = [...state.isopters];
      if (fromIndex < 0 || fromIndex >= arr.length || toIndex < 0 || toIndex >= arr.length) return {};
      const [item] = arr.splice(fromIndex, 1);
      arr.splice(toIndex, 0, item);
      return { isopters: arr };
    });
  },
  reorderScotomas: (fromIndex, toIndex) => {
    pushUndo();
    set((state) => {
      const arr = [...state.scotomas];
      if (fromIndex < 0 || fromIndex >= arr.length || toIndex < 0 || toIndex >= arr.length) return {};
      const [item] = arr.splice(fromIndex, 1);
      arr.splice(toIndex, 0, item);
      return { scotomas: arr };
    });
  },

  // Undo/Redo
  _canUndo: false,
  _canRedo: false,
  undo: () => {
    if (undoState.past.length === 0) return;
    const state = get();
    undoState.future.push(takeSnapshot(state));
    const prev = undoState.past.pop()!;
    set(prev);
    refreshUndoFlags();
  },
  redo: () => {
    if (undoState.future.length === 0) return;
    const state = get();
    undoState.past.push(takeSnapshot(state));
    const next = undoState.future.pop()!;
    set(next);
    refreshUndoFlags();
  },
  beginTransaction: () => {
    const state = get();
    undoState.transactionBase = takeSnapshot(state);
  },
  commitTransaction: () => {
    if (undoState.transactionBase) {
      undoState.past.push(undoState.transactionBase);
      if (undoState.past.length > MAX_HISTORY) undoState.past.shift();
      undoState.future = [];
      undoState.transactionBase = null;
      refreshUndoFlags();
    }
  },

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
        closed: iso.closed ?? true,
      }));
      const scotomas = (snapshot.scotomas ?? state.scotomas).map((sc) => ({
        ...sc,
        stimulusId: sc.stimulusId ?? 'I/4e',
        color: sc.color ?? DEFAULT_SCOTOMA_COLOR,
        thickness: sc.thickness ?? DEFAULT_SCOTOMA_THICKNESS,
        closed: sc.closed ?? true,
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
  resetAll: () => {
    pushUndo();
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
    });
    // Clear auto-save data
    try { localStorage.removeItem('goldmann-autosave'); } catch { /* ignore */ }
  },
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
