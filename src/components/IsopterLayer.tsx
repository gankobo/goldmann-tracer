import { useState, useRef, useCallback } from 'react';
import { useAppStore } from '../store/useAppStore';
import { catmullRomClosedPath, catmullRomOpenPath } from '../core/spline';
import { screenToSvg } from '../core/coordinates';
import type { DegreePoint } from '../store/types';

/**
 * Renders all isopters as Catmull-Rom splines through control points in click order.
 *
 * Closed isopters render as closed loops; open (in-progress) isopters render as
 * open curves from first to last point.
 *
 * Edit-mode interactions (when tool === 'edit'):
 *   - Drag a control point to move it.
 *   - Shift+click a control point to delete it.
 *   - Click an isopter to make it active (then click on its row in sidebar to rename, etc.).
 *
 * Trace-mode: control points of the active isopter are shown but not draggable
 * (clicks pass through to the stage to add new points).
 */
export function IsopterLayer() {
  const tool = useAppStore((s) => s.tool);
  const isopters = useAppStore((s) => s.isopters);
  const activeIsopterId = useAppStore((s) => s.activeIsopterId);
  const setActiveIsopter = useAppStore((s) => s.setActiveIsopter);
  const movePoint = useAppStore((s) => s.movePoint);
  const deletePoint = useAppStore((s) => s.deletePoint);
  const beginTransaction = useAppStore((s) => s.beginTransaction);
  const commitTransaction = useAppStore((s) => s.commitTransaction);

  const [dragState, setDragState] = useState<{ isopterId: string; pointIndex: number } | null>(null);
  const groupRef = useRef<SVGGElement>(null);

  const onMouseMove = useCallback(
    (e: React.MouseEvent<SVGGElement>) => {
      if (!dragState || !groupRef.current) return;
      // Use groupRef (inside the pan/zoom group) so zoom/pan offsets are accounted for.
      const deg = screenToSvg(groupRef.current, e);
      movePoint(dragState.isopterId, dragState.pointIndex, deg);
    },
    [dragState, movePoint]
  );

  const onMouseUp = useCallback(() => {
    if (dragState) {
      commitTransaction();
    }
    setDragState(null);
  }, [dragState, commitTransaction]);

  return (
    <g ref={groupRef} onMouseMove={onMouseMove} onMouseUp={onMouseUp} onMouseLeave={onMouseUp}>
      {isopters.map((iso) => {
        if (!iso.visible) return null;

        const path = iso.closed
          ? catmullRomClosedPath(iso.points)
          : catmullRomOpenPath(iso.points);
        const isActive = iso.id === activeIsopterId;

        return (
          <g key={iso.id}>
            {/* The spline curve. Draw a wide invisible stroke first for hit-testing. */}
            {path && (
              <>
                <path
                  d={path}
                  fill="none"
                  stroke="transparent"
                  strokeWidth={iso.thickness * 4 + 1}
                  pointerEvents="stroke"
                  cursor={tool === 'edit' ? 'pointer' : 'default'}
                  onClick={(e) => {
                    if (tool !== 'edit') return;
                    e.preventDefault();
                    setActiveIsopter(iso.id);
                  }}
                />
                <path
                  d={path}
                  fill="none"
                  stroke={iso.color}
                  strokeWidth={iso.thickness}
                  strokeDasharray={iso.dashed ? `${iso.thickness * 3} ${iso.thickness * 2}` : undefined}
                  strokeLinejoin="round"
                  pointerEvents="none"
                />
              </>
            )}

            {/* Polyline fallback for <3 points (spline needs at least 3) */}
            {!path && iso.points.length === 2 && (
              <line
                x1={iso.points[0].x}
                y1={iso.points[0].y}
                x2={iso.points[1].x}
                y2={iso.points[1].y}
                stroke={iso.color}
                strokeWidth={iso.thickness}
                strokeDasharray={`${iso.thickness * 2} ${iso.thickness * 2}`}
                pointerEvents="none"
              />
            )}

            {/* Control points (rendered if active, or if in edit mode) */}
            {(isActive || tool === 'edit') &&
              iso.points.map((p: DegreePoint, idx: number) => (
                <ControlPoint
                  key={idx}
                  point={p}
                  color={iso.color}
                  isActive={isActive}
                  isEditMode={tool === 'edit'}
                  onMouseDown={(e) => {
                    if (tool !== 'edit') return;
                    if (e.shiftKey) {
                      e.preventDefault();
                      deletePoint(iso.id, idx);
                      return;
                    }
                    e.preventDefault();
                    e.stopPropagation();
                    setActiveIsopter(iso.id);
                    beginTransaction();
                    setDragState({ isopterId: iso.id, pointIndex: idx });
                  }}
                />
              ))}
          </g>
        );
      })}
    </g>
  );
}

interface ControlPointProps {
  point: DegreePoint;
  color: string;
  isActive: boolean;
  isEditMode: boolean;
  onMouseDown: (e: React.MouseEvent<SVGCircleElement>) => void;
}

function ControlPoint({ point, color, isActive, isEditMode, onMouseDown }: ControlPointProps) {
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
