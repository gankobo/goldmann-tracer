import { useState, useRef, useCallback, useMemo } from 'react';
import { useAppStore } from '../store/useAppStore';
import { catmullRomClosedPath, catmullRomOpenPath } from '../core/spline';
import { screenToSvg, VIEW_BOX_HALF_EXTENT } from '../core/coordinates';
import type { DegreePoint } from '../store/types';

/**
 * Renders all scotomas as filled regions with hatch patterns and dashed borders.
 *
 * Rendering order per scotoma (back to front):
 *   1. Semi-transparent color fill
 *   2. Hatch pattern fill (45-degree parallel lines)
 *   3. Dashed stroke border
 *
 * Edit-mode interactions mirror IsopterLayer:
 *   - Drag a control point to move it.
 *   - Shift+click a control point to delete it.
 */
export function ScotomaLayer() {
  const tool = useAppStore((s) => s.tool);
  const scotomas = useAppStore((s) => s.scotomas);
  const isopters = useAppStore((s) => s.isopters);
  const activeScotomaId = useAppStore((s) => s.activeScotomaId);
  const setActiveScotoma = useAppStore((s) => s.setActiveScotoma);
  const moveScotomaPoint = useAppStore((s) => s.moveScotomaPoint);
  const deleteScotomaPoint = useAppStore((s) => s.deleteScotomaPoint);

  const [dragState, setDragState] = useState<{ scotomaId: string; pointIndex: number } | null>(null);
  const groupRef = useRef<SVGGElement>(null);

  // Pre-compute closed isopter paths grouped by stimulusId for ring-scotoma masking
  const isopterPathsByStimulus = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const iso of isopters) {
      if (!iso.closed || !iso.visible || iso.points.length < 3) continue;
      const path = catmullRomClosedPath(iso.points);
      if (!path) continue;
      const arr = map.get(iso.stimulusId) ?? [];
      arr.push(path);
      map.set(iso.stimulusId, arr);
    }
    return map;
  }, [isopters]);

  const onMouseMove = useCallback(
    (e: React.MouseEvent<SVGGElement>) => {
      if (!dragState || !groupRef.current) return;
      // Use groupRef (inside the pan/zoom group) so zoom/pan offsets are accounted for.
      const deg = screenToSvg(groupRef.current, e);
      moveScotomaPoint(dragState.scotomaId, dragState.pointIndex, deg);
    },
    [dragState, moveScotomaPoint]
  );

  const onMouseUp = useCallback(() => setDragState(null), []);

  return (
    <g ref={groupRef} onMouseMove={onMouseMove} onMouseUp={onMouseUp} onMouseLeave={onMouseUp}>
      {/* Shared hatch pattern + ring-scotoma mask definitions */}
      <defs>
        {scotomas.map((sc) => {
          // Isopter paths that punch holes in this scotoma (same stimulusId)
          const holePaths = isopterPathsByStimulus.get(sc.stimulusId) ?? [];

          return (
            <g key={`defs-${sc.id}`}>
              <pattern
                id={`scotoma-hatch-${sc.id}`}
                patternUnits="userSpaceOnUse"
                width="2.5"
                height="2.5"
                patternTransform="rotate(45)"
              >
                <line
                  x1="0" y1="0" x2="0" y2="2.5"
                  stroke={sc.color}
                  strokeWidth="0.6"
                  strokeOpacity="0.7"
                />
              </pattern>
              {/* Ring-scotoma mask: white = show, black = hide (the hole) */}
              {sc.closed && holePaths.length > 0 && (
                <mask id={`scotoma-ring-mask-${sc.id}`}>
                  {/* White background → everything visible by default */}
                  <rect
                    x={-VIEW_BOX_HALF_EXTENT}
                    y={-VIEW_BOX_HALF_EXTENT}
                    width={2 * VIEW_BOX_HALF_EXTENT}
                    height={2 * VIEW_BOX_HALF_EXTENT}
                    fill="white"
                  />
                  {/* Black isopter fills → punch holes */}
                  {holePaths.map((hp, i) => (
                    <path key={i} d={hp} fill="black" />
                  ))}
                </mask>
              )}
            </g>
          );
        })}
      </defs>

      {scotomas.map((sc) => {
        if (!sc.visible) return null;

        const closedPath = sc.closed ? catmullRomClosedPath(sc.points) : '';
        const openPath = !sc.closed ? catmullRomOpenPath(sc.points) : '';
        const path = closedPath || openPath;
        const isActive = sc.id === activeScotomaId;
        const holePaths = isopterPathsByStimulus.get(sc.stimulusId) ?? [];
        const hasMask = sc.closed && holePaths.length > 0;
        const maskAttr = hasMask ? `url(#scotoma-ring-mask-${sc.id})` : undefined;

        return (
          <g key={sc.id}>
            {/* Filled region (closed only): semi-transparent color + hatch overlay + dashed border */}
            {path && sc.closed && (
              <>
                {/* Hit-testing area */}
                <path
                  d={path}
                  fill="transparent"
                  stroke="transparent"
                  strokeWidth={sc.thickness * 4 + 1}
                  pointerEvents="all"
                  cursor={tool === 'edit' ? 'pointer' : 'default'}
                  onClick={(e) => {
                    if (tool !== 'edit') return;
                    e.preventDefault();
                    setActiveScotoma(sc.id);
                  }}
                />
                {/* Fills wrapped in mask group for ring-scotoma (donut hole) */}
                <g mask={maskAttr}>
                  {/* Semi-transparent color fill */}
                  <path
                    d={path}
                    fill={sc.color}
                    fillOpacity={0.15}
                    stroke="none"
                    pointerEvents="none"
                  />
                  {/* Hatch pattern fill */}
                  <path
                    d={path}
                    fill={`url(#scotoma-hatch-${sc.id})`}
                    stroke="none"
                    pointerEvents="none"
                  />
                </g>
                {/* Dashed border (outside mask → always visible) */}
                <path
                  d={path}
                  fill="none"
                  stroke={sc.color}
                  strokeWidth={sc.thickness}
                  strokeDasharray={`${sc.thickness * 3} ${sc.thickness * 2}`}
                  strokeLinejoin="round"
                  pointerEvents="none"
                />
              </>
            )}

            {/* Open curve (in-progress): stroke only, no fill */}
            {path && !sc.closed && (
              <>
                <path
                  d={path}
                  fill="none"
                  stroke="transparent"
                  strokeWidth={sc.thickness * 4 + 1}
                  pointerEvents="stroke"
                  cursor={tool === 'edit' ? 'pointer' : 'default'}
                  onClick={(e) => {
                    if (tool !== 'edit') return;
                    e.preventDefault();
                    setActiveScotoma(sc.id);
                  }}
                />
                <path
                  d={path}
                  fill="none"
                  stroke={sc.color}
                  strokeWidth={sc.thickness}
                  strokeDasharray={`${sc.thickness * 3} ${sc.thickness * 2}`}
                  strokeLinejoin="round"
                  pointerEvents="none"
                />
              </>
            )}

            {/* Polyline fallback for <3 points (spline needs at least 3) */}
            {!path && sc.points.length === 2 && (
              <line
                x1={sc.points[0].x}
                y1={sc.points[0].y}
                x2={sc.points[1].x}
                y2={sc.points[1].y}
                stroke={sc.color}
                strokeWidth={sc.thickness}
                strokeDasharray={`${sc.thickness * 2} ${sc.thickness * 2}`}
                pointerEvents="none"
              />
            )}

            {/* Control points (rendered if active, or if in edit mode) */}
            {(isActive || tool === 'edit') &&
              sc.points.map((p: DegreePoint, idx: number) => (
                <ScotomaControlPoint
                  key={idx}
                  point={p}
                  color={sc.color}
                  isActive={isActive}
                  isEditMode={tool === 'edit'}
                  onMouseDown={(e) => {
                    if (tool !== 'edit') return;
                    if (e.shiftKey) {
                      e.preventDefault();
                      deleteScotomaPoint(sc.id, idx);
                      return;
                    }
                    e.preventDefault();
                    e.stopPropagation();
                    setActiveScotoma(sc.id);
                    setDragState({ scotomaId: sc.id, pointIndex: idx });
                  }}
                />
              ))}
          </g>
        );
      })}
    </g>
  );
}

interface ScotomaControlPointProps {
  point: DegreePoint;
  color: string;
  isActive: boolean;
  isEditMode: boolean;
  onMouseDown: (e: React.MouseEvent<SVGCircleElement>) => void;
}

function ScotomaControlPoint({ point, color, isActive, isEditMode, onMouseDown }: ScotomaControlPointProps) {
  const r = isEditMode ? 1.4 : 0.9;
  return (
    <circle
      cx={point.x}
      cy={point.y}
      r={r}
      fill="#fff"
      stroke={color}
      strokeWidth={isActive ? 0.6 : 0.3}
      cursor={isEditMode ? 'grab' : 'default'}
      pointerEvents={isEditMode ? 'all' : 'none'}
      onMouseDown={onMouseDown}
    />
  );
}
