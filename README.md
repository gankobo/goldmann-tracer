# Goldmann Visual Field Tracer

Goldmann Visual Field Tracer is a local, client-side web app for tracing isopters and scotomas from scanned or exported Goldmann visual field images.

The app is intended for research, education, and record digitization workflows. It is not intended to diagnose disease, determine treatment, or replace review by a qualified eye-care professional.

## Key Features

- Load Goldmann visual field images in the browser.
- Calibrate the image to visual-field degree coordinates using four reference points.
- Trace isopters by stimulus condition.
- Trace scotomas as hatched regions.
- Edit control points, colors, line width, visibility, and open/closed status.
- Export the work as JSON, PNG, or PDF.
- Run as a static web app with no server upload required.

## Privacy

Goldmann Visual Field Tracer runs entirely in the browser. Images and JSON files are processed locally and are not uploaded by this app.

Users are still responsible for their own environment. If using clinical data, remove or avoid patient-identifying information unless your institution has approved the workflow.

See [Privacy](docs/PRIVACY.md) for the release policy.

## Disclaimer

This software is provided for research and educational use only. It is not a medical device and must not be used as the sole basis for diagnosis, treatment, eligibility decisions, or clinical management.

See [Disclaimer](docs/DISCLAIMER.md) for details.

## Quick Start

```bash
npm install
npm run dev
```

Open `http://localhost:5173` in a browser.

## Build

```bash
npm run typecheck
npm run build
npm run preview
```

The production build is written to `dist/`. Because Vite is configured with `base: './'`, the built app can be hosted under a GitHub Pages subpath or opened from simple static hosting.

## Basic Workflow

1. Open an image with `Open Image`.
2. Select `Calibrate`.
3. Click the four reference points in this order:
   - Top: superior 70 degrees
   - Right: 90 degrees
   - Bottom: inferior 70 degrees
   - Left: 90 degrees
4. Select a stimulus such as `I/4e`.
5. Use `Trace` to click isopter control points.
6. Double-click, press `Enter`, or click `Close` to finish the shape.
7. Use `Scotoma` to trace scotomas.
8. Use `Edit` to drag points or Shift-click points to delete them.
9. Export as JSON, PNG, or PDF.

## Keyboard Shortcuts

- `V`: Pan
- `C`: Calibrate
- `T`: Trace isopter
- `S`: Trace scotoma
- `E`: Edit
- `Enter`: Close the active open isopter or scotoma

## Release Options

Recommended no-cost release channels:

- GitHub Pages for a hosted browser version.
- GitHub Releases with a ZIP of `dist/` for offline use.
- Optional PWA installation from supported browsers.

The app does not require a backend. Avoid adding a server-side upload workflow unless privacy, security, and regulatory requirements have been reviewed.

## Architecture Notes

- Canonical geometry is stored in visual-field degree coordinates, not image pixels.
- The affine matrix maps image pixels to degree coordinates.
- SVG uses a y-down convention: superior is negative `y`, inferior is positive `y`.
- OD/OS laterality affects clinical labels only; core geometry remains laterality-independent.
- Isopters and scotomas are separate data types because their rendering and clinical meaning differ.
- Splines are centripetal Catmull-Rom curves.

## License

MIT. See [LICENSE](LICENSE).
