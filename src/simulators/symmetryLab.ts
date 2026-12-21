export interface SymmetryLabController {
  destroy(): void;
}

type SymmetryAxis = 'none' | 'x' | 'y' | 'both';

export function initSymmetryLab(section: HTMLElement): SymmetryLabController {
  const canvas = section.querySelector<HTMLCanvasElement>('#symmetry-canvas');
  const clearBtn = section.querySelector<HTMLButtonElement>('#symmetry-clear-btn');
  const sizeInput = section.querySelector<HTMLInputElement>('#symmetry-brush-size');
  const sizeOut = section.querySelector<HTMLElement>('#symmetry-size-out');
  const axisBtns = Array.from(section.querySelectorAll<HTMLButtonElement>('[data-sym-axis]'));

  if (!canvas || !clearBtn || !sizeInput || !sizeOut) {
    return { destroy() {} };
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return { destroy() {} };

  let symmetry: SymmetryAxis = 'both';
  let brushSize = 6;
  let drawing = false;
  let hoverPos: { x: number; y: number } | null = null;
  let strokes: Array<{ color: string; size: number; pts: Array<{ x: number; y: number }> }> = [
    {
      color: '#3b82f6',
      size: 6,
      pts: [
        { x: 180, y: 110 },
        { x: 215, y: 145 },
        { x: 245, y: 120 },
        { x: 268, y: 168 },
      ],
    },
  ];

  const getMirrored = (x: number, y: number): Array<{ x: number; y: number }> => {
    const w = canvas.width;
    const h = canvas.height;
    const res = [{ x, y }];
    if (symmetry === 'x' || symmetry === 'both') res.push({ x: w - x, y });
    if (symmetry === 'y' || symmetry === 'both') res.push({ x, y: h - y });
    if (symmetry === 'both') res.push({ x: w - x, y: h - y });
    return res;
  };

  const draw = () => {
    const w = canvas.width;
    const h = canvas.height;
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = isLight ? '#f9fafb' : '#111216';
    ctx.fillRect(0, 0, w, h);

    // Axis guides
    ctx.save();
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.55)';
    ctx.lineWidth = 1.25;
    ctx.setLineDash([6, 6]);
    if (symmetry === 'x' || symmetry === 'both') {
      ctx.beginPath();
      ctx.moveTo(w / 2, 0);
      ctx.lineTo(w / 2, h);
      ctx.stroke();
    }
    if (symmetry === 'y' || symmetry === 'both') {
      ctx.beginPath();
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.stroke();
    }
    ctx.restore();

    // Render strokes with active symmetry
    for (const s of strokes) {
      if (s.pts.length < 2) continue;
      const copies = getMirrored(s.pts[0].x, s.pts[0].y).length;
      for (let c = 0; c < copies; c++) {
        ctx.save();
        ctx.strokeStyle = s.color;
        ctx.lineWidth = s.size;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        s.pts.forEach((pt, idx) => {
          const m = getMirrored(pt.x, pt.y)[c];
          if (idx === 0) ctx.moveTo(m.x, m.y);
          else ctx.lineTo(m.x, m.y);
        });
        ctx.stroke();
        ctx.restore();
      }
    }

    // Live size-accurate cursor ring
    if (hoverPos) {
      ctx.save();
      ctx.strokeStyle = isLight ? 'rgba(20, 21, 24, 0.75)' : 'rgba(242, 242, 245, 0.8)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(hoverPos.x, hoverPos.y, Math.max(2, brushSize / 2), 0, Math.PI * 2);
      ctx.stroke();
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
    drawing = true;
    hoverPos = toCoords(e);
    canvas.setPointerCapture(e.pointerId);
    strokes.push({ color: '#60a5fa', size: brushSize, pts: [hoverPos] });
    draw();
  });

  canvas.addEventListener('pointermove', (e) => {
    hoverPos = toCoords(e);
    if (drawing) {
      const current = strokes[strokes.length - 1];
      if (current) current.pts.push(hoverPos);
    }
    draw();
  });

  canvas.addEventListener('pointerleave', () => {
    hoverPos = null;
    draw();
  });

  const end = () => {
    drawing = false;
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);

  axisBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      symmetry = btn.dataset.symAxis as SymmetryAxis;
      axisBtns.forEach((b) => {
        const active = b.dataset.symAxis === symmetry;
        b.setAttribute('aria-pressed', String(active));
        b.classList.toggle('btn--active', active);
      });
      draw();
    });
  });

  sizeInput.addEventListener('input', () => {
    brushSize = Number(sizeInput.value);
    sizeOut.textContent = `${brushSize}px`;
  });

  clearBtn.addEventListener('click', () => {
    strokes = [];
    draw();
  });

  const onTheme = () => draw();
  window.addEventListener('kinedra-theme-change', onTheme);
  draw();

  return {
    destroy() {
      window.removeEventListener('kinedra-theme-change', onTheme);
    },
  };
}
