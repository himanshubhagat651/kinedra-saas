import type { ModeId } from '../data/kinedraData';

export interface HeroStageController {
  destroy(): void;
}

const MODE_ORDER: ModeId[] = ['raster', 'pixel', 'vector', 'motion', 'threeD', 'camera'];

const MODE_HUDS: Record<ModeId, string> = {
  raster: 'Layer: Ink Cel (2D Raster) • Drag on stage to draw • Smooth 6 • Puppet pins',
  pixel: 'Layer: Sprite Bot (Pixel Art) • 16px snap grid • Crisp nearest-neighbor',
  vector: 'Layer: Hero Limb (2D Vector) • 2-Bone IK + Bezier spline + Morph Key',
  motion: 'Layer: Title Card (Motion Graphics) • Text (T) 14–120px • Ease In/Out',
  threeD: 'Layer: Torus Rig (3D Viewport) • three.js wireframe + key light + floor grid',
  camera: 'Layer: Main Cam (2D Camera) • Unified composite + CAM guides + Shake',
};

const PIXEL_SPRITE = [
  [0, 0, 0, 1, 1, 1, 1, 0, 0, 0],
  [0, 0, 1, 2, 2, 2, 2, 1, 0, 0],
  [0, 1, 2, 3, 2, 2, 3, 2, 1, 0],
  [0, 1, 2, 2, 2, 2, 2, 2, 1, 0],
  [0, 0, 1, 2, 4, 4, 2, 1, 0, 0],
  [0, 5, 1, 1, 1, 1, 1, 1, 5, 0],
  [0, 5, 0, 1, 1, 1, 1, 0, 5, 0],
  [0, 0, 0, 6, 0, 0, 6, 0, 0, 0],
];
const PIXEL_COLORS = ['', '#10b981', '#6ee7b7', '#0f1012', '#ef4444', '#f59e0b', '#047857'];

export function initHeroStage(
  container: HTMLElement,
  motionEnabledFn: () => boolean
): HeroStageController {
  const artboard = container.querySelector<HTMLElement>('#hero-studio-artboard');
  const onionCanvas = container.querySelector<HTMLCanvasElement>('#hero-onion-canvas');
  const canvas = container.querySelector<HTMLCanvasElement>('#hero-stage-canvas');
  const hud = container.querySelector<HTMLElement>('#hero-stage-hud');
  const frameReadout = container.querySelector<HTMLElement>('#hero-frame-readout');
  const playBtn = container.querySelector<HTMLButtonElement>('#hero-play-btn');
  const prevBtn = container.querySelector<HTMLButtonElement>('#hero-prev-btn');
  const nextBtn = container.querySelector<HTMLButtonElement>('#hero-next-btn');
  const onionBtn = container.querySelector<HTMLButtonElement>('#hero-onion-btn');
  const clearInkBtn = container.querySelector<HTMLButtonElement>('#hero-clear-ink-btn');
  const fpsInput = container.querySelector<HTMLInputElement>('#hero-fps-input');
  const modePills = Array.from(container.querySelectorAll<HTMLButtonElement>('[data-hero-mode]'));
  const toolBtns = Array.from(container.querySelectorAll<HTMLButtonElement>('[data-hero-tool]'));
  const frameCells = Array.from(container.querySelectorAll<HTMLButtonElement>('[data-hero-frame]'));
  const trackLabels = Array.from(container.querySelectorAll<HTMLElement>('[data-track-mode]'));

  if (!artboard || !onionCanvas || !canvas || !hud || !frameReadout || !playBtn || !onionBtn || !fpsInput) {
    return { destroy() {} };
  }

  const ctx = canvas.getContext('2d');
  const octx = onionCanvas.getContext('2d');
  if (!ctx || !octx) return { destroy() {} };

  const totalFrames = 16;
  let activeMode: ModeId = 'raster';
  let activeTool = 'brush';
  let continuousFrame = 3;
  let lastDiscreteFrame = 3;
  let fps = Math.max(1, Math.min(60, Number(fpsInput.value) || 24));
  let onionSkin = true;
  let isPlaying = motionEnabledFn();
  let isVisible = true;
  let rafId = 0;
  let lastNow = 0;

  const cellsByFrame: HTMLButtonElement[][] = Array.from({ length: totalFrames }, () => []);
  frameCells.forEach((cell) => {
    const idx = Number(cell.dataset.heroFrame);
    if (!Number.isNaN(idx) && cellsByFrame[idx]) cellsByFrame[idx].push(cell);
  });

  let userStrokes: Array<Array<{ x: number; y: number }>> = [];
  let activeUserStroke: Array<{ x: number; y: number }> | null = null;
  let hoverPos: { x: number; y: number } | null = null;

  const updatePlayheadColumnOnly = (nextDiscrete: number) => {
    if (nextDiscrete === lastDiscreteFrame) return;
    cellsByFrame[lastDiscreteFrame]?.forEach((cell) => {
      cell.classList.remove('is-current');
      if (cell.hasAttribute('aria-current')) cell.setAttribute('aria-current', 'false');
    });
    cellsByFrame[nextDiscrete]?.forEach((cell) => {
      cell.classList.add('is-current');
      if (cell.hasAttribute('aria-current')) cell.setAttribute('aria-current', 'true');
    });
    lastDiscreteFrame = nextDiscrete;
    frameReadout.textContent = `${nextDiscrete + 1} / ${totalFrames}`;
    if (onionSkin) renderOnionLayer(nextDiscrete);
  };

  const updateStaticControls = () => {
    artboard.classList.toggle('is-pixel-grid', activeMode === 'pixel');
    modePills.forEach((pill) => {
      pill.setAttribute('aria-pressed', String(pill.dataset.heroMode === activeMode));
    });
    toolBtns.forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.heroTool === activeTool));
    });
    trackLabels.forEach((lbl) => {
      const match =
        (lbl.dataset.trackMode === 'raster' && (activeMode === 'raster' || activeMode === 'pixel')) ||
        (lbl.dataset.trackMode === 'vector' && (activeMode === 'vector' || activeMode === 'threeD' || activeMode === 'motion')) ||
        (lbl.dataset.trackMode === 'audio' && activeMode === 'camera');
      lbl.classList.toggle('is-active-track', match);
    });
    hud.textContent = MODE_HUDS[activeMode];
    onionBtn.setAttribute('aria-pressed', String(onionSkin));
    onionBtn.classList.toggle('btn--active', onionSkin);
    onionCanvas.hidden = !onionSkin;
    playBtn.textContent = isPlaying ? 'Pause' : 'Play';
    if (clearInkBtn) clearInkBtn.hidden = userStrokes.length === 0;
  };

  const drawLayerScene = (
    targetCtx: CanvasRenderingContext2D,
    framePos: number,
    tint?: string,
    isLight = false
  ) => {
    const w = canvas.width;
    const h = canvas.height;
    const t = framePos / totalFrames;
    const wave = Math.sin(t * Math.PI * 2);
    const cosWave = Math.cos(t * Math.PI * 2);
    const isGhost = Boolean(tint);

    targetCtx.save();

    if (activeMode === 'camera') {
      const zoom = 1 + 0.08 * wave;
      const panX = wave * 22;
      const panY = cosWave * 8;
      targetCtx.translate(w / 2 + panX, h / 2 + panY);
      targetCtx.rotate(wave * 0.03);
      targetCtx.scale(zoom, zoom);
      targetCtx.translate(-w / 2, -h / 2);
    }

    // 1. 3D Viewport
    if (activeMode === 'threeD' || activeMode === 'camera') {
      targetCtx.save();
      const cx = activeMode === 'threeD' ? w * 0.5 : w * 0.68;
      const cy = activeMode === 'threeD' ? h * 0.48 : h * 0.54;
      const scale3d = activeMode === 'threeD' ? 1.15 : 0.78;
      const rot = t * Math.PI * 2;

      if (!isGhost) {
        targetCtx.strokeStyle = activeMode === 'threeD' ? 'rgba(59,130,246,0.28)' : 'rgba(59,130,246,0.16)';
        targetCtx.lineWidth = 1;
        targetCtx.beginPath();
        for (let i = -4; i <= 4; i++) {
          targetCtx.moveTo(cx + i * 22 * scale3d, cy + 44 * scale3d);
          targetCtx.lineTo(cx + i * 44 * scale3d, cy + 96 * scale3d);
        }
        for (let j = 0; j < 4; j++) {
          const yRow = cy + (50 + j * 14) * scale3d;
          const halfW = (88 + j * 24) * scale3d;
          targetCtx.moveTo(cx - halfW, yRow);
          targetCtx.lineTo(cx + halfW, yRow);
        }
        targetCtx.stroke();
      }

      const rings = isGhost ? 8 : 14;
      targetCtx.strokeStyle = tint ?? '#60a5fa';
      targetCtx.lineWidth = activeMode === 'threeD' ? 1.75 : 1.15;
      targetCtx.beginPath();
      for (let i = 0; i < rings; i++) {
        const a = (i / rings) * Math.PI * 2 + rot;
        const rx = cx + Math.cos(a) * 52 * scale3d;
        const ry = cy + Math.sin(a) * 23 * scale3d;
        targetCtx.moveTo(rx + 18 * scale3d, ry);
        targetCtx.ellipse(rx, ry, 18 * scale3d, 23 * scale3d, a * 0.45, 0, Math.PI * 2);
      }
      if (!isGhost) {
        targetCtx.fillStyle = 'rgba(59,130,246,0.12)';
        targetCtx.fill();
      }
      targetCtx.stroke();

      if (!isGhost && activeMode === 'threeD') {
        const orbX = cx + Math.cos(-rot) * 102;
        const orbY = cy - 26 + Math.sin(-rot) * 22;
        targetCtx.fillStyle = '#3b82f6';
        targetCtx.beginPath();
        targetCtx.arc(orbX, orbY, 12, 0, Math.PI * 2);
        targetCtx.fill();

        const gx = 42;
        const gy = h - 38;
        targetCtx.lineWidth = 2;
        targetCtx.strokeStyle = '#ef4444';
        targetCtx.beginPath(); targetCtx.moveTo(gx, gy); targetCtx.lineTo(gx + 22, gy); targetCtx.stroke();
        targetCtx.strokeStyle = '#10b981';
        targetCtx.beginPath(); targetCtx.moveTo(gx, gy); targetCtx.lineTo(gx, gy - 22); targetCtx.stroke();
        targetCtx.strokeStyle = '#3b82f6';
        targetCtx.beginPath(); targetCtx.moveTo(gx, gy); targetCtx.lineTo(gx - 14, gy + 12); targetCtx.stroke();
      }
      targetCtx.restore();
    }

    // 2. Pixel Art Layer
    if (activeMode === 'pixel' || activeMode === 'camera') {
      targetCtx.save();
      const px = activeMode === 'pixel' ? 12 : 9;
      const baseX = activeMode === 'pixel' ? Math.round((w * 0.4) / px) * px : Math.round((w * 0.14) / px) * px;
      const jump = Math.round((Math.abs(wave) * -24) / px) * px;
      const baseY = Math.round((h * 0.4) / px) * px + jump;
      for (let ry = 0; ry < PIXEL_SPRITE.length; ry++) {
        const row = PIXEL_SPRITE[ry];
        for (let rx = 0; rx < row.length; rx++) {
          const idx = row[rx];
          if (idx !== 0) {
            targetCtx.fillStyle = tint ?? PIXEL_COLORS[idx];
            targetCtx.fillRect(baseX + rx * px, baseY + ry * px, px - 1, px - 1);
          }
        }
      }

      if (!isGhost && activeMode === 'pixel') {
        const groundY = Math.round((h * 0.74) / px) * px;
        for (let gx = 6; gx <= 43; gx++) {
          targetCtx.fillStyle = gx % 2 === 0 ? '#1f2937' : '#273244';
          targetCtx.fillRect(gx * px, groundY, px - 1, px - 1);
          targetCtx.fillStyle = '#10b981';
          targetCtx.fillRect(gx * px, groundY, px - 1, 3);
        }
        const gemX = 35 * px;
        const gemY = Math.round((h * 0.34 + cosWave * 10) / px) * px;
        targetCtx.fillStyle = '#f59e0b';
        targetCtx.fillRect(gemX, gemY - px, px - 1, px - 1);
        targetCtx.fillRect(gemX - px, gemY, px - 1, px - 1);
        targetCtx.fillRect(gemX, gemY, px - 1, px - 1);
        targetCtx.fillRect(gemX + px, gemY, px - 1, px - 1);
        targetCtx.fillRect(gemX, gemY + px, px - 1, px - 1);
      }
      targetCtx.restore();
    }

    // 3. 2D Raster Ink + Puppet Warp Lattice
    if (activeMode === 'raster' || activeMode === 'camera') {
      targetCtx.save();
      const p1x = w * 0.14;
      const p1y = h * 0.66;
      const p2x = w * 0.44;
      const p2y = h * 0.46 + wave * 32;
      const p3x = w * 0.73;
      const p3y = h * 0.28 - wave * 16;

      if (!isGhost) {
        const shadowScale = 1 - wave * 0.14;
        targetCtx.fillStyle = isLight ? 'rgba(15, 23, 42, 0.08)' : 'rgba(255, 255, 255, 0.06)';
        targetCtx.beginPath();
        targetCtx.ellipse(w * 0.48, h * 0.82, 118 * shadowScale, 11 * shadowScale, 0, 0, Math.PI * 2);
        targetCtx.fill();

        targetCtx.fillStyle = 'rgba(244, 63, 94, 0.13)';
        targetCtx.beginPath();
        targetCtx.arc(p2x + 26, p2y - 22, 48, 0, Math.PI * 2);
        targetCtx.fill();
      }

      targetCtx.strokeStyle = tint ?? '#f43f5e';
      targetCtx.lineWidth = activeMode === 'raster' ? 9 : 4.5;
      targetCtx.lineCap = 'round';
      targetCtx.lineJoin = 'round';
      targetCtx.beginPath();
      targetCtx.moveTo(p1x, p1y);
      targetCtx.bezierCurveTo(w * 0.28, p2y - 56, w * 0.58, p2y + 56, p3x, p3y);
      targetCtx.stroke();

      if (!isGhost) {
        targetCtx.lineWidth = activeMode === 'raster' ? 3 : 1.8;
        targetCtx.strokeStyle = '#fb7185';
        targetCtx.beginPath();
        targetCtx.moveTo(p1x + 22, p1y + 20);
        targetCtx.quadraticCurveTo(p2x + 12, p2y + 38, p3x - 38, p3y + 38);
        targetCtx.stroke();
      }

      if (!isGhost && activeMode === 'raster') {
        targetCtx.strokeStyle = 'rgba(245, 158, 11, 0.35)';
        targetCtx.lineWidth = 1.2;
        targetCtx.setLineDash([4, 4]);
        targetCtx.beginPath();
        targetCtx.moveTo(p1x, p1y);
        targetCtx.lineTo(p2x, p2y);
        targetCtx.lineTo(p3x, p3y);
        targetCtx.closePath();
        targetCtx.stroke();
        targetCtx.setLineDash([]);

        const orbX = p3x + 38;
        const orbY = p3y + 30;
        targetCtx.fillStyle = '#3b82f6';
        targetCtx.beginPath();
        targetCtx.arc(orbX, orbY, 17, 0, Math.PI * 2);
        targetCtx.fill();
        targetCtx.strokeStyle = '#93c5fd';
        targetCtx.lineWidth = 2;
        targetCtx.stroke();

        targetCtx.fillStyle = '#f59e0b';
        targetCtx.strokeStyle = '#ffffff';
        targetCtx.lineWidth = 1.5;
        targetCtx.beginPath(); targetCtx.arc(p1x, p1y, 5, 0, Math.PI * 2); targetCtx.fill(); targetCtx.stroke();
        targetCtx.beginPath(); targetCtx.arc(p2x, p2y, 5, 0, Math.PI * 2); targetCtx.fill(); targetCtx.stroke();
        targetCtx.beginPath(); targetCtx.arc(p3x, p3y, 5, 0, Math.PI * 2); targetCtx.fill(); targetCtx.stroke();
      }
      targetCtx.restore();
    }

    // 4. 2D Vector & 2-Bone IK
    if (activeMode === 'vector' || activeMode === 'camera') {
      targetCtx.save();
      const rootX = w * 0.24;
      const rootY = h * 0.3;
      const targetX = w * 0.54 + cosWave * 48;
      const targetY = h * 0.64 + wave * 28;
      const l1 = 84;
      const l2 = 78;
      const dx = targetX - rootX;
      const dy = targetY - rootY;
      const dist = Math.min(l1 + l2 - 2, Math.max(16, Math.hypot(dx, dy)));
      const cosA = (l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist);
      const baseAngle = Math.atan2(dy, dx);
      const bendAngle = Math.acos(Math.max(-1, Math.min(1, cosA)));
      const elbowX = rootX + Math.cos(baseAngle - bendAngle) * l1;
      const elbowY = rootY + Math.sin(baseAngle - bendAngle) * l1;
      const wristX = rootX + Math.cos(baseAngle) * dist;
      const wristY = rootY + Math.sin(baseAngle) * dist;

      if (!isGhost) {
        targetCtx.fillStyle = 'rgba(6, 182, 212, 0.16)';
        targetCtx.strokeStyle = '#06b6d4';
        targetCtx.lineWidth = 2;
        const radius = 12 + Math.abs(wave) * 22;
        targetCtx.beginPath();
        targetCtx.roundRect(w * 0.66 - 38, h * 0.24, 76, 64, radius);
        targetCtx.fill();
        targetCtx.stroke();
      }

      targetCtx.strokeStyle = tint ?? '#06b6d4';
      targetCtx.lineWidth = 8;
      targetCtx.lineCap = 'round';
      targetCtx.beginPath();
      targetCtx.moveTo(rootX, rootY);
      targetCtx.lineTo(elbowX, elbowY);
      targetCtx.lineTo(wristX, wristY);
      targetCtx.stroke();

      if (!isGhost) {
        targetCtx.fillStyle = '#e4e4e7'; targetCtx.beginPath(); targetCtx.arc(rootX, rootY, 5.5, 0, Math.PI * 2); targetCtx.fill();
        targetCtx.fillStyle = '#f59e0b'; targetCtx.beginPath(); targetCtx.arc(elbowX, elbowY, 5.5, 0, Math.PI * 2); targetCtx.fill();
        targetCtx.fillStyle = '#ef4444'; targetCtx.beginPath(); targetCtx.arc(wristX, wristY, 5.5, 0, Math.PI * 2); targetCtx.fill();
      }
      targetCtx.restore();
    }

    // 5. Motion Graphics Title Card (simple geometric graphic + fast stroke, zero per-frame font shaping)
    if (activeMode === 'motion' || activeMode === 'camera') {
      targetCtx.save();
      const cardX = w * 0.5;
      const cardY = h * 0.48 + wave * 14;
      targetCtx.translate(cardX, cardY);
      targetCtx.rotate(wave * 0.03);
      if (isGhost) {
        targetCtx.strokeStyle = tint!;
        targetCtx.lineWidth = 1.5;
        targetCtx.beginPath();
        targetCtx.roundRect(-142, -38, 284, 76, 14);
        targetCtx.stroke();
      } else {
        targetCtx.fillStyle = 'rgba(245, 158, 11, 0.16)';
        targetCtx.strokeStyle = '#f59e0b';
        targetCtx.lineWidth = 2;
        targetCtx.beginPath();
        targetCtx.roundRect(-142, -38, 284, 76, 14);
        targetCtx.fill();
        targetCtx.stroke();

        targetCtx.fillStyle = '#ef4444';
        targetCtx.fillRect(-116, 16, 90 + (wave + 1) * 70, 4);

        targetCtx.fillStyle = isLight ? '#141518' : '#f2f2f5';
        targetCtx.font = '800 22px sans-serif';
        targetCtx.textAlign = 'center';
        targetCtx.textBaseline = 'middle';
        targetCtx.fillText('KINEDRA STUDIO', 0, -4);
      }
      targetCtx.restore();
    }

    targetCtx.restore();
  };

  // Onion skin renders ONLY when integer frame or mode changes (12-24x/sec instead of 120x/sec!)
  const renderOnionLayer = (discreteFrame: number) => {
    octx.clearRect(0, 0, onionCanvas.width, onionCanvas.height);
    if (!onionSkin) return;
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    const prevF = (discreteFrame - 1 + totalFrames) % totalFrames;
    const nextF = (discreteFrame + 1) % totalFrames;
    drawLayerScene(octx, prevF, '#ef4444', isLight);
    drawLayerScene(octx, nextF, '#3b82f6', isLight);
  };

  const renderMainLayer = () => {
    const w = canvas.width;
    const h = canvas.height;
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    ctx.clearRect(0, 0, w, h);

    drawLayerScene(ctx, continuousFrame, undefined, isLight);

    if (userStrokes.length > 0) {
      ctx.save();
      ctx.strokeStyle = '#3b82f6';
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const stroke of userStrokes) {
        if (stroke.length < 2) continue;
        ctx.beginPath();
        ctx.moveTo(stroke[0].x, stroke[0].y);
        for (let i = 1; i < stroke.length; i++) ctx.lineTo(stroke[i].x, stroke[i].y);
        ctx.stroke();
      }
      ctx.restore();
    }

    if (hoverPos) {
      ctx.save();
      ctx.strokeStyle = isLight ? 'rgba(20,21,24,0.65)' : 'rgba(242,242,245,0.7)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(hoverPos.x, hoverPos.y, 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (activeMode === 'camera') {
      ctx.save();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([8, 6]);
      ctx.strokeRect(18, 14, w - 36, h - 28);
      ctx.setLineDash([]);
      ctx.restore();
    }
  };

  const toCoords = (e: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  canvas.addEventListener('pointerdown', (e) => {
    const pt = toCoords(e);
    hoverPos = pt;
    canvas.setPointerCapture(e.pointerId);
    activeUserStroke = [pt];
    userStrokes.push(activeUserStroke);
    updateStaticControls();
    renderMainLayer();
  });

  canvas.addEventListener('pointermove', (e) => {
    const pt = toCoords(e);
    hoverPos = pt;
    if (activeUserStroke) activeUserStroke.push(pt);
    if (!isPlaying || !isVisible || !motionEnabledFn()) renderMainLayer();
  });

  const endDraw = () => {
    activeUserStroke = null;
  };
  canvas.addEventListener('pointerup', endDraw);
  canvas.addEventListener('pointercancel', endDraw);
  canvas.addEventListener('pointerleave', () => {
    hoverPos = null;
    if (!isPlaying || !isVisible || !motionEnabledFn()) renderMainLayer();
  });

  const scheduleLoop = () => {
    if (rafId === 0 && isPlaying && isVisible && motionEnabledFn()) {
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
    if (!isPlaying || !isVisible || !motionEnabledFn()) return;
    const dt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000));
    lastNow = now;
    continuousFrame = (continuousFrame + dt * (fps * 0.45)) % totalFrames;
    updatePlayheadColumnOnly(Math.floor(continuousFrame));
    renderMainLayer();
    if (isPlaying && isVisible && motionEnabledFn()) {
      rafId = requestAnimationFrame(loop);
    }
  };

  modePills.forEach((pill) => {
    pill.addEventListener('click', () => {
      const m = pill.dataset.heroMode as ModeId;
      if (MODE_ORDER.includes(m)) {
        activeMode = m;
        updateStaticControls();
        renderOnionLayer(Math.floor(continuousFrame));
        renderMainLayer();
      }
    });
  });

  toolBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const tool = btn.dataset.heroTool || 'brush';
      activeTool = tool;
      if (tool === 'pen') activeMode = 'vector';
      else if (tool === 'text') activeMode = 'motion';
      else if (tool === 'brush' || tool === 'fill') activeMode = 'raster';
      updateStaticControls();
      renderOnionLayer(Math.floor(continuousFrame));
      renderMainLayer();
    });
  });

  frameCells.forEach((cell) => {
    cell.addEventListener('click', () => {
      const f = Number(cell.dataset.heroFrame);
      if (!Number.isNaN(f)) {
        isPlaying = false;
        stopLoop();
        continuousFrame = f;
        updatePlayheadColumnOnly(f);
        updateStaticControls();
        renderOnionLayer(f);
        renderMainLayer();
      }
    });
  });

  playBtn.addEventListener('click', () => {
    isPlaying = !isPlaying;
    updateStaticControls();
    if (isPlaying) scheduleLoop();
    else stopLoop();
  });

  prevBtn?.addEventListener('click', () => {
    isPlaying = false;
    stopLoop();
    const f = (Math.floor(continuousFrame) - 1 + totalFrames) % totalFrames;
    continuousFrame = f;
    updatePlayheadColumnOnly(f);
    updateStaticControls();
    renderOnionLayer(f);
    renderMainLayer();
  });

  nextBtn?.addEventListener('click', () => {
    isPlaying = false;
    stopLoop();
    const f = (Math.floor(continuousFrame) + 1) % totalFrames;
    continuousFrame = f;
    updatePlayheadColumnOnly(f);
    updateStaticControls();
    renderOnionLayer(f);
    renderMainLayer();
  });

  onionBtn.addEventListener('click', () => {
    onionSkin = !onionSkin;
    updateStaticControls();
    renderOnionLayer(Math.floor(continuousFrame));
    renderMainLayer();
  });

  clearInkBtn?.addEventListener('click', () => {
    userStrokes = [];
    updateStaticControls();
    renderMainLayer();
  });

  fpsInput.addEventListener('change', () => {
    fps = Math.max(1, Math.min(60, Number(fpsInput.value) || 24));
    fpsInput.value = String(fps);
  });

  const observer = new IntersectionObserver(
    (entries) => {
      isVisible = entries[0]?.isIntersecting ?? true;
      if (isVisible) scheduleLoop();
      else stopLoop();
    },
    { threshold: 0.05 }
  );
  observer.observe(container);

  const onMotionToggle = () => {
    if (motionEnabledFn() && isPlaying && isVisible) scheduleLoop();
    else stopLoop();
  };
  const onThemeChange = () => {
    renderOnionLayer(Math.floor(continuousFrame));
    renderMainLayer();
  };
  window.addEventListener('kinedra-theme-change', onThemeChange);
  window.addEventListener('kinedra-motion-change', onMotionToggle);

  updateStaticControls();
  updatePlayheadColumnOnly(Math.floor(continuousFrame));
  renderOnionLayer(Math.floor(continuousFrame));
  renderMainLayer();
  scheduleLoop();

  return {
    destroy() {
      stopLoop();
      observer.disconnect();
      window.removeEventListener('kinedra-theme-change', onThemeChange);
      window.removeEventListener('kinedra-motion-change', onMotionToggle);
    },
  };
}
