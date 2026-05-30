import { VIEW_BOX_HALF_EXTENT } from '../core/coordinates';
import { catmullRomClosedPath, catmullRomOpenPath } from '../core/spline';
import { computeClosedHatchSegments, computeRectHatchSegments } from '../core/hatching';
import { getScotomaAppearance } from '../core/scotomaAppearance';
import { isScotomaClearanceIsopter } from '../core/scotomaMasking';
import { computeScotomaSolidAngleByStimulus } from '../core/solidAngle';
import { compareStimulusDisplayLevelDesc } from '../core/stimulusLevel';
import { uniqueStimulusStyleRepresentatives } from '../core/stimulusStyleGroups';
import { getPresetById } from '../data/stimulusPresets';
import { useAppStore } from '../store/useAppStore';
import { tStatic } from '../i18n';
import type { Isopter, Scotoma } from '../store/types';

const SVG_NS = 'http://www.w3.org/2000/svg';
const EXPORT_WIDTH = 1400;
const EXPORT_HEIGHT = 1000;
const EXPORT_VIEW_BOX = { x: -125, y: -105, width: 330, height: 210 };
const EXPORT_TRACE_CLIP_RADIUS = 90;
const LEGEND_X = 134;
const LEGEND_TOP = -80;
const LEGEND_LINE_HEIGHT = 10;

export interface ExportChartSvg {
  svg: SVGSVGElement;
  width: number;
  height: number;
}

/**
 * Build a standalone export SVG from app state.
 *
 * This intentionally does not clone the on-screen SVG. The screen contains the
 * source image, calibration handles, hit-test rectangles, and transient edit
 * controls. Exports should contain only the reference template, traced findings,
 * and the legend.
 */
export function buildExportChartSvg(): ExportChartSvg {
  const state = useAppStore.getState();
  const visibleIsopters = state.isopters.filter((iso) => iso.visible);
  const visibleScotomas = state.scotomas.filter((sc) => sc.visible).sort(byCreatedAt);

  const svg = el('svg');
  svg.setAttribute('xmlns', SVG_NS);
  svg.setAttribute('width', String(EXPORT_WIDTH));
  svg.setAttribute('height', String(EXPORT_HEIGHT));
  svg.setAttribute('viewBox', `${EXPORT_VIEW_BOX.x} ${EXPORT_VIEW_BOX.y} ${EXPORT_VIEW_BOX.width} ${EXPORT_VIEW_BOX.height}`);
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'Exported Goldmann visual field tracing');

  svg.appendChild(rect(EXPORT_VIEW_BOX.x, EXPORT_VIEW_BOX.y, EXPORT_VIEW_BOX.width, EXPORT_VIEW_BOX.height, { fill: '#ffffff' }));
  svg.appendChild(buildTemplateLayer(state.eye));
  svg.appendChild(buildClippedTraceLayer(visibleScotomas, visibleIsopters));
  svg.appendChild(buildLegend(visibleIsopters, visibleScotomas));

  return { svg, width: EXPORT_WIDTH, height: EXPORT_HEIGHT };
}

export function serializeSvg(svg: SVGSVGElement): string {
  return new XMLSerializer().serializeToString(svg);
}

function buildTemplateLayer(eye: 'OD' | 'OS'): SVGElement {
  const group = el('g');
  group.setAttribute('pointer-events', 'none');

  const rings = [10, 20, 30, 40, 50, 60, 70, 80, 90];
  for (const r of rings) {
    const major = r === 30 || r === 60 || r === 90;
    group.appendChild(
      circle(0, 0, r, {
        fill: 'none',
        stroke: major ? '#4b5563' : '#9ca3af',
        'stroke-width': major ? '0.35' : '0.18',
      })
    );
  }

  for (let deg = 0; deg < 360; deg += 30) {
    const rad = (deg * Math.PI) / 180;
    const x = 90 * Math.cos(rad);
    const y = 90 * Math.sin(rad);
    const cardinal = deg === 0 || deg === 90 || deg === 180 || deg === 270;
    group.appendChild(
      line(0, 0, x, y, {
        stroke: cardinal ? '#4b5563' : '#9ca3af',
        'stroke-width': cardinal ? '0.3' : '0.15',
      })
    );
  }

  for (const r of [30, 60, 90]) {
    group.appendChild(
      text(String(r), r, -1.5, {
        'text-anchor': 'middle',
        'font-size': '3',
        fill: '#6b7280',
      })
    );
  }

  const nasal = tStatic('template.nasal');
  const temporal = tStatic('template.temporal');
  const horizontalLabel = eye === 'OD' ? { left: nasal, right: temporal } : { left: temporal, right: nasal };
  group.appendChild(text(tStatic('template.superior'), 0, -95, labelAttrs('middle')));
  group.appendChild(text(tStatic('template.inferior'), 0, 99, labelAttrs('middle')));
  group.appendChild(text(horizontalLabel.left, -95, 1.5, labelAttrs('end')));
  group.appendChild(text(horizontalLabel.right, 95, 1.5, labelAttrs('start')));
  group.appendChild(line(-2.5, 0, 2.5, 0, { stroke: '#1f2937', 'stroke-width': '0.5' }));
  group.appendChild(line(0, -2.5, 0, 2.5, { stroke: '#1f2937', 'stroke-width': '0.5' }));

  return group;
}

function buildClippedTraceLayer(scotomas: Scotoma[], isopters: Isopter[]): SVGElement {
  const group = el('g');
  const defs = el('defs');
  const clipId = 'export-trace-radius-clip';
  defs.appendChild(clipPathCircle(clipId, EXPORT_TRACE_CLIP_RADIUS));
  group.appendChild(defs);

  const clipped = el('g');
  clipped.setAttribute('clip-path', `url(#${clipId})`);
  clipped.appendChild(buildScotomaLayer(scotomas, isopters));
  clipped.appendChild(buildIsopterLayer(isopters));
  group.appendChild(clipped);

  return group;
}

function buildIsopterLayer(isopters: Isopter[]): SVGElement {
  const group = el('g');
  for (const iso of isopters) {
    const pathData = iso.closed ? catmullRomClosedPath(iso.points) : catmullRomOpenPath(iso.points);
    if (pathData) {
      group.appendChild(
        path(pathData, {
          fill: 'none',
          stroke: iso.color,
          'stroke-width': String(iso.thickness),
          'stroke-linejoin': 'round',
          ...(iso.dashed ? { 'stroke-dasharray': `${iso.thickness * 3} ${iso.thickness * 2}` } : {}),
        })
      );
    } else if (iso.points.length === 2) {
      group.appendChild(
        line(iso.points[0].x, iso.points[0].y, iso.points[1].x, iso.points[1].y, {
          stroke: iso.color,
          'stroke-width': String(iso.thickness),
          'stroke-dasharray': `${iso.thickness * 2} ${iso.thickness * 2}`,
        })
      );
    }
  }
  return group;
}

function buildScotomaLayer(scotomas: Scotoma[], isopters: Isopter[]): SVGElement {
  const group = el('g');
  const defs = el('defs');
  group.appendChild(defs);

  const clearancePathsByScotomaId = buildClearancePathsByScotomaId(scotomas, isopters);
  const overwritePathsByScotomaId = buildOverwritePathsByScotomaId(scotomas);

  for (const sc of scotomas) {
    const fillMaskId = `export-scotoma-fill-mask-${sc.id}`;
    const overwriteMaskId = `export-scotoma-overwrite-mask-${sc.id}`;
    const scotomaPath = sc.closed ? catmullRomClosedPath(sc.points) : '';
    const clearancePaths = clearancePathsByScotomaId.get(sc.id) ?? [];
    const overwritePaths = overwritePathsByScotomaId.get(sc.id) ?? [];
    const fillHolePaths = [...clearancePaths, ...overwritePaths];

    if (sc.closed && scotomaPath && fillHolePaths.length > 0) {
      defs.appendChild(mask(fillMaskId, fillHolePaths));
    }

    if (sc.closed && scotomaPath && overwritePaths.length > 0) {
      defs.appendChild(mask(overwriteMaskId, overwritePaths));
    }
  }

  for (const sc of scotomas) {
    const closedPath = sc.closed ? catmullRomClosedPath(sc.points) : '';
    const openPath = !sc.closed ? catmullRomOpenPath(sc.points) : '';
    const pathData = closedPath || openPath;
    const fillHoleCount =
      (clearancePathsByScotomaId.get(sc.id) ?? []).length + (overwritePathsByScotomaId.get(sc.id) ?? []).length;
    const fillMaskRef = sc.closed && fillHoleCount > 0 ? `url(#export-scotoma-fill-mask-${sc.id})` : undefined;
    const overwriteMaskRef =
      sc.closed && (overwritePathsByScotomaId.get(sc.id) ?? []).length > 0
        ? `url(#export-scotoma-overwrite-mask-${sc.id})`
        : undefined;

    if (pathData && sc.closed) {
      const fillGroup = el('g');
      if (fillMaskRef) fillGroup.setAttribute('mask', fillMaskRef);
      const appearance = getScotomaAppearance(sc.stimulusId);
      fillGroup.appendChild(path(pathData, { fill: sc.color, 'fill-opacity': String(appearance.fillOpacity), stroke: 'none' }));
      fillGroup.appendChild(buildHatchLines(sc));
      group.appendChild(fillGroup);
      const stroke = scotomaStroke(pathData, sc);
      if (overwriteMaskRef) stroke.setAttribute('mask', overwriteMaskRef);
      group.appendChild(stroke);
    } else if (pathData) {
      group.appendChild(scotomaStroke(pathData, sc));
    } else if (sc.points.length === 2) {
      group.appendChild(
        line(sc.points[0].x, sc.points[0].y, sc.points[1].x, sc.points[1].y, {
          stroke: sc.color,
          'stroke-width': String(sc.thickness),
          'stroke-dasharray': `${sc.thickness * 2} ${sc.thickness * 2}`,
        })
      );
    }
  }

  return group;
}

function buildClearancePathsByScotomaId(scotomas: Scotoma[], isopters: Isopter[]): Map<string, string[]> {
  const map = new Map<string, string[]>();
  for (const sc of scotomas) {
    const paths = isopters
      .filter((iso) => isScotomaClearanceIsopter(sc, iso))
      .map((iso) => catmullRomClosedPath(iso.points))
      .filter(Boolean);
    if (paths.length > 0) map.set(sc.id, paths);
  }
  return map;
}

function buildOverwritePathsByScotomaId(scotomas: Scotoma[]): Map<string, string[]> {
  const map = new Map<string, string[]>();
  for (let i = 0; i < scotomas.length; i++) {
    const sc = scotomas[i];
    const paths = scotomas
      .slice(i + 1)
      .filter((later) => later.closed && later.points.length >= 3)
      .map((later) => catmullRomClosedPath(later.points))
      .filter(Boolean);
    if (paths.length > 0) map.set(sc.id, paths);
  }
  return map;
}

function buildLegend(isopters: Isopter[], scotomas: Scotoma[]): SVGElement {
  const group = el('g');
  const isopterRows = uniqueStimulusStyleRepresentatives(isopters).sort(byStimulusLevelThenCreatedAt);
  const scotomaRows = uniqueStimulusStyleRepresentatives(scotomas).sort(byStimulusLevelThenCreatedAt);
  const solidAngleRows = computeScotomaSolidAngleByStimulus(scotomas);
  const isopterHeight = legendBoxHeight(isopterRows.length);
  const scotomaTop = LEGEND_TOP + isopterHeight + 8;
  const scotomaHeight = legendBoxHeight(scotomaRows.length);
  const solidAngleTop = scotomaTop + scotomaHeight + 8;

  group.appendChild(buildIsopterLegend(isopterRows, LEGEND_TOP));
  group.appendChild(buildScotomaLegend(scotomaRows, scotomaTop));
  group.appendChild(buildScotomaSolidAngleLegend(solidAngleRows, solidAngleTop));

  return group;
}

function buildScotomaSolidAngleLegend(
  rows: ReturnType<typeof computeScotomaSolidAngleByStimulus>,
  top: number,
): SVGElement {
  const group = el('g');
  // Rows + header line + TOTAL line.
  const lineCount = Math.max(1, rows.length) + (rows.length > 0 ? 1 : 0);
  group.appendChild(
    rect(LEGEND_X - 4, top - 10, 53, legendBoxHeight(lineCount), {
      fill: '#ffffff',
      stroke: '#d1d5db',
      'stroke-width': '0.4',
    }),
  );
  group.appendChild(
    text(tStatic('export.scotomaSolidAngle'), LEGEND_X, top, {
      'font-size': '5',
      'font-weight': '700',
      fill: '#1f2937',
    }),
  );

  if (rows.length === 0) {
    group.appendChild(text(tStatic('export.none'), LEGEND_X, top + LEGEND_LINE_HEIGHT, legendTextAttrs()));
    return group;
  }

  rows.forEach((row, index) => {
    const y = top + LEGEND_LINE_HEIGHT * (index + 1);
    group.appendChild(text(stimulusLabel(row.stimulusId), LEGEND_X, y, legendTextAttrs()));
    group.appendChild(
      text(formatDeg2(row.solidAngleDeg2), LEGEND_X + 45, y, {
        ...legendTextAttrs(),
        'text-anchor': 'end',
      }),
    );
  });

  const totalDeg2 = rows.reduce((sum, row) => sum + row.solidAngleDeg2, 0);
  const totalY = top + LEGEND_LINE_HEIGHT * (rows.length + 1);
  group.appendChild(
    text(tStatic('export.total'), LEGEND_X, totalY, {
      ...legendTextAttrs(),
      'font-weight': '700',
    }),
  );
  group.appendChild(
    text(formatDeg2(totalDeg2), LEGEND_X + 45, totalY, {
      ...legendTextAttrs(),
      'font-weight': '700',
      'text-anchor': 'end',
    }),
  );

  return group;
}

function formatDeg2(value: number): string {
  return `${value.toFixed(1)} deg²`;
}

function buildIsopterLegend(isopters: Isopter[], top: number): SVGElement {
  const group = el('g');
  group.appendChild(
    rect(LEGEND_X - 4, top - 10, 53, legendBoxHeight(isopters.length), {
      fill: '#ffffff',
      stroke: '#d1d5db',
      'stroke-width': '0.4',
    })
  );
  group.appendChild(
    text(tStatic('export.isopters'), LEGEND_X, top, {
      'font-size': '5',
      'font-weight': '700',
      fill: '#1f2937',
    })
  );

  if (isopters.length === 0) {
    group.appendChild(text(tStatic('export.none'), LEGEND_X, top + LEGEND_LINE_HEIGHT, legendTextAttrs()));
    return group;
  }

  isopters.forEach((iso, index) => {
    const y = top + LEGEND_LINE_HEIGHT * (index + 1);
    group.appendChild(
      line(LEGEND_X, y - 1.4, LEGEND_X + 10, y - 1.4, {
        stroke: iso.color,
        'stroke-width': String(iso.thickness),
        ...(iso.dashed ? { 'stroke-dasharray': `${iso.thickness * 3} ${iso.thickness * 2}` } : {}),
      })
    );
    group.appendChild(text(stimulusLabel(iso.stimulusId), LEGEND_X + 14, y, legendTextAttrs()));
  });

  return group;
}

function buildScotomaLegend(scotomas: Scotoma[], top: number): SVGElement {
  const group = el('g');
  group.appendChild(
    rect(LEGEND_X - 4, top - 10, 53, legendBoxHeight(scotomas.length), {
      fill: '#ffffff',
      stroke: '#d1d5db',
      'stroke-width': '0.4',
    })
  );
  group.appendChild(
    text(tStatic('export.scotomas'), LEGEND_X, top, {
      'font-size': '5',
      'font-weight': '700',
      fill: '#1f2937',
    })
  );

  if (scotomas.length === 0) {
    group.appendChild(text(tStatic('export.none'), LEGEND_X, top + LEGEND_LINE_HEIGHT, legendTextAttrs()));
    return group;
  }

  scotomas.forEach((sc, index) => {
    const y = top + LEGEND_LINE_HEIGHT * (index + 1);
    appendScotomaLegendSwatch(group, LEGEND_X, y - 4, 10, 6, sc);
    group.appendChild(text(stimulusLabel(sc.stimulusId), LEGEND_X + 14, y, legendTextAttrs()));
  });

  return group;
}

function buildHatchLines(scotoma: Scotoma): SVGGElement {
  const group = el('g');
  group.setAttribute('pointer-events', 'none');
  const appearance = getScotomaAppearance(scotoma.stimulusId);

  for (const family of appearance.hatchFamilies) {
    for (const segment of computeClosedHatchSegments(scotoma.points, family.spacing, 16, family.direction)) {
      group.appendChild(
        line(segment.x1, segment.y1, segment.x2, segment.y2, {
          stroke: scotoma.color,
          'stroke-width': String(family.strokeWidth),
          'stroke-opacity': String(family.opacity),
          ...(family.dashArray ? { 'stroke-dasharray': family.dashArray } : {}),
        })
      );
    }
  }

  return group;
}

function appendScotomaLegendSwatch(group: SVGElement, x: number, y: number, width: number, height: number, sc: Scotoma): void {
  const appearance = getScotomaAppearance(sc.stimulusId);
  group.appendChild(
    rect(x, y, width, height, {
      fill: sc.color,
      'fill-opacity': String(Math.max(appearance.fillOpacity, 0.18)),
      stroke: sc.color,
      'stroke-width': '0.4',
    })
  );

  for (const family of appearance.hatchFamilies) {
    const inset = Math.max(0.35, family.strokeWidth * 0.5);
    const spacing = Math.max(1.8, family.spacing * 0.55);
    for (const segment of computeRectHatchSegments(x + inset, y + inset, width - inset * 2, height - inset * 2, spacing, family.direction)) {
      group.appendChild(
        line(segment.x1, segment.y1, segment.x2, segment.y2, {
          stroke: sc.color,
          'stroke-width': String(Math.max(0.32, family.strokeWidth * 0.8)),
          'stroke-opacity': String(Math.max(0.75, family.opacity)),
          ...(family.dashArray ? { 'stroke-dasharray': family.dashArray } : {}),
        })
      );
    }
  }
}

function legendBoxHeight(rowCount: number): number {
  return Math.max(24, rowCount * LEGEND_LINE_HEIGHT + 22);
}

function byStimulusLevelThenCreatedAt(a: Isopter | Scotoma, b: Isopter | Scotoma): number {
  return compareStimulusDisplayLevelDesc(a.stimulusId, b.stimulusId) || a.createdAt - b.createdAt;
}

function byCreatedAt(a: Isopter | Scotoma, b: Isopter | Scotoma): number {
  return a.createdAt - b.createdAt;
}

function stimulusLabel(stimulusId: string): string {
  return getPresetById(stimulusId)?.label ?? stimulusId;
}

function scotomaStroke(pathData: string, sc: Scotoma): SVGPathElement {
  return path(pathData, {
    fill: 'none',
    stroke: sc.color,
    'stroke-width': String(sc.thickness),
    'stroke-dasharray': `${sc.thickness * 3} ${sc.thickness * 2}`,
    'stroke-linejoin': 'round',
  });
}

function el<K extends keyof SVGElementTagNameMap>(name: K): SVGElementTagNameMap[K] {
  return document.createElementNS(SVG_NS, name);
}

function setAttrs(node: Element, attrs: Record<string, string>): void {
  for (const [key, value] of Object.entries(attrs)) {
    node.setAttribute(key, value);
  }
}

function circle(cx: number, cy: number, r: number, attrs: Record<string, string>): SVGCircleElement {
  const node = el('circle');
  setAttrs(node, { cx: String(cx), cy: String(cy), r: String(r), ...attrs });
  return node;
}

function clipPathCircle(id: string, r: number): SVGClipPathElement {
  const node = el('clipPath');
  node.setAttribute('id', id);
  node.setAttribute('clipPathUnits', 'userSpaceOnUse');
  node.appendChild(circle(0, 0, r, {}));
  return node;
}

function line(x1: number, y1: number, x2: number, y2: number, attrs: Record<string, string>): SVGLineElement {
  const node = el('line');
  setAttrs(node, { x1: String(x1), y1: String(y1), x2: String(x2), y2: String(y2), ...attrs });
  return node;
}

function rect(x: number, y: number, width: number, height: number, attrs: Record<string, string>): SVGRectElement {
  const node = el('rect');
  setAttrs(node, { x: String(x), y: String(y), width: String(width), height: String(height), ...attrs });
  return node;
}

function mask(id: string, holePaths: string[]): SVGMaskElement {
  const node = el('mask');
  node.setAttribute('id', id);
  node.setAttribute('maskUnits', 'userSpaceOnUse');
  node.setAttribute('maskContentUnits', 'userSpaceOnUse');
  node.setAttribute('x', String(-VIEW_BOX_HALF_EXTENT));
  node.setAttribute('y', String(-VIEW_BOX_HALF_EXTENT));
  node.setAttribute('width', String(2 * VIEW_BOX_HALF_EXTENT));
  node.setAttribute('height', String(2 * VIEW_BOX_HALF_EXTENT));
  node.appendChild(
    rect(-VIEW_BOX_HALF_EXTENT, -VIEW_BOX_HALF_EXTENT, 2 * VIEW_BOX_HALF_EXTENT, 2 * VIEW_BOX_HALF_EXTENT, {
      fill: '#ffffff',
    })
  );
  for (const holePath of holePaths) {
    node.appendChild(path(holePath, { fill: '#000000' }));
  }
  return node;
}

function path(d: string, attrs: Record<string, string>): SVGPathElement {
  const node = el('path');
  setAttrs(node, { d, ...attrs });
  return node;
}

function text(value: string, x: number, y: number, attrs: Record<string, string>): SVGTextElement {
  const node = el('text');
  node.textContent = value;
  setAttrs(node, { x: String(x), y: String(y), ...attrs });
  return node;
}

function labelAttrs(anchor: 'start' | 'middle' | 'end'): Record<string, string> {
  return {
    'text-anchor': anchor,
    'font-size': '5',
    fill: '#374151',
    'font-weight': '600',
  };
}

function legendTextAttrs(): Record<string, string> {
  return {
    'font-size': '4',
    fill: '#374151',
  };
}
