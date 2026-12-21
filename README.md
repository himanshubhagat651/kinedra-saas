# KineDra SaaS

Interactive SaaS landing page and live feature showcase for [**KineDra**](https://kinedra.vercel.app/) — an animation studio uniting 2D frame-by-frame raster, pixel art, 2D vector & 2-bone IK rigging, motion graphics, `three.js` 3D viewports, and animated 2D cameras on one unified timeline.

- **Live SaaS Website:** https://kinedra-saas.antideploy.app
- **KineDra Web Studio App:** https://kinedra.vercel.app/

## Features Showcased

- **Interactive Hero Studio Preview (`src/simulators/heroStage.ts`):** Switch across all six animation modes, sketch directly on the canvas, toggle multi-frame onion skinning, adjust playback between `1–60 FPS`, and scrub synced `Ink Cel` (`On 2s`), `Hero Rig` (`IK`), and `Voice.wav` tracks.
- **Six Animation Engines (`src/simulators/modeLab.ts`):**
  - **2D Raster:** Real-time stroke smoothing (`0–10`), Pen/Pencil/Marker nibs, scanline flood fill, and deformable soft-mesh Puppet Warp pins.
  - **Pixel Art:** Snap-to-grid painting (`8px` / `16px` / `20px` / `32px`), grid flood fill, and crisp nearest-neighbor rendering.
  - **2D Vector & IK:** `Vector Pen (P)`, Rectangle/Ellipse/Rig Bone shapes, Shape Morphing, and interactive 2-Bone Inverse Kinematics with Flip Bend.
  - **Motion Graphics:** Click-to-place `Text Tool (T)`, `14–120px` typography sizing, color controls, and optional rounded title cards.
  - **3D Viewport:** Built-in primitives (`Torus`, `Cube`, `Sphere`, `Cone`), `.glb` / `.gltf` support, wireframe and floor grid toggles, key light adjustments, and orbit/pan navigation.
  - **2D Camera:** Animated `Pan (X/Y)`, `Zoom (Scale)`, `Tilt (Rot Z)`, procedural `Camera Shake (0–24px)`, and `CAM` viewfinder guides.
- **Drawing & Symmetry Workbench (`src/simulators/symmetryLab.ts`):** Interactive `Mirror: Off`, `Mirror X`, `Mirror Y`, and `Mirror XY` drawing pad alongside the complete keyboard shortcut reference (`B`, `E`, `G`, `I`, `L`, `V`, `P`, `T`, `Ctrl+Z / Ctrl+Y`, `Space / ← →`).
- **Bezier Curves, Onion Skinning & Audio Lip-Sync (`src/simulators/curvesAndTimeline.ts`):** Draggable cubic-bezier curve handles (`Linear`, `Ease In`, `Ease Out`, `Ease In/Out`, `Stepped (Hold)`, `Custom Bezier`), `.mp3` / `.wav` / `.ogg` / `.m4a` audio waveform scrubbing, `0–4` frame before/after onion skin ranges, parent–child rigs, blend modes, and layer filters.
- **Workflow, Exports & Cross-Platform Overview:** Interactive canvas aspect presets (`960×540`, `1920×1080`, `1080×1080`, `1080×1920`), `16+` swatch palettes (`.hex` / `.gpl`), persistent Light/Dark themes, `?` shortcuts modal, exports (`.kinedra.json`, `PNG`, `ZIP`, `GIF`, `WebM`, `HTML`), and desktop targets (`Windows Setup 0.1.0.exe` / `KineDra-Portable.exe`, `KineDra-macOS-DMG`).

## Tech Stack

- **Language:** TypeScript (`^5.7.2`, strict mode)
- **Bundler:** Vite (`^6.0.3`)
- **UI & Graphics:** Vanilla TypeScript, HTML5 2D Canvas, SVG, and CSS custom property tokens

## Getting Started

```bash
git clone https://github.com/himanshubhagat651/kinedra-saas.git
cd kinedra-saas
npm install
npm run dev
```

### Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the local Vite development server |
| `npm run build` | Build the production bundle into `dist/` |
| `npm run preview` | Preview the production `dist/` bundle locally |
| `npx tsc --noEmit` | Run strict TypeScript type-checking |

## Project Structure

```text
.
├── index.html                        # Entry document, Google Fonts & theme pre-init
├── src/
│   ├── main.ts                       # Page layout, theme/shortcut modals & UI bindings
│   ├── data/
│   │   └── kinedraData.ts            # Mode specs, shortcuts, presets, exports & FAQs
│   ├── simulators/
│   │   ├── heroStage.ts              # Interactive hero stage & synced timeline tracks
│   │   ├── modeLab.ts                # Six interactive mode canvas sandboxes
│   │   ├── symmetryLab.ts            # Live symmetry / mirror drawing pad
│   │   └── curvesAndTimeline.ts      # Bezier graph editor, audio scrub & onion skin
│   └── styles/
│       ├── tokens.css                # Light/dark palettes & typography variables
│       ├── motion.css                # Kinetic backdrop marquee & animation rules
│       └── layout.css                # Responsive studio shell & section layout
├── .antideploy.json                  # Antideploy application configuration
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## Deployment

The production static build (`dist/`) is deployed on [Antideploy](https://kinedra-saas.antideploy.app) using the application ID recorded in `.antideploy.json` (credentials stay outside the repository).

## License

Licensed under the [MIT License](LICENSE).
