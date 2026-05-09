import { useRef, useState, useCallback, useEffect } from 'react';
import { useAppStore } from '../store/useAppStore';
import { ImageLayer } from './ImageLayer';
import { TemplateLayer } from './TemplateLayer';
import { CalibrationLayer } from './CalibrationLayer';
import { IsopterLayer } from './IsopterLayer';
import { ScotomaLayer } from './ScotomaLayer';
import {
  VIEW_BOX_HALF_EXTENT,
  VIEW_BOX_STRING,
  screenToImagePixel,
  screenToSvg,
} from '../core/coordinates';
import { tStatic } from '../i18n';
import type { Tool } from '../store/types';

/**
 * The SVG stage. Hosts all layers in the right z-order:
 *   1. ImageLayer (back)
 *   2. TemplateLayer (concentric grid)
 *   3. IsopterLayer (splines + control points)
 *   4. CalibrationLayer (calibration markers + crosshair preview)
 *
 * Click semantics depend on the active tool:
 *   - calibrate: each click adds a calibration point (in image pixel coords)
 *   - trace: each click appends a control point to the active isopter (in degrees).
 *            If no active isopter, create one from the selected stimulus.
 *   - edit / pan: clicks fall through to layer-specific handlers (drag in IsopterLayer).
 */
export function CanvasStage() {
  const svgRef = useRef<SVGSVGElement>(null);
  const contentGroupRef = useRef<SVGGElement>(null);
  const imageGroupRef = useRef<SVGGElement>(null);

  const tool = useAppStore((s) => s.tool);
  const image = useAppStore((s) => s.image);
  const calibrationPoints = useAppStore((s) => s.calibrationPoints);
  const addCalibrationPoint = useAppStore((s) => s.addCalibrationPoint);
  const affineMatrix = useAppStore((s) => s.affineMatrix);

  const activeIsopterId = useAppStore((s) => s.activeIsopterId);
  const selectedStimulusId = useAppStore((s) => s.selectedStimulusId);
  const createIsopterFromPreset = useAppStore((s) => s.createIsopterFromPreset);
  const addPointToActiveIsopter = useAppStore((s) => s.addPointToActiveIsopter);
  const closeActiveIsopter = useAppStore((s) => s.closeActiveIsopter);

  const activeScotomaId = useAppStore((s) => s.activeScotomaId);
  const createScotomaFromPreset = useAppStore((s) => s.createScotomaFromPreset);
  const addPointToActiveScotoma = useAppStore((s) => s.addPointToActiveScotoma);
  const closeActiveScotoma = useAppStore((s) => s.closeActiveScotoma);

  // Check if the active isopter/scotoma is already closed
  const activeIsopterClosed = useAppStore(
    (s) => s.isopters.find((i) => i.id === s.activeIsopterId)?.closed ?? false
  );
  const activeScotomaClosed = useAppStore(
    (s) => s.scotomas.find((sc) => sc.id === s.activeScotomaId)?.closed ?? false
  );

  // Pan/zoom state. We adjust viewBox via CSS-style transforms applied to the root <g>.
  const [viewport, setViewport] = useState({ tx: 0, ty: 0, scale: 1 });
  const panState = useRef<{ active: boolean; startX: number; startY: number; tx0: number; ty0: number } | null>(null);

  // Hotkeys for tool switching + Enter to close active shape + Undo/Redo
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName?.match(/INPUT|TEXTAREA|SELECT/)) return;

      // Ctrl+Z / Ctrl+Shift+Z for Undo/Redo
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        const state = useAppStore.getState();
        if (e.shiftKey) {
          state.redo();
        } else {
          state.undo();
        }
        return;
      }
      // Ctrl+Y for Redo (Windows convention)
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        useAppStore.getState().redo();
        return;
      }

      // Enter closes the active isopter or scotoma
      if (e.key === 'Enter') {
        const state = useAppStore.getState();
        if (state.tool === 'trace' && state.activeIsopterId) {
          const iso = state.isopters.find((i) => i.id === state.activeIsopterId);
          if (iso && !iso.closed && iso.points.length >= 3) {
            state.closeActiveIsopter();
          }
          return;
        }
        if (state.tool === 'trace-scotoma' && state.activeScotomaId) {
          const sc = state.scotomas.find((s) => s.id === state.activeScotomaId);
          if (sc && !sc.closed && sc.points.length >= 3) {
            state.closeActiveScotoma();
          }
          return;
        }
        return;
      }

      const map: Record<string, Tool> = { v: 'pan', c: 'calibrate', t: 'trace', e: 'edit', s: 'trace-scotoma' };
      const t = map[e.key.toLowerCase()];
      if (t) useAppStore.getState().setTool(t);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const handleStageClick = useCallback(
    (evt: React.MouseEvent<SVGSVGElement>) => {
      // Ignore clicks that come from interactive layer elements (they call stopPropagation).
      if (evt.defaultPrevented) return;
      if (!svgRef.current) return;

      if (tool === 'calibrate') {
        if (!image || !imageGroupRef.current) return;
        if (calibrationPoints.length >= 4) return;
        const px = screenToImagePixel(imageGroupRef.current, evt);
        addCalibrationPoint(px);
        return;
      }

      if (tool === 'trace') {
        if (!affineMatrix) {
          alert(tStatic('banner.calibrateFirst'));
          return;
        }
        if (!contentGroupRef.current) return;
        // Convert through the pan/zoom group so zoom/pan offsets are accounted for.
        const deg = screenToSvg(contentGroupRef.current, evt);
        let id = activeIsopterId;
        // If active isopter is already closed, create a new one
        if (!id || activeIsopterClosed) {
          id = createIsopterFromPreset(selectedStimulusId);
        }
        if (!id) return;
        addPointToActiveIsopter(deg);
        return;
      }

      if (tool === 'trace-scotoma') {
        if (!affineMatrix) {
          alert(tStatic('banner.calibrateFirst'));
          return;
        }
        if (!contentGroupRef.current) return;
        const deg = screenToSvg(contentGroupRef.current, evt);
        let id = activeScotomaId;
        // If active scotoma is already closed, create a new one
        if (!id || activeScotomaClosed) {
          id = createScotomaFromPreset(selectedStimulusId);
        }
        if (!id) return;
        addPointToActiveScotoma(deg);
        return;
      }
      // pan/edit: nothing to do at stage level.
    },
    [
      tool,
      image,
      calibrationPoints.length,
      addCalibrationPoint,
      affineMatrix,
      activeIsopterId,
      activeIsopterClosed,
      selectedStimulusId,
      createIsopterFromPreset,
      addPointToActiveIsopter,
      activeScotomaId,
      activeScotomaClosed,
      createScotomaFromPreset,
      addPointToActiveScotoma,
    ]
  );

  // Double-click closes the active isopter or scotoma
  const handleStageDoubleClick = useCallback(
    (evt: React.MouseEvent<SVGSVGElement>) => {
      if (evt.defaultPrevented) return;
      if (tool === 'trace' && activeIsopterId && !activeIsopterClosed) {
        const iso = useAppStore.getState().isopters.find((i) => i.id === activeIsopterId);
        if (iso && iso.points.length >= 3) {
          closeActiveIsopter();
        }
        return;
      }
      if (tool === 'trace-scotoma' && activeScotomaId && !activeScotomaClosed) {
        const sc = useAppStore.getState().scotomas.find((s) => s.id === activeScotomaId);
        if (sc && sc.points.length >= 3) {
          closeActiveScotoma();
        }
        return;
      }
    },
    [tool, activeIsopterId, activeIsopterClosed, closeActiveIsopter, activeScotomaId, activeScotomaClosed, closeActiveScotoma]
  );

  // Pan with middle mouse OR with left mouse when tool === 'pan'.
  const onMouseDown = (e: React.MouseEvent) => {
    if (e.button === 1 || (e.button === 0 && tool === 'pan')) {
      panState.current = {
        active: true,
        startX: e.clientX,
        startY: e.clientY,
        tx0: viewport.tx,
        ty0: viewport.ty,
      };
      e.preventDefault();
    }
  };

  const onMouseMove = (e: React.MouseEvent) => {
    if (!panState.current?.active) return;
    const dx = e.clientX - panState.current.startX;
    const dy = e.clientY - panState.current.startY;
    setViewport((v) => ({ ...v, tx: panState.current!.tx0 + dx / v.scale, ty: panState.current!.ty0 + dy / v.scale }));
  };

  const onMouseUp = () => {
    panState.current = null;
  };

  const onWheel = (e: React.WheelEvent) => {
    e.preventDefault();

    // Ctrl/Meta + wheel (or pinch gesture) → zoom at cursor position
    if (e.ctrlKey || e.metaKey) {
      const factor = e.deltaY < 0 ? 1.05 : 1 / 1.05;

      // Get cursor position in SVG degree-space via contentGroup
      let cursorX = 0;
      let cursorY = 0;
      if (contentGroupRef.current) {
        const svg = svgRef.current;
        if (svg) {
          const pt = svg.createSVGPoint();
          pt.x = e.clientX;
          pt.y = e.clientY;
          const ctm = contentGroupRef.current.getScreenCTM();
          if (ctm) {
            const svgPt = pt.matrixTransform(ctm.inverse());
            cursorX = svgPt.x;
            cursorY = svgPt.y;
          }
        }
      }

      setViewport((v) => {
        const newScale = Math.max(0.2, Math.min(8, v.scale * factor));
        const ratio = v.scale / newScale;
        // Adjust translation so the cursor position stays fixed on screen
        const newTx = ratio * (cursorX + v.tx) - cursorX;
        const newTy = ratio * (cursorY + v.ty) - cursorY;
        return { tx: newTx, ty: newTy, scale: newScale };
      });
      return;
    }

    // Shift + wheel → horizontal pan
    // Plain wheel → vertical pan (deltaY) + horizontal pan (deltaX, e.g. trackpad)
    setViewport((v) => {
      const panSpeed = 1 / v.scale;
      if (e.shiftKey) {
        return { ...v, tx: v.tx - e.deltaY * panSpeed };
      }
      return {
        ...v,
        tx: v.tx - e.deltaX * panSpeed,
        ty: v.ty - e.deltaY * panSpeed,
      };
    });
  };

  const stageClass = `stage-svg ${tool === 'pan' ? 'stage-svg--pan' : ''}`;

  return (
    <svg
      ref={svgRef}
      className={stageClass}
      viewBox={VIEW_BOX_STRING}
      preserveAspectRatio="xMidYMid meet"
      onClick={handleStageClick}
      onDoubleClick={handleStageDoubleClick}
      onMouseDown={onMouseDown}
      onMouseMove={onMouseMove}
      onMouseUp={onMouseUp}
      onMouseLeave={onMouseUp}
      onWheel={onWheel}
    >
      {/* Outer pan/zoom group. Note: SVG transform uses scale around origin; we translate first. */}
      <g
        ref={contentGroupRef}
        transform={`scale(${viewport.scale}) translate(${viewport.tx} ${viewport.ty})`}
      >
        {/* Bounding box for hit-testing/background. Transparent to allow clicks to pass to stage. */}
        <rect
          x={-VIEW_BOX_HALF_EXTENT}
          y={-VIEW_BOX_HALF_EXTENT}
          width={2 * VIEW_BOX_HALF_EXTENT}
          height={2 * VIEW_BOX_HALF_EXTENT}
          fill="transparent"
          pointerEvents="all"
        />
        <ImageLayer ref={imageGroupRef} />
        <TemplateLayer />
        <IsopterLayer />
        <ScotomaLayer />
        <CalibrationLayer />
      </g>
    </svg>
  );
}
