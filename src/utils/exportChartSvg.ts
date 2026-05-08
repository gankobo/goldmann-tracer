import { STIMULUS_PRESETS } from '../data/stimulusPresets';
import { VIEW_BOX_HALF_EXTENT } from '../core/coordinates';
import { catmullRomClosedPath, catmullRomOpenPath } from '../core/spline';
import { useAppStore } from '../store/useAppStore';
import type { Isopter, Scotoma } from '../store/types';

const SVG_NS = 'http://www.w3.org/2000/svg';
const EXPORT_WIDTH = 1400;
const EXPORT_HEIGHT = 1000;
const LEGEND_X = 112;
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
  const visibleScotomas = state.scotomas.filter((sc) => sc.visible);

  const svg = el('svg');
  svg.setAttribute('xmlns', SVG_NS);
  svg.setAttribute('width', String(EXPORT_WIDTH));
  svg.setAttribute('height', String(EXPORT_HEIGHT));
  svg.setAttribute('viewBox', '-105 -105 275 210');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'Exported Goldmann visual field tracing');

  svg.appendChild(rect(-105, -105, 275, 210, { fill: '#ffffff' }));
  svg.appendChild(buildTemplateLayer(state.eye));
  svg.appendChild(buildScotomaLayer(visibleScotomas, visibleIsopters));
  svg.appendChild(buildIsopterLayer(visibleIsopters));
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

  const horizontalLabel = eye === 'OD' ? { left: 'Nasal', right: 'Temporal' } : { left: 'Temporal', right: 'Nasal' };
  group.appendChild(text('Superior', 0, -95, labelAttrs('middle')));
  group.appendChild(text('Inferior', 0, 99, labelAttrs('middle')));
  group.appendChild(text(horizontalLabel.left, -95, 1.5, labelAttrs('end')));
  group.appendChild(text(horizontalLabel.right, 95, 1.5, labelAttrs('start')));
  group.appendChild(line(-2.5, 0, 2.5, 0, { stroke: '#1f2937', 'stroke-width': '0.5' }));
  group.appendChild(line(0, -2.5, 0, 2.5, { stroke: '#1f2937', 'stroke-width': '0.5' }));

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

  const isopterPathsByStimulus = new Map<string, string[]>();
  for (const iso of isopters) {
    if (!iso.closed || iso.points.length < 3) continue;
    const pathData = catmullRomClosedPath(iso.points);
    if (!pathData) continue;
    const paths = isopterPathsByStimulus.get(iso.stimulusId) ?? [];
    paths.push(pathData);
    isopterPathsByStimulus.set(iso.stimulusId, paths);
  }

  for (const sc of scotomas) {
    const clipId = `export-scotoma-clip-${sc.id}`;
    const maskId = `export-scotoma-mask-${sc.id}`;
    const scotomaPath = sc.closed ? catmullRomClosedPath(sc.points) : '';
    const holePaths = isopterPathsByStimulus.get(sc.stimulusId) ?? [];

    if (scotomaPath) {
      const clip = el('clipPath');
      clip.setAttribute('id', clipId);
      clip.appendChild(path(scotomaPath, { fill: '#000000' }));
      defs.appendChild(clip);
    }

    if (sc.closed && scotomaPath && holePaths.length > 0) {
      const mask = el('mask');
      mask.setAttribute('id', maskId);
      mask.appendChild(
        rect(-VIEW_BOX_HALF_EXTENT, -VIEW_BOX_HALF_EXTENT, 2 * VIEW_BOX_HALF_EXTENT, 2 * VIEW_BOX_HALF_EXTENT, {
          fill: '#ffffff',
        })
      );
      for (const holePath of holePaths) {
        mask.appendChild(path(holePath, { fill: '#000000' }));
      }
      defs.appendChild(mask);
    }
  }

  for (const sc of scotomas) {
    const closedPath = sc.closed ? catmullRomClosedPath(sc.points) : '';
    const openPath = !sc.closed ? catmullRomOpenPath(sc.points) : '';
    const pathData = closedPath || openPath;
    const maskRef =
      sc.closed && (isopterPathsByStimulus.get(sc.stimulusId) ?? []).length > 0
        ? `url(#export-scotoma-mask-${sc.id})`
        : undefined;

    if (pathData && sc.closed) {
      const fillGroup = el('g');
      if (maskRef) fillGroup.setAttribute('mask', maskRef);
      fillGroup.appendChild(path(pathData, { fill: sc.color, 'fill-opacity': '0.15', stroke: 'none' }));
      fillGroup.appendChild(buildHatchLines(sc.id, sc.color));
      group.appendChild(fillGroup);
      group.appendChild(scotomaStroke(pathData, sc));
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

function buildLegend(isopters: Isopter[], scotomas: Scotoma[]): SVGElement {
  const group = el('g');
  const rows = STIMULUS_PRESETS.filter(
    (preset) =>
      isopters.some((iso) => iso.stimulusId === preset.id) ||
      scotomas.some((sc) => sc.stimulusId === preset.id)
  );

  group.appendChild(
    rect(LEGEND_X - 4, LEGEND_TOP - 10, 53, Math.max(24, rows.length * LEGEND_LINE_HEIGHT + 22), {
      fill: '#ffffff',
      stroke: '#d1d5db',
      'stroke-width': '0.4',
    })
  );
  group.appendChild(
    text('Legend', LEGEND_X, LEGEND_TOP, {
      'font-size': '5',
      'font-weight': '700',
      fill: '#1f2937',
    })
  );

  if (rows.length === 0) {
    group.appendChild(text('(none)', LEGEND_X, LEGEND_TOP + LEGEND_LINE_HEIGHT, legendTextAttrs()));
    return group;
  }

  rows.forEach((preset, index) => {
    const y = LEGEND_TOP + LEGEND_LINE_HEIGHT * (index + 1);
    const iso = [...isopters].reverse().find((item) => item.stimulusId === preset.id);
    const sc = [...scotomas].reverse().find((item) => item.stimulusId === preset.id);
    const color = iso?.color ?? sc?.color ?? preset.defaultColor;
    group.appendChild(line(LEGEND_X, y - 1.4, LEGEND_X + 10, y - 1.4, { stroke: color, 'stroke-width': '1.2' }));
    if (sc) {
      group.appendChild(
        rect(LEGEND_X, y + 1, 10, 3, { fill: sc.color, 'fill-opacity': '0.18', stroke: sc.color, 'stroke-width': '0.4' })
      );
      for (let offset = -2; offset <= 10; offset += 3) {
        group.appendChild(
          line(LEGEND_X + offset, y + 4, LEGEND_X + offset + 4, y + 1, {
            stroke: sc.color,
            'stroke-width': '0.35',
            'stroke-opacity': '0.85',
          })
        );
      }
    }
    group.appendChild(text(preset.label, LEGEND_X + 14, y, legendTextAttrs()));
  });

  return group;
}

function buildHatchLines(scotomaId: string, color: string): SVGGElement {
  const group = el('g');
  setAttrs(group, {
    'clip-path': `url(#export-scotoma-clip-${scotomaId})`,
    'pointer-events': 'none',
  });

  for (let offset = -210; offset <= 210; offset += 4) {
    group.appendChild(
      line(offset, VIEW_BOX_HALF_EXTENT, offset + 200, -VIEW_BOX_HALF_EXTENT, {
        stroke: color,
        'stroke-width': '0.45',
        'stroke-opacity': '0.7',
      })
    );
  }

  return group;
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
