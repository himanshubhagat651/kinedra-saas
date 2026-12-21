export type ModeId = 'raster' | 'pixel' | 'vector' | 'motion' | 'threeD' | 'camera';

export interface ModeSpec {
  id: ModeId;
  tabLabel: string;
  color: string;
  title: string;
  summary: string;
  specs: Array<{ label: string; value: string }>;
  hint: string;
}

export const KINEDRA_APP_URL = 'https://kinedra.vercel.app/';

export function brandLogoSvg(size = 24): string {
  return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" fill="none" aria-hidden="true">
    <rect width="64" height="64" rx="12" fill="#18181A"/>
    <rect x="3" y="3" width="58" height="58" rx="9" stroke="#38383D" stroke-width="2"/>
    <rect x="16" y="14" width="7" height="36" fill="#E4E4E7"/>
    <polygon points="27,30 43,14 50,14 34,30" fill="#E4E4E7"/>
    <polygon points="27,34 34,34 50,50 43,50" fill="#A1A1AA"/>
    <polygon points="26,32 30,28 34,32 30,36" fill="#EF4444"/>
  </svg>`;
}

export const MODES: ModeSpec[] = [
  {
    id: 'raster',
    tabLabel: '2D Raster',
    color: '#f43f5e',
    title: 'Frame-by-Frame 2D Raster & Puppet Warp',
    summary:
      'Draw expressively with pressure-sensitive stylus or mouse input, live stroke stabilization, three distinct nib physics, scanline flood fills, and deformable soft-mesh Puppet Warp pins.',
    specs: [
      { label: 'Stabilizer', value: 'Smooth 0–10 real-time damping' },
      { label: 'Nib Presets', value: 'Pen, Pencil, Marker' },
      { label: 'Fill Engine', value: 'Scanline flood fill (tolerance-aware)' },
      { label: 'Deformation', value: 'Soft-mesh Puppet Warp pins' },
    ],
    hint: 'Draw on the canvas below — adjust Smooth (0–10), switch nibs, or toggle Puppet Warp pins and drag them.',
  },
  {
    id: 'pixel',
    tabLabel: 'Pixel Art',
    color: '#10b981',
    title: 'Crisp Snap-to-Grid Pixel Painting',
    summary:
      'Switch cleanly to pixel-exact animation on the exact same timeline. Snap strokes to custom pixel grids, flood-fill regions instantaneously, and keep nearest-neighbor sharpness in every export.',
    specs: [
      { label: 'Grid Presets', value: '8px, 16px, 20px, 32px toggleable' },
      { label: 'Fill Tool', value: 'Grid-aware pixel flood fill' },
      { label: 'Rendering', value: 'Crisp nearest-neighbor compositing' },
      { label: 'Selection', value: 'Lasso snap-move & delete per cell' },
    ],
    hint: 'Paint cells directly on the grid below or change grid density between 8px, 16px, 20px, and 32px.',
  },
  {
    id: 'vector',
    tabLabel: '2D Vector & IK',
    color: '#06b6d4',
    title: 'Vector Paths, Shape Morphing & 2-Bone IK',
    summary:
      'Plot open or closed Bezier paths with Vector Pen (P), block out Rectangle, Ellipse, and Rig Bone shapes with live rubber-band previews, morph between shape keyframes, and pose 2-Bone IK limbs.',
    specs: [
      { label: 'Drawing Tools', value: 'Vector Pen (P), Rectangle, Ellipse, Rig Bone' },
      { label: 'Shape Editing', value: 'Live rubber-band preview; per-shape color/size/delete' },
      { label: 'Interpolation', value: 'Shape Morphing (+ Morph Key)' },
      { label: 'Character Rigging', value: '2-Bone IK limbs + Flip Bend' },
    ],
    hint: 'Drag the red IK wrist handle on the canvas, toggle Flip Bend, or scrub Morph Key interpolation.',
  },
  {
    id: 'motion',
    tabLabel: 'Motion Graphics',
    color: '#f59e0b',
    title: 'Kinetic Typography & Title Cards',
    summary:
      'Click anywhere on stage with the Text Tool (T) to place editable titles sized from 14px to 120px, style text color and optional rounded card fills, then keyframe transforms on the Bezier graph.',
    specs: [
      { label: 'Placement', value: 'Click-to-place Text Tool (T)' },
      { label: 'Typography Scale', value: '14px – 120px live sizing' },
      { label: 'Backdrop', value: 'Transparent or rounded title card fill' },
      { label: 'Animation', value: 'Keyframed position, scale, rotation, alpha' },
    ],
    hint: 'Edit the title text, font size (14–120px), text color, and rounded title card fill live below.',
  },
  {
    id: 'threeD',
    tabLabel: '3D Viewport',
    color: '#3b82f6',
    title: 'Integrated three.js 3D Staging & .GLB Import',
    summary:
      'Combine real 3D geometry directly beneath or above 2D cels. Orbit built-in primitives or import .glb / .gltf models with adjustable key lighting, floor grids, and wireframe overlays.',
    specs: [
      { label: 'Built-in Meshes', value: 'Torus, Cube, Sphere, Cone' },
      { label: 'Model Import', value: '.glb / .gltf binary & JSON assets' },
      { label: 'Viewport Aids', value: 'Wireframe toggle & 3D Floor Grid' },
      { label: 'Lighting & Nav', value: 'Key light intensity/color + Orbit / Shift+Drag' },
    ],
    hint: 'Drag to orbit the 3D primitive (Shift+Drag to pan), toggle Wireframe & Floor Grid, or adjust Key Light.',
  },
  {
    id: 'camera',
    tabLabel: '2D Camera',
    color: '#ef4444',
    title: 'Animated 2D Camera & Procedural Shake',
    summary:
      'Direct every layer through one virtual lens. Animate Pan (X/Y), Zoom (Scale), and Tilt (Rot Z) across keyframes, dial in procedural Camera Shake (0–24px), and frame shots with CAM viewfinder guides.',
    specs: [
      { label: 'Transforms', value: 'Pan (X/Y), Zoom (Scale), Tilt (Rot Z)' },
      { label: 'Procedural Motion', value: 'Camera Shake (0–24px amplitude)' },
      { label: 'Framing', value: 'Live CAM rule-of-thirds viewfinder guides' },
      { label: 'Compositing', value: 'Unified across all 2D, pixel, vector & 3D layers' },
    ],
    hint: 'Drag Pan X/Y, Scale, Rot Z, or Shake (0–24px) to test live framing inside the CAM viewfinder guides.',
  },
];

export const TOOL_SHORTCUTS = [
  { key: 'B', tool: 'Brush', detail: 'Live size-accurate cursor ring, pressure width, Smooth 0–10 stabilizer' },
  { key: 'E', tool: 'Eraser', detail: 'Works across 2D Raster strokes and Pixel Art cells' },
  { key: 'G', tool: 'Paint Bucket Fill', detail: 'Scanline flood fill in 2D Raster and grid flood fill in Pixel Art' },
  { key: 'I', tool: 'Eyedropper', detail: 'Sample any composite color directly from the active stage' },
  { key: 'L', tool: 'Lasso Select', detail: 'Marching-ants selection, drag-to-move, Flip H, Flip V, and Delete' },
  { key: 'V', tool: 'Move / Transform / Orbit', detail: 'Universal transform and 3D orbit handle across all 6 layer modes' },
  { key: 'P', tool: 'Vector Pen', detail: 'Plot open or closed Bezier paths on 2D Vector layers (Enter commits)' },
  { key: 'T', tool: 'Text Tool', detail: 'Click-to-place motion typography titles (14–120px) with card fills' },
  { key: 'Ctrl+Z / Ctrl+Y', tool: 'Undo / Redo', detail: 'History stack plus 2-finger / 3-finger tap on touch screens' },
  { key: 'Space / ← →', tool: 'Playback & Scrub', detail: 'Play/pause loop range, frame step, zoom (25%–300%), middle-drag & tablet pinch/pan' },
];

export const DEFAULT_SWATCHES = [
  '#111827', '#4b5563', '#9ca3af', '#ffffff',
  '#ef4444', '#f97316', '#f59e0b', '#eab308',
  '#22c55e', '#10b981', '#06b6d4', '#3b82f6',
  '#6366f1', '#a855f7', '#ec4899', '#78350f',
];

export const ASPECT_PRESETS = [
  { id: '960x540', label: 'Standard 16:9', dims: '960×540', w: 32, h: 18 },
  { id: '1920x1080', label: 'Full HD 1080p', dims: '1920×1080', w: 32, h: 18 },
  { id: '1080x1080', label: 'Square 1:1', dims: '1080×1080', w: 22, h: 22 },
  { id: '1080x1920', label: 'Vertical 9:16', dims: '1080×1920', w: 16, h: 28 },
];

export const EXPORT_FORMATS = [
  {
    ext: '.kinedra.json',
    name: 'Project File',
    detail: 'Lossless save/open schema preserving every layer, rig, curve, swatch, and audio waveform.',
  },
  {
    ext: 'PNG',
    name: 'Current Frame',
    detail: 'Pixel-accurate composite snapshot of the active playhead frame, excluding reference guides.',
  },
  {
    ext: 'ZIP',
    name: 'PNG Sequence',
    detail: 'Numbered frame_0001.png archive across your timeline for compositing in external NLEs.',
  },
  {
    ext: 'GIF',
    name: 'Animated Loop',
    detail: 'Client-side palette-quantized GIF89a export matched directly to your project FPS.',
  },
  {
    ext: 'WebM',
    name: 'Video Stream',
    detail: 'Real-time MediaRecorder WebM capture rendered straight from the composite stage canvas.',
  },
  {
    ext: 'HTML',
    name: 'Web Player',
    detail: 'Standalone self-contained interactive frame player with play/pause, scrub bar, and FPS control.',
  },
];

export const FAQS = [
  {
    q: 'Does KineDra run entirely in the browser without installing plugins or accounts?',
    a: 'Yes. The KineDra Web App is delivered as a single self-contained studio (KineDra.html, live on Vercel) with localStorage auto-save, storage-limit warnings, 15-minute backup reminders, and optional Link File or Google Drive OAuth sync when you want cloud persistence.',
  },
  {
    q: 'How do the six animation modes interact on one timeline?',
    a: 'Every layer in the unified timeline carries its own mode tag—2D Raster, Pixel Art, 2D Vector/IK, Motion Graphics, 3D Viewport (three.js), or 2D Camera—and shares the same frame ruler, cel holds, parent–child hierarchy, blend modes (Normal, Multiply, Screen, Overlay, Darken, Lighten), filters, and camera rig.',
  },
  {
    q: 'What desktop builds are available alongside the web app?',
    a: 'Alongside the browser studio at kinedra.vercel.app, KineDra distributes Windows installers (KineDra Setup 0.1.0.exe and KineDra-Portable.exe) and macOS DMG builds (KineDra-macOS-DMG built via GitHub Actions).',
  },
  {
    q: 'Can I import external 3D models, audio tracks, reference images, and color palettes?',
    a: 'Yes. You can import .glb and .gltf 3D models, load .mp3 / .wav / .ogg / .m4a audio tracks for waveform display and frame-by-frame lip-sync scrubbing, attach a rotoscope reference overlay (+ Ref) excluded from exports, and load or save .hex and .gpl color palettes.',
  },
];
