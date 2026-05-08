# CLAUDE.md

This file provides guidance to Claude Code when working in this repository.

## Project overview

Goldmann visual field tracer — a local React/TypeScript SPA that loads exported Goldmann perimetry images and lets the user trace isopters with semi-automatic registration and Catmull-Rom spline interpolation.

This is a Phase 1 MVP. The core data flow and architecture are settled; future work is feature-additive.

## Commands

```bash
npm install          # install dependencies (run once)
npm run dev          # Vite dev server, http://localhost:5173
npm run build        # production build → dist/
npm run preview      # preview built artifacts
npm run typecheck    # tsc --noEmit
```

There are no tests yet. When adding tests, prefer Vitest (already compatible with Vite).

## Architecture invariants

These constraints exist for clinical-correctness reasons. Please respect them when modifying code.

### 1. Degree coordinates are canonical

All isopter control points, calibration points, and geometric data are stored in **visual field degrees** (origin at fixation point), never in image pixels.

- The `affineMatrix` in the store maps **image pixels → degrees**.
- The inverse maps degrees → image pixels for display.
- When the user clicks the SVG, the click is converted from screen coords → SVG coords → (with inverse affine) → degree coords before being stored.

If you ever feel tempted to store something in pixels for convenience, don't. Re-calibration would invalidate it.

### 2. SVG y-down convention applies to degree coords too

Internally, `y > 0` means inferior (downward) visual field. This matches SVG and avoids per-component flipping.

Only when displaying ophthalmology labels (Superior/Inferior/Nasal/Temporal) do we adjust for OD/OS handedness. Math/geometry should not need to know about eye laterality.

### 3. Isopter point ordering follows click order, user closes explicitly

Control points are stored in click order (not angle-sorted). The spline is drawn through points in the order they were clicked. Each isopter/scotoma has a `closed: boolean` flag:

- `closed: false` — the shape is still being drawn. An open Catmull-Rom curve is rendered (no loop).
- `closed: true` — the user has explicitly finished the shape. A closed-loop spline is rendered.

Users close a shape via: **double-click**, **Enter key**, or the **"完了" button** in the banner/editor. Once closed, clicking in trace mode auto-creates a new shape. A closed shape can be reopened via the editor panel's "Reopen" button.

### 4. Spline is Catmull-Rom (centripetal, α=0.5), closed or open

See `src/core/spline.ts`. Four functions are exported:

- `catmullRomClosedPath(points)` — returns SVG path string `"M ... C ... Z"` (closed loop)
- `sampleCatmullRomClosed(points, samplesPerSegment)` — returns dense polyline (closed loop)
- `catmullRomOpenPath(points)` — returns SVG path string `"M ... C ..."` (open, clamped endpoints)
- `sampleCatmullRomOpen(points, samplesPerSegment)` — returns dense polyline (open)

If you change the spline algorithm, keep all four functions in sync.

### 5. Stimulus presets define identity AND defaults

`src/data/stimulusPresets.ts` is the single source of truth for: stimulus label (e.g., "I/4e"), default color, default thickness, and the order shown in the legend.

When the user creates an isopter from a preset, the preset values are *copied* into the isopter — subsequent edits to the isopter don't mutate the preset. Conversely, editing the preset doesn't retroactively change existing isopters.

## State management

We use Zustand with a single store (`src/store/useAppStore.ts`). The store is small enough that splitting into slices is unnecessary at this scale. If it grows past ~500 lines, split by concern (image, calibration, isopters, ui).

## Common pitfalls

- **Forgetting to convert click coordinates.** When you add a new click handler in any layer, route through `screenToDegrees(event)` (in `coordinates.ts`).
- **Touching pixel transforms in the IsopterLayer.** Isopters live in degree-space SVG. Only the `ImageLayer` applies the pixel→degree affine.
- **Mutating preset objects.** They are shared. Always spread when copying.
- **Y-axis confusion in label code.** Use `signedY` helpers in `geometry.ts` if you need to express "this point is in the superior field."

## File creation conventions

- One React component per file.
- Component file name = exported component name (PascalCase).
- Pure functions go in `core/` or `utils/`; React hooks live alongside the component or in `src/hooks/` if shared.
- TypeScript: `interface` for object shapes that may be extended (component props, data records); `type` for unions, mapped types, function signatures.

## Future work signals

If the user mentions:

- "scotoma" / "暗点" — see Phase 2 task. Add a new layer + a `Scotoma` data type. Don't repurpose `Isopter` (different rendering: filled with hatch, may not be a closed loop).
- "blind spot" / "盲点" — pre-templated ellipse, position depends on OD/OS.
- "compare visits" / "経時変化" — needs JSON loader to merge multiple datasets onto one stage with date-coded coloring.
- "area" / "面積" — use `sampleCatmullRomClosed` + shoelace formula.
- "automatic alignment" — OpenCV.js + Hough circle detection. Big addition; consider a separate worker.
