import { useState, useRef, useCallback, useMemo } from 'react';
import { useAppStore } from '../store/useAppStore';
import { catmullRomClosedPath, catmullRomOpenPath } from '../core/spline';
import { screenToSvg, VIEW_BOX_HALF_EXTENT } from '../core/coordinates';
import { computeClosedHatchSegments } from '../core/hatching';
import { getScotomaAppearance } from '../core/scotomaAppearance';
import { isScotomaClearanceIsopter } from '../core/scotomaMasking';
import type { DegreePoint } from '../store/types';

/**
 * Renders all scotomas as filled regions with level-specific texture and dashed borders.
 *
 * Later-created closed scotomas visually overwrite earlier scotomas by masking
 * the earlier fill, texture, and border inside the later scotoma region.
 */
export function ScotomaLayer() {
  const tool = useAppStore((s) => s.tool);
  const scotomas = useAppStore((s) => s.scotomas);
  const isopters = useAppStore((s) => s.isopters);
  const activeScotomaId = useAppStore((s) => s.activeScotomaId);
  const setActiveScotoma = useAppStore((s) => s.setActiveScotoma);
  const moveScotomaPoint = useAppStore((s) => s.moveScotomaPoint);
  const deleteScotomaPoint = useAppStore((s) => s.deleteScotomaPoint);
  const beginTransaction = useAppStore((s) => s.beginTransaction);
  const commitTransaction = useAppStore((s) => s.commitTransaction);

  const [dragState, setDragState] = useState<{ scotomaId: string; pointIndex: number } | null>(null);
  const groupRef = useRef<SVGGElement>(null);
  const visibleScotomas = useMemo(
    () => scotomas.filter((sc) => sc.visible).sort((a, b) => a.createdAt - b.createdAt),
    [scotomas]
  );

  const clearancePathsByScotomaId = useMemo(() => {
    const map = new Map<string, string[]>();
    const visibleIsopters = isopters.filter((iso) => iso.visible);
    for (const sc of visibleScotomas) {
      const paths = visibleIsopters
        .filter((iso) => isScotomaClearanceIsopter(sc, iso))
        .map((iso) => catmullRomClosedPath(iso.points))
        .filter(Boolean);
      if (paths.length > 0) map.set(sc.id, paths);
    }
    return map;
  }, [isopters, visibleScotomas]);

  const overwritePathsByScotomaId = useMemo(() => {
    const map = new Map<string, string[]>();
    for (let i = 0; i < visibleScotomas.length; i++) {
      const sc = visibleScotomas[i];
      const paths = visibleScotomas
        .slice(i + 1)
        .filter((later) => later.closed && later.points.length >= 3)
        .map((later) => catmullRomClosedPath(later.points))
        .filter(Boolean);
      if (paths.length > 0) map.set(sc.id, paths);
    }
    return map;
  }, [visibleScotomas]);

  const onMouseMove = useCallback(
    (e: React.MouseEvent<SVGGElement>) => {
      if (!dragState || !groupRef.current) return;
      const deg = screenToSvg(groupRef.current, e);
      moveScotomaPoint(dragState.scotomaId, dragState.pointIndex, deg);
    },
    [dragState, moveScotomaPoint]
  );

  const onMouseUp = useCallback(() => {
    if (dragState) {
      commitTransaction();
    }
    setDragState(null);
  }, [dragState, commitTransaction]);

  return (
    <g ref={groupRef} onMouseMove={onMouseMove} onMouseUp={onMouseUp} onMouseLeave={onMouseUp}>
      <defs>
        {visibleScotomas.map((sc) => {
          const clearancePaths = clearancePathsByScotomaId.get(sc.id) ?? [];
          const overwritePaths = overwritePathsByScotomaId.get(sc.id) ?? [];
          const fillHolePaths = [...clearancePaths, ...overwritePaths];

          return (
            <g key={`defs-${sc.id}`}>
              {sc.closed && fillHolePaths.length > 0 && (
                <ScotomaMask id={`scotoma-fill-mask-${sc.id}`} holePaths={fillHolePaths} />
              )}
              {sc.closed && overwritePaths.length > 0 && (
                <ScotomaMask id={`scotoma-overwrite-mask-${sc.id}`} holePaths={overwritePaths} />
              )}
            </g>
          );
        })}
      </defs>

      {visibleScotomas.map((sc) => {
        const closedPath = sc.closed ? catmullRomClosedPath(sc.points) : '';
        const openPath = !sc.closed ? catmullRomOpenPath(sc.points) : '';
        const path = closedPath || openPath;
        const isActive = sc.id === activeScotomaId;
        const fillHoleCount =
          (clearancePathsByScotomaId.get(sc.id) ?? []).length + (overwritePathsByScotomaId.get(sc.id) ?? []).length;
        const fillMaskAttr = sc.closed && fillHoleCount > 0 ? `url(#scotoma-fill-mask-${sc.id})` : undefined;
        const overwriteMaskAttr =
          sc.closed && (overwritePathsByScotomaId.get(sc.id) ?? []).length > 0
            ? `url(#scotoma-overwrite-mask-${sc.id})`
            : undefined;
        const appearance = getScotomaAppearance(sc.stimulusId);

        return (
          <g key={sc.id}>
            {path && sc.closed && (
              <>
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
                <g mask={fillMaskAttr}>
                  <path d={path} fill={sc.color} fillOpacity={appearance.fillOpacity} stroke="none" pointerEvents="none" />
                  {appearance.hatchFamilies.flatMap((family, familyIndex) =>
                    computeClosedHatchSegments(sc.points, family.spacing, 16, family.direction).map((segment, index) => (
                      <line
                        key={`${familyIndex}-${index}`}
                        x1={segment.x1}
                        y1={segment.y1}
                        x2={segment.x2}
                        y2={segment.y2}
                        stroke={sc.color}
                        strokeWidth={family.strokeWidth}
                        strokeOpacity={family.opacity}
                        strokeDasharray={family.dashArray}
                        pointerEvents="none"
                      />
                    ))
                  )}
                </g>
                <path
                  d={path}
                  fill="none"
                  stroke={sc.color}
                  strokeWidth={sc.thickness}
                  strokeDasharray={`${sc.thickness * 3} ${sc.thickness * 2}`}
                  strokeLinejoin="round"
                  mask={overwriteMaskAttr}
                  pointerEvents="none"
                />
              </>
            )}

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
                    beginTransaction();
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

function ScotomaMask({ id, holePaths }: { id: string; holePaths: string[] }) {
  return (
    <mask
      id={id}
      maskUnits="userSpaceOnUse"
      maskContentUnits="userSpaceOnUse"
      x={-VIEW_BOX_HALF_EXTENT}
      y={-VIEW_BOX_HALF_EXTENT}
      width={2 * VIEW_BOX_HALF_EXTENT}
      height={2 * VIEW_BOX_HALF_EXTENT}
    >
      <rect
        x={-VIEW_BOX_HALF_EXTENT}
        y={-VIEW_BOX_HALF_EXTENT}
        width={2 * VIEW_BOX_HALF_EXTENT}
        height={2 * VIEW_BOX_HALF_EXTENT}
        fill="white"
      />
      {holePaths.map((hp, index) => (
        <path key={index} d={hp} fill="black" />
      ))}
    </mask>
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
