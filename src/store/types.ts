/**
 * Type definitions used throughout the app.
 *
 * Coordinate conventions:
 *   - "DegreePoint" lives in visual field degrees, origin = fixation, y-down (SVG convention).
 *   - "PixelPoint" lives in original image pixel coordinates.
 *   - "ScreenPoint" lives in browser viewport coordinates (i.e. clientX/Y).
 *   - "SvgPoint" lives in the SVG user-space coordinate system (= DegreePoint after viewBox).
 *
 * Use the conversion helpers in core/coordinates.ts to move between these spaces.
 */

export interface Point {
  x: number;
  y: number;
}

export type DegreePoint = Point;
export type PixelPoint = Point;
export type ScreenPoint = Point;

export type Eye = 'OD' | 'OS';

export type Tool = 'pan' | 'calibrate' | 'trace' | 'edit' | 'trace-scotoma';

/** A single Goldmann stimulus condition. */
export interface StimulusPreset {
  /** stable id used for lookup (e.g. "I/4e") */
  id: string;
  /** Human-readable label (e.g. "I/4e") */
  label: string;
  /** Spot size in Goldmann notation (0, I, II, III, IV, V) */
  size: '0' | 'I' | 'II' | 'III' | 'IV' | 'V';
  /** Luminance code, e.g. "4e", "3e", "2e", "1e", "1a", ... */
  luminance: string;
  /** Default isopter color (CSS) */
  defaultColor: string;
  /** Default isopter stroke thickness in degrees-of-visual-angle line width */
  defaultThickness: number;
  /** Default isopter stroke dash style */
  defaultDashed: boolean;
  /** Order in the legend (smaller first) */
  legendOrder: number;
}

/** A traced isopter — loop of control points with style. */
export interface Isopter {
  /** uuid */
  id: string;
  /** Reference to the preset this was created from. Editing the isopter doesn't mutate the preset. */
  stimulusId: string;
  /** Cached display label (kept in sync with stimulus on creation) */
  label: string;
  /** Control points in DEGREE coordinates (origin at fixation), stored in click order. */
  points: DegreePoint[];
  /** CSS stroke color */
  color: string;
  /** Stroke width in SVG units (= degrees) */
  thickness: number;
  /** If true, dashed (used by some users for non-seeing borders, etc.) */
  dashed: boolean;
  /** UI: visibility */
  visible: boolean;
  /** Whether the user has explicitly closed (finished) this isopter. */
  closed: boolean;
  /** ms timestamp */
  createdAt: number;
}

/** A traced scotoma — region of visual field loss. Separate from Isopter (different rendering). */
export interface Scotoma {
  /** uuid */
  id: string;
  /** Reference to the stimulus preset this scotoma is associated with (e.g. "I/4e"). */
  stimulusId: string;
  /** User-editable label (e.g. "I/4e scotoma") */
  label: string;
  /** Control points in DEGREE coordinates (origin at fixation), stored in click order. */
  points: DegreePoint[];
  /** CSS fill/stroke color */
  color: string;
  /** Stroke width in SVG units (= degrees) */
  thickness: number;
  /** UI: visibility */
  visible: boolean;
  /** Whether the user has explicitly closed (finished) this scotoma. */
  closed: boolean;
  /** ms timestamp */
  createdAt: number;
}

export interface PatientInfo {
  patientIdHash: string;
  examDate: string;     // ISO date YYYY-MM-DD
  examiner: string;
  visualAcuity: string;
  refraction: string;
  fixationQuality: string;
  comments: string;
}

/**
 * Affine transform matrix mapping image pixels -> degrees.
 * Stored as flat 6-tuple: [a, b, c, d, e, f] meaning
 *   x_deg = a*x_px + b*y_px + c
 *   y_deg = d*x_px + e*y_px + f
 */
export type AffineMatrix = [number, number, number, number, number, number];

/** Loaded image metadata. */
export interface LoadedImage {
  /** data URL or object URL */
  url: string;
  width: number;
  height: number;
  /** Original filename (for export). */
  filename: string;
}

/** Calibration state during 4-point click. */
export interface CalibrationState {
  /** Points clicked so far (in image pixel coordinates), in order: top, right, bottom, left */
  points: PixelPoint[];
  /** Computed transform; null until 4 points are placed. */
  matrix: AffineMatrix | null;
}

/** Full app state (also matches export JSON shape, version-bumped on breaking changes). */
export interface ExportSnapshot {
  schemaVersion: 1 | 2;
  exportedAt: string;
  patient: PatientInfo;
  eye: Eye;
  image: { width: number; height: number; filename: string } | null;
  calibration: { points: PixelPoint[]; matrix: AffineMatrix | null };
  isopters: Isopter[];
  scotomas?: Scotoma[];
}
