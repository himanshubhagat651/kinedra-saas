import { MODES, type ModeId } from '../data/kinedraData';

export interface ModeLabController {
  setMode(mode: ModeId): void;
  destroy(): void;
}

interface Point {
  x: number;
  y: number;
}

export function initModeLab(
  section: HTMLElement,
  motionEnabledFn: () => boolean
): ModeLabController {
  const tabs = Array.from(section.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
  const tabPanel = section.querySelector<HTMLElement>('[role="tabpanel"]');
  const panelTitle = section.querySelector<HTMLElement>('#mode-spec-title');
  const panelDesc = section.querySelector<HTMLElement>('#mode-spec-desc');
  const specList = section.querySelector<HTMLElement>('#mode-spec-list');
  const toolbarControls = section.querySelector<HTMLElement>('#lab-toolbar-controls');
  const canvas = section.querySelector<HTMLCanvasElement>('#mode-lab-canvas');
  const caption = section.querySelector<HTMLElement>('#lab-caption-text');
  const resetBtn = section.querySelector<HTMLButtonElement>('#lab-reset-btn');

  if (!panelTitle || !panelDesc || !specList || !toolbarControls || !canvas || !caption || !resetBtn) {
    return { setMode() {}, destroy() {} };
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return { setMode() {}, destroy() {} };

  let currentMode: ModeId = 'raster';
  let isVisible = true;
  let rafId = 0;
  let lastNow = 0;

  // Mode 1: Raster state
  let rasterSmooth = 5;
  let rasterNib: 'pen' | 'pencil' | 'marker' = 'pen';
  let rasterWarpMode = true;
  let rasterStrokes: Array<{ nib: 'pen' | 'pencil' | 'marker'; pts: Point[] }> = [
    {
      nib: 'pen',
      pts: [
        { x: 130, y: 270 },
        { x: 205, y: 150 },
        { x: 325, y: 220 },
        { x: 455, y: 112 },
        { x: 515, y: 165 },
      ],
    },
    {
      nib: 'marker',
      pts: [
        { x: 165, y: 295 },
        { x: 270, y: 245 },
        { x: 380, y: 268 },
      ],
    },
  ];
  let warpPins: Array<{ x: number; y: number; restX: number; restY: number }> = [
    { x: 205, y: 150, restX: 205, restY: 150 },
    { x: 325, y: 220, restX: 325, restY: 220 },
    { x: 455, y: 112, restX: 455, restY: 112 },
  ];
  let activePinIdx = -1;
  let activeRasterStroke: { nib: 'pen' | 'pencil' | 'marker'; pts: Point[] } | null = null;

  // Mode 2: Pixel art state
  let pixelSize = 20;
  let pixelColor = '#10b981';
  const pixelMap = new Map<string, string>();
  const seedPixels = () => {
    pixelMap.clear();
    const coords = [
      [10, 6], [11, 6], [12, 6], [13, 6],
      [9, 7], [10, 7], [11, 7], [12, 7], [13, 7], [14, 7],
      [9, 8], [14, 8], [10, 9], [11, 9], [12, 9], [13, 9],
      [11, 10], [12, 10],
    ];
    coords.forEach(([gx, gy]) => pixelMap.set(`${gx},${gy}`, '#10b981'));
    pixelMap.set('10,8', '#f59e0b');
    pixelMap.set('13,8', '#f59e0b');
  };
  seedPixels();

  // Mode 3: Vector + 2-Bone IK state
  let ikTarget: Point = { x: 400, y: 220 };
  let ikFlipBend = false;
  let morphProgress = 0.35;
  let draggingIK = false;

  // Mode 4: Motion Graphics state
  let motionText = 'KineDra Studio';
  let motionSize = 48;
  let motionColor = '#f2f2f5';
  let motionFill = true;

  // Mode 5: 3D Viewport state
  let threePrimitive: 'torus' | 'cube' | 'sphere' | 'cone' = 'torus';
  let threeWireframe = true;
  let threeGrid = true;
  let threeLight = 1.4;
  let threeLightColor = '#60a5fa';
  let rotX = 0.55;
  let rotY = 0.45;
  let pan3X = 0;
  let pan3Y = 0;
  let dragging3D = false;
  let lastPointer: Point = { x: 0, y: 0 };

  // Mode 6: 2D Camera state
  let camPanX = 0;
  let camPanY = 0;
  let camScale = 1;
  let camRot = 0;
  let camShake = 6;
  let timeSec = 0;

  const toCanvasCoords = (e: PointerEvent): Point => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const renderSpecs = () => {
    const spec = MODES.find((m) => m.id === currentMode)!;
    panelTitle.textContent = spec.title;
    panelDesc.textContent = spec.summary;
    caption.textContent = spec.hint;
    specList.innerHTML = spec.specs
      .map(
        (row) => `<li><span class="spec-key">${row.label}</span><span class="spec-val">${row.value}</span></li>`
      )
      .join('');
  };

  const renderToolbar = () => {
    if (currentMode === 'raster') {
      toolbarControls.innerHTML = `
        <label class="lab-control">
          <span>Smooth <strong class="tabular" id="lab-smooth-out">${rasterSmooth}</strong></span>
          <input type="range" id="lab-smooth-range" min="0" max="10" value="${rasterSmooth}" />
        </label>
        <label class="lab-control">
          <span>Nib</span>
          <select id="lab-nib-select">
            <option value="pen" ${rasterNib === 'pen' ? 'selected' : ''}>Pen</option>
            <option value="pencil" ${rasterNib === 'pencil' ? 'selected' : ''}>Pencil</option>
            <option value="marker" ${rasterNib === 'marker' ? 'selected' : ''}>Marker</option>
          </select>
        </label>
        <button type="button" class="btn btn--sm ${rasterWarpMode ? 'btn--active' : ''}" id="lab-warp-toggle" aria-pressed="${rasterWarpMode}">
          Puppet Warp Pins
        </button>
      `;
      const smoothRange = toolbarControls.querySelector<HTMLInputElement>('#lab-smooth-range');
      const smoothOut = toolbarControls.querySelector<HTMLElement>('#lab-smooth-out');
      const nibSel = toolbarControls.querySelector<HTMLSelectElement>('#lab-nib-select');
      const warpBtn = toolbarControls.querySelector<HTMLButtonElement>('#lab-warp-toggle');
      smoothRange?.addEventListener('input', () => {
        rasterSmooth = Number(smoothRange.value);
        if (smoothOut) smoothOut.textContent = String(rasterSmooth);
      });
      nibSel?.addEventListener('change', () => {
        rasterNib = nibSel.value as 'pen' | 'pencil' | 'marker';
      });
      warpBtn?.addEventListener('click', () => {
        rasterWarpMode = !rasterWarpMode;
        renderToolbar();
        draw();
      });
    } else if (currentMode === 'pixel') {
      toolbarControls.innerHTML = `
        <label class="lab-control">
          <span>Grid</span>
          <select id="lab-pixel-grid">
            <option value="8" ${pixelSize === 8 ? 'selected' : ''}>8px</option>
            <option value="16" ${pixelSize === 16 ? 'selected' : ''}>16px</option>
            <option value="20" ${pixelSize === 20 ? 'selected' : ''}>20px</option>
            <option value="32" ${pixelSize === 32 ? 'selected' : ''}>32px</option>
          </select>
        </label>
        <label class="lab-control">
          <span>Color</span>
          <select id="lab-pixel-color">
            <option value="#10b981" ${pixelColor === '#10b981' ? 'selected' : ''}>Emerald</option>
            <option value="#3b82f6" ${pixelColor === '#3b82f6' ? 'selected' : ''}>Cobalt</option>
            <option value="#f59e0b" ${pixelColor === '#f59e0b' ? 'selected' : ''}>Amber</option>
            <option value="#ef4444" ${pixelColor === '#ef4444' ? 'selected' : ''}>Crimson</option>
          </select>
        </label>
      `;
      toolbarControls.querySelector<HTMLSelectElement>('#lab-pixel-grid')?.addEventListener('change', (e) => {
        pixelSize = Number((e.target as HTMLSelectElement).value);
        draw();
      });
      toolbarControls.querySelector<HTMLSelectElement>('#lab-pixel-color')?.addEventListener('change', (e) => {
        pixelColor = (e.target as HTMLSelectElement).value;
      });
    } else if (currentMode === 'vector') {
      toolbarControls.innerHTML = `
        <button type="button" class="btn btn--sm ${ikFlipBend ? 'btn--active' : ''}" id="lab-flip-ik" aria-pressed="${ikFlipBend}">
          Flip Bend
        </button>
        <label class="lab-control">
          <span>Morph Key <strong class="tabular" id="lab-morph-out">${Math.round(morphProgress * 100)}%</strong></span>
          <input type="range" id="lab-morph-range" min="0" max="100" value="${Math.round(morphProgress * 100)}" />
        </label>
      `;
      toolbarControls.querySelector<HTMLButtonElement>('#lab-flip-ik')?.addEventListener('click', () => {
        ikFlipBend = !ikFlipBend;
        renderToolbar();
        draw();
      });
      const morphRange = toolbarControls.querySelector<HTMLInputElement>('#lab-morph-range');
      const morphOut = toolbarControls.querySelector<HTMLElement>('#lab-morph-out');
      morphRange?.addEventListener('input', () => {
        morphProgress = Number(morphRange.value) / 100;
        if (morphOut) morphOut.textContent = `${morphRange.value}%`;
        draw();
      });
    } else if (currentMode === 'motion') {
      toolbarControls.innerHTML = `
        <label class="lab-control">
          <span>Text</span>
          <input type="text" id="lab-motion-text" value="${motionText.replace(/"/g, '&quot;')}" maxlength="22" style="width:120px;background:var(--bg-input);border:1px solid var(--rule-strong);border-radius:4px;padding:0.2rem 0.45rem;" />
        </label>
        <label class="lab-control">
          <span>Size <strong class="tabular" id="lab-msize-out">${motionSize}px</strong></span>
          <input type="range" id="lab-msize-range" min="14" max="120" value="${motionSize}" style="width:72px;" />
        </label>
        <label class="lab-control">
          <span>Color</span>
          <input type="color" id="lab-motion-col" value="${motionColor}" style="width:32px;height:28px;border:1px solid var(--rule-strong);border-radius:4px;background:var(--bg-input);padding:2px;cursor:pointer;" />
        </label>
        <button type="button" class="btn btn--sm ${motionFill ? 'btn--active' : ''}" id="lab-mfill-btn" aria-pressed="${motionFill}">
          Card Fill
        </button>
      `;
      toolbarControls.querySelector<HTMLInputElement>('#lab-motion-text')?.addEventListener('input', (e) => {
        motionText = (e.target as HTMLInputElement).value || 'KineDra';
        draw();
      });
      const msizeRange = toolbarControls.querySelector<HTMLInputElement>('#lab-msize-range');
      const msizeOut = toolbarControls.querySelector<HTMLElement>('#lab-msize-out');
      msizeRange?.addEventListener('input', () => {
        motionSize = Number(msizeRange.value);
        if (msizeOut) msizeOut.textContent = `${motionSize}px`;
        draw();
      });
      toolbarControls.querySelector<HTMLInputElement>('#lab-motion-col')?.addEventListener('input', (e) => {
        motionColor = (e.target as HTMLInputElement).value;
        draw();
      });
      toolbarControls.querySelector<HTMLButtonElement>('#lab-mfill-btn')?.addEventListener('click', () => {
        motionFill = !motionFill;
        renderToolbar();
        draw();
      });
    } else if (currentMode === 'threeD') {
      toolbarControls.innerHTML = `
        <label class="lab-control">
          <span>Mesh</span>
          <select id="lab-3d-mesh">
            <option value="torus" ${threePrimitive === 'torus' ? 'selected' : ''}>Torus</option>
            <option value="cube" ${threePrimitive === 'cube' ? 'selected' : ''}>Cube</option>
            <option value="sphere" ${threePrimitive === 'sphere' ? 'selected' : ''}>Sphere</option>
            <option value="cone" ${threePrimitive === 'cone' ? 'selected' : ''}>Cone</option>
          </select>
        </label>
        <button type="button" class="btn btn--sm ${threeWireframe ? 'btn--active' : ''}" id="lab-3d-wire" aria-pressed="${threeWireframe}">Wireframe</button>
        <button type="button" class="btn btn--sm ${threeGrid ? 'btn--active' : ''}" id="lab-3d-grid" aria-pressed="${threeGrid}">Floor Grid</button>
        <label class="lab-control">
          <span>Light</span>
          <input type="range" id="lab-3d-light" min="0.4" max="2.4" step="0.1" value="${threeLight}" style="width:64px;" />
        </label>
        <label class="lab-control">
          <span>Tint</span>
          <input type="color" id="lab-3d-lcol" value="${threeLightColor}" style="width:30px;height:28px;border:1px solid var(--rule-strong);border-radius:4px;background:var(--bg-input);padding:2px;cursor:pointer;" />
        </label>
      `;
      toolbarControls.querySelector<HTMLSelectElement>('#lab-3d-mesh')?.addEventListener('change', (e) => {
        threePrimitive = (e.target as HTMLSelectElement).value as 'torus' | 'cube' | 'sphere' | 'cone';
        draw();
      });
      toolbarControls.querySelector<HTMLButtonElement>('#lab-3d-wire')?.addEventListener('click', () => {
        threeWireframe = !threeWireframe;
        renderToolbar();
        draw();
      });
      toolbarControls.querySelector<HTMLButtonElement>('#lab-3d-grid')?.addEventListener('click', () => {
        threeGrid = !threeGrid;
        renderToolbar();
        draw();
      });
      toolbarControls.querySelector<HTMLInputElement>('#lab-3d-light')?.addEventListener('input', (e) => {
        threeLight = Number((e.target as HTMLInputElement).value);
        draw();
      });
      toolbarControls.querySelector<HTMLInputElement>('#lab-3d-lcol')?.addEventListener('input', (e) => {
        threeLightColor = (e.target as HTMLInputElement).value;
        draw();
      });
    } else if (currentMode === 'camera') {
      toolbarControls.innerHTML = `
        <label class="lab-control">
          <span>Pan X</span>
          <input type="range" id="lab-cam-x" min="-90" max="90" value="${camPanX}" style="width:56px;" />
        </label>
        <label class="lab-control">
          <span>Pan Y</span>
          <input type="range" id="lab-cam-y" min="-60" max="60" value="${camPanY}" style="width:56px;" />
        </label>
        <label class="lab-control">
          <span>Scale</span>
          <input type="range" id="lab-cam-scale" min="0.7" max="1.6" step="0.05" value="${camScale}" style="width:56px;" />
        </label>
        <label class="lab-control">
          <span>Rot Z</span>
          <input type="range" id="lab-cam-rot" min="-20" max="20" value="${camRot}" style="width:56px;" />
        </label>
        <label class="lab-control">
          <span>Shake <strong class="tabular" id="lab-shake-out">${camShake}px</strong></span>
          <input type="range" id="lab-cam-shake" min="0" max="24" value="${camShake}" style="width:60px;" />
        </label>
      `;
      toolbarControls.querySelector<HTMLInputElement>('#lab-cam-x')?.addEventListener('input', (e) => {
        camPanX = Number((e.target as HTMLInputElement).value);
        draw();
      });
      toolbarControls.querySelector<HTMLInputElement>('#lab-cam-y')?.addEventListener('input', (e) => {
        camPanY = Number((e.target as HTMLInputElement).value);
        draw();
      });
      toolbarControls.querySelector<HTMLInputElement>('#lab-cam-scale')?.addEventListener('input', (e) => {
        camScale = Number((e.target as HTMLInputElement).value);
        draw();
      });
      toolbarControls.querySelector<HTMLInputElement>('#lab-cam-rot')?.addEventListener('input', (e) => {
        camRot = Number((e.target as HTMLInputElement).value);
        draw();
      });
      const shakeOut = toolbarControls.querySelector<HTMLElement>('#lab-shake-out');
      toolbarControls.querySelector<HTMLInputElement>('#lab-cam-shake')?.addEventListener('input', (e) => {
        camShake = Number((e.target as HTMLInputElement).value);
        if (shakeOut) shakeOut.textContent = `${camShake}px`;
        if (camShake > 0) scheduleLoop();
        else stopLoop();
        draw();
      });
    }
  };

  const warpPoint = (pt: Point): Point => {
    if (!warpPins.length) return pt;
    let dxSum = 0;
    let dySum = 0;
    let wSum = 0;
    for (const pin of warpPins) {
      const d = Math.hypot(pt.x - pin.restX, pt.y - pin.restY);
      const w = 1 / (1 + (d * d) / 14000);
      dxSum += (pin.x - pin.restX) * w;
      dySum += (pin.y - pin.restY) * w;
      wSum += w;
    }
    return { x: pt.x + dxSum / (wSum || 1), y: pt.y + dySum / (wSum || 1) };
  };

  const project3D = (x: number, y: number, z: number, w: number, h: number) => {
    // Rotate X and Y
    const cy = Math.cos(rotY);
    const sy = Math.sin(rotY);
    const x1 = x * cy - z * sy;
    const z1 = x * sy + z * cy;
    const cx = Math.cos(rotX);
    const sx = Math.sin(rotX);
    const y2 = y * cx - z1 * sx;
    const z2 = y * sx + z1 * cx;
    const dist = 360 / (360 + z2);
    return {
      sx: w / 2 + pan3X + x1 * dist,
      sy: h / 2 + pan3Y + y2 * dist,
      depth: z2,
    };
  };

  const draw = () => {
    const w = canvas.width;
    const h = canvas.height;
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    ctx.clearRect(0, 0, w, h);

    ctx.fillStyle = isLight ? '#f9fafb' : '#111216';
    ctx.fillRect(0, 0, w, h);

    if (currentMode === 'raster') {
      for (const stroke of rasterStrokes) {
        if (stroke.pts.length < 2) continue;
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = stroke.nib === 'marker' ? 'rgba(244,63,94,0.45)' : '#f43f5e';
        ctx.lineWidth = stroke.nib === 'pencil' ? 3 : stroke.nib === 'marker' ? 16 : 7;
        ctx.beginPath();
        const p0 = warpPoint(stroke.pts[0]);
        ctx.moveTo(p0.x, p0.y);
        for (let i = 1; i < stroke.pts.length; i++) {
          const p = warpPoint(stroke.pts[i]);
          ctx.lineTo(p.x, p.y);
        }
        ctx.stroke();
        ctx.restore();
      }
      if (rasterWarpMode) {
        ctx.save();
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.38)';
        ctx.lineWidth = 1.25;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        warpPins.forEach((pin, idx) => (idx === 0 ? ctx.moveTo(pin.x, pin.y) : ctx.lineTo(pin.x, pin.y)));
        ctx.closePath();
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        warpPins.forEach((pin, idx) => {
          ctx.save();
          ctx.fillStyle = idx === activePinIdx ? '#ef4444' : '#f59e0b';
          ctx.beginPath();
          ctx.arc(pin.x, pin.y, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.restore();
        });
      }
    } else if (currentMode === 'pixel') {
      ctx.strokeStyle = isLight ? 'rgba(15,23,42,0.1)' : 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 1;
      for (let x = 0; x < w; x += pixelSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 0; y < h; y += pixelSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      pixelMap.forEach((col, key) => {
        const [gx, gy] = key.split(',').map(Number);
        ctx.fillStyle = col;
        ctx.fillRect(gx * pixelSize, gy * pixelSize, pixelSize - 1, pixelSize - 1);
      });
    } else if (currentMode === 'vector') {
      // Morphing Vector Card
      const mx = w * 0.72;
      const my = h * 0.44;
      const radius = 8 + morphProgress * 44;
      const size = 92 + morphProgress * 22;
      ctx.save();
      ctx.fillStyle = 'rgba(6, 182, 212, 0.16)';
      ctx.strokeStyle = '#06b6d4';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(mx - size / 2, my - size / 2, size, size, radius);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isLight ? '#0f172a' : '#e2e2e5';
      ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`Morph Key ${Math.round(morphProgress * 100)}%`, mx, my + size / 2 + 22);
      ctx.restore();

      // 2-Bone IK Solver
      const root: Point = { x: 170, y: 140 };
      const l1 = 120;
      const l2 = 110;
      const dx = ikTarget.x - root.x;
      const dy = ikTarget.y - root.y;
      const dist = Math.min(l1 + l2 - 2, Math.max(20, Math.hypot(dx, dy)));
      const cosA = (l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist);
      const baseAngle = Math.atan2(dy, dx);
      const bendAngle = Math.acos(Math.max(-1, Math.min(1, cosA))) * (ikFlipBend ? 1 : -1);
      const elbow: Point = {
        x: root.x + Math.cos(baseAngle + bendAngle) * l1,
        y: root.y + Math.sin(baseAngle + bendAngle) * l1,
      };
      const wrist: Point = {
        x: root.x + Math.cos(baseAngle) * dist,
        y: root.y + Math.sin(baseAngle) * dist,
      };

      ctx.save();
      ctx.strokeStyle = '#06b6d4';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(root.x, root.y);
      ctx.lineTo(elbow.x, elbow.y);
      ctx.lineTo(wrist.x, wrist.y);
      ctx.stroke();

      // Joint markers
      [
        { p: root, col: '#e4e4e7', r: 7 },
        { p: elbow, col: '#f59e0b', r: 7 },
        { p: wrist, col: '#ef4444', r: 9 },
      ].forEach(({ p, col, r }) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    } else if (currentMode === 'motion') {
      ctx.save();
      ctx.font = `800 ${motionSize}px "Syne", sans-serif`;
      const metrics = ctx.measureText(motionText);
      const padX = 28;
      const padY = 18;
      const boxW = Math.min(w - 48, metrics.width + padX * 2);
      const boxH = motionSize + padY * 2;
      if (motionFill) {
        ctx.fillStyle = 'rgba(245, 158, 11, 0.2)';
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(w / 2 - boxW / 2, h / 2 - boxH / 2, boxW, boxH, 14);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = motionColor === '#f2f2f5' && isLight ? '#141518' : motionColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(motionText, w / 2, h / 2 + 2, w - 64);
      ctx.restore();
    } else if (currentMode === 'threeD') {
      if (threeGrid) {
        ctx.save();
        ctx.strokeStyle = isLight ? 'rgba(37,99,235,0.2)' : 'rgba(96,165,250,0.2)';
        ctx.lineWidth = 1;
        for (let i = -4; i <= 4; i++) {
          const a = project3D(i * 35, 95, -140, w, h);
          const b = project3D(i * 35, 95, 140, w, h);
          ctx.beginPath();
          ctx.moveTo(a.sx, a.sy);
          ctx.lineTo(b.sx, b.sy);
          ctx.stroke();

          const c = project3D(-140, 95, i * 35, w, h);
          const d = project3D(140, 95, i * 35, w, h);
          ctx.beginPath();
          ctx.moveTo(c.sx, c.sy);
          ctx.lineTo(d.sx, d.sy);
          ctx.stroke();
        }
        ctx.restore();
      }

      ctx.save();
      ctx.strokeStyle = threeLightColor;
      ctx.globalAlpha = threeWireframe ? Math.min(1, 0.55 + threeLight * 0.25) : Math.min(0.85, 0.25 + threeLight * 0.25);
      ctx.fillStyle = threeLightColor;
      ctx.lineWidth = 1.6;

      if (threePrimitive === 'cube') {
        const s = 68;
        const verts = [
          [-s, -s, -s], [s, -s, -s], [s, s, -s], [-s, s, -s],
          [-s, -s, s], [s, -s, s], [s, s, s], [-s, s, s],
        ].map(([vx, vy, vz]) => project3D(vx, vy, vz, w, h));
        const edges = [
          [0, 1], [1, 2], [2, 3], [3, 0],
          [4, 5], [5, 6], [6, 7], [7, 4],
          [0, 4], [1, 5], [2, 6], [3, 7],
        ];
        if (!threeWireframe) {
          ctx.beginPath();
          verts.slice(0, 4).forEach((v, idx) => (idx === 0 ? ctx.moveTo(v.sx, v.sy) : ctx.lineTo(v.sx, v.sy)));
          ctx.closePath();
          ctx.fill();
        }
        edges.forEach(([a, b]) => {
          ctx.beginPath();
          ctx.moveTo(verts[a].sx, verts[a].sy);
          ctx.lineTo(verts[b].sx, verts[b].sy);
          ctx.stroke();
        });
      } else if (threePrimitive === 'torus') {
        const R = 74;
        const r = 28;
        for (let u = 0; u < 16; u++) {
          const theta = (u / 16) * Math.PI * 2;
          ctx.beginPath();
          for (let v = 0; v <= 14; v++) {
            const phi = (v / 14) * Math.PI * 2;
            const px = (R + r * Math.cos(phi)) * Math.cos(theta);
            const py = r * Math.sin(phi);
            const pz = (R + r * Math.cos(phi)) * Math.sin(theta);
            const pt = project3D(px, py, pz, w, h);
            if (v === 0) ctx.moveTo(pt.sx, pt.sy);
            else ctx.lineTo(pt.sx, pt.sy);
          }
          if (!threeWireframe) ctx.fill();
          ctx.stroke();
        }
      } else if (threePrimitive === 'sphere') {
        const rad = 84;
        for (let lat = -3; lat <= 3; lat++) {
          const phi = (lat / 4) * (Math.PI / 2);
          ctx.beginPath();
          for (let lon = 0; lon <= 20; lon++) {
            const th = (lon / 20) * Math.PI * 2;
            const pt = project3D(
              rad * Math.cos(phi) * Math.cos(th),
              rad * Math.sin(phi),
              rad * Math.cos(phi) * Math.sin(th),
              w,
              h
            );
            if (lon === 0) ctx.moveTo(pt.sx, pt.sy);
            else ctx.lineTo(pt.sx, pt.sy);
          }
          if (!threeWireframe) ctx.fill();
          ctx.stroke();
        }
      } else {
        // Cone
        const apex = project3D(0, -86, 0, w, h);
        const basePts: Array<{ sx: number; sy: number }> = [];
        for (let i = 0; i <= 14; i++) {
          const a = (i / 14) * Math.PI * 2;
          basePts.push(project3D(Math.cos(a) * 76, 72, Math.sin(a) * 76, w, h));
        }
        ctx.beginPath();
        basePts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
        if (!threeWireframe) ctx.fill();
        ctx.stroke();
        basePts.forEach((p) => {
          ctx.beginPath();
          ctx.moveTo(apex.sx, apex.sy);
          ctx.lineTo(p.sx, p.sy);
          ctx.stroke();
        });
      }
      ctx.restore();
    } else if (currentMode === 'camera') {
      const shakeActive = motionEnabledFn() ? camShake : 0;
      const jx = Math.sin(timeSec * 23) * shakeActive;
      const jy = Math.cos(timeSec * 17) * shakeActive;
      ctx.save();
      ctx.translate(w / 2 + camPanX + jx, h / 2 + camPanY + jy);
      ctx.rotate((camRot * Math.PI) / 180);
      ctx.scale(camScale, camScale);
      ctx.translate(-w / 2, -h / 2);

      // Scene props inside camera view
      ctx.fillStyle = 'rgba(59,130,246,0.2)';
      ctx.strokeStyle = '#3b82f6';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(w * 0.34, h * 0.52, 54, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(16,185,129,0.2)';
      ctx.strokeStyle = '#10b981';
      ctx.beginPath();
      ctx.roundRect(w * 0.52, h * 0.34, 136, 110, 16);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isLight ? '#141518' : '#f2f2f5';
      ctx.font = '700 22px "Syne", sans-serif';
      ctx.fillText('SCENE SHOT 01', w * 0.52 + 12, h * 0.34 + 62);
      ctx.restore();

      // CAM Viewfinder Guides
      ctx.save();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([8, 6]);
      ctx.strokeRect(42, 28, w - 84, h - 56);
      ctx.setLineDash([]);
      ctx.fillStyle = '#ef4444';
      ctx.font = '700 12px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(`CAM • SCALE ${camScale.toFixed(2)}x • SHAKE ${camShake}px`, 54, 48);
      ctx.restore();
    }
  };

  // Pointer interaction on canvas
  canvas.addEventListener('pointerdown', (e) => {
    const pt = toCanvasCoords(e);
    canvas.setPointerCapture(e.pointerId);
    if (currentMode === 'raster') {
      if (rasterWarpMode) {
        activePinIdx = warpPins.findIndex((p) => Math.hypot(p.x - pt.x, p.y - pt.y) < 18);
      } else {
        activeRasterStroke = { nib: rasterNib, pts: [pt] };
        rasterStrokes.push(activeRasterStroke);
        draw();
      }
    } else if (currentMode === 'pixel') {
      const gx = Math.floor(pt.x / pixelSize);
      const gy = Math.floor(pt.y / pixelSize);
      pixelMap.set(`${gx},${gy}`, pixelColor);
      draw();
    } else if (currentMode === 'vector') {
      draggingIK = true;
      ikTarget = pt;
      draw();
    } else if (currentMode === 'threeD') {
      dragging3D = true;
      lastPointer = pt;
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    const pt = toCanvasCoords(e);
    if (currentMode === 'raster') {
      if (rasterWarpMode && activePinIdx !== -1) {
        warpPins[activePinIdx].x = pt.x;
        warpPins[activePinIdx].y = pt.y;
        draw();
      } else if (activeRasterStroke) {
        const prev = activeRasterStroke.pts[activeRasterStroke.pts.length - 1];
        const factor = 1 / (1 + rasterSmooth * 0.65);
        activeRasterStroke.pts.push({
          x: prev.x + (pt.x - prev.x) * factor,
          y: prev.y + (pt.y - prev.y) * factor,
        });
        draw();
      }
    } else if (currentMode === 'pixel' && e.buttons === 1) {
      const gx = Math.floor(pt.x / pixelSize);
      const gy = Math.floor(pt.y / pixelSize);
      pixelMap.set(`${gx},${gy}`, pixelColor);
      draw();
    } else if (currentMode === 'vector' && draggingIK) {
      ikTarget = pt;
      draw();
    } else if (currentMode === 'threeD' && dragging3D) {
      const dx = pt.x - lastPointer.x;
      const dy = pt.y - lastPointer.y;
      lastPointer = pt;
      if (e.shiftKey) {
        pan3X += dx;
        pan3Y += dy;
      } else {
        rotY += dx * 0.012;
        rotX += dy * 0.012;
      }
      draw();
    }
  });

  const endPointer = () => {
    activePinIdx = -1;
    activeRasterStroke = null;
    draggingIK = false;
    dragging3D = false;
  };
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);

  resetBtn.addEventListener('click', () => {
    if (currentMode === 'raster') {
      rasterStrokes = [
        {
          nib: 'pen',
          pts: [
            { x: 130, y: 270 },
            { x: 205, y: 150 },
            { x: 325, y: 220 },
            { x: 455, y: 112 },
            { x: 515, y: 165 },
          ],
        },
        {
          nib: 'marker',
          pts: [
            { x: 165, y: 295 },
            { x: 270, y: 245 },
            { x: 380, y: 268 },
          ],
        },
      ];
      warpPins = [
        { x: 205, y: 150, restX: 205, restY: 150 },
        { x: 325, y: 220, restX: 325, restY: 220 },
        { x: 455, y: 112, restX: 455, restY: 112 },
      ];
    } else if (currentMode === 'pixel') {
      seedPixels();
    } else if (currentMode === 'vector') {
      ikTarget = { x: 400, y: 220 };
      ikFlipBend = false;
      morphProgress = 0.35;
      renderToolbar();
    } else if (currentMode === 'threeD') {
      rotX = 0.55;
      rotY = 0.45;
      pan3X = 0;
      pan3Y = 0;
    } else if (currentMode === 'camera') {
      camPanX = 0;
      camPanY = 0;
      camScale = 1;
      camRot = 0;
      camShake = 6;
      renderToolbar();
    }
    draw();
  });

  const setMode = (mode: ModeId) => {
    currentMode = mode;
    tabPanel?.setAttribute('aria-labelledby', `tab-${mode}`);
    tabs.forEach((tab) => {
      const selected = tab.dataset.modeTab === mode;
      tab.setAttribute('aria-selected', String(selected));
      tab.setAttribute('tabindex', selected ? '0' : '-1');
    });
    renderSpecs();
    renderToolbar();
    draw();
    if (mode === 'camera' && camShake > 0) scheduleLoop();
    else stopLoop();
  };

  // Accessible keyboard navigation for ARIA tabs (selection follows focus)
  tabs.forEach((tab, idx) => {
    tab.addEventListener('click', () => {
      setMode(tab.dataset.modeTab as ModeId);
    });
    tab.addEventListener('keydown', (e) => {
      let nextIdx = -1;
      if (e.key === 'ArrowRight') nextIdx = (idx + 1) % tabs.length;
      else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') nextIdx = 0;
      else if (e.key === 'End') nextIdx = tabs.length - 1;
      if (nextIdx !== -1) {
        e.preventDefault();
        tabs[nextIdx].focus();
        setMode(tabs[nextIdx].dataset.modeTab as ModeId);
        tabs[nextIdx].scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
    });
  });

  const scheduleLoop = () => {
    if (rafId === 0 && isVisible && motionEnabledFn() && currentMode === 'camera' && camShake > 0) {
      lastNow = performance.now();
      rafId = requestAnimationFrame(loop);
    }
  };

  const stopLoop = () => {
    if (rafId !== 0) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  const loop = (now: number) => {
    rafId = 0;
    if (!isVisible || !motionEnabledFn() || currentMode !== 'camera' || camShake <= 0) return;
    const dt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000));
    lastNow = now;
    timeSec += dt;
    draw();
    scheduleLoop();
  };

  const observer = new IntersectionObserver(
    (entries) => {
      isVisible = entries[0]?.isIntersecting ?? false;
      if (isVisible) scheduleLoop();
      else stopLoop();
    },
    { threshold: 0.05 }
  );
  observer.observe(section);

  const onMotionChange = () => {
    if (motionEnabledFn()) scheduleLoop();
    else stopLoop();
  };
  const onTheme = () => draw();
  window.addEventListener('kinedra-theme-change', onTheme);
  window.addEventListener('kinedra-motion-change', onMotionChange);

  setMode('raster');

  return {
    setMode,
    destroy() {
      stopLoop();
      observer.disconnect();
      window.removeEventListener('kinedra-theme-change', onTheme);
      window.removeEventListener('kinedra-motion-change', onMotionChange);
    },
  };
}
