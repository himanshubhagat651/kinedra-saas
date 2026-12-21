export interface CurvesTimelineController {
  destroy(): void;
}

type EasingPreset = 'linear' | 'easeIn' | 'easeOut' | 'easeInOut' | 'stepped' | 'cubic';

const PRESETS: Record<Exclude<EasingPreset, 'cubic' | 'stepped'>, [number, number, number, number]> = {
  linear: [0, 0, 1, 1],
  easeIn: [0.42, 0, 1, 1],
  easeOut: [0, 0, 0.58, 1],
  easeInOut: [0.42, 0, 0.58, 1],
};

export function initCurvesAndTimeline(
  section: HTMLElement,
  motionEnabledFn: () => boolean
): CurvesTimelineController {
  const presetSelect = section.querySelector<HTMLSelectElement>('#curve-preset-select');
  const svg = section.querySelector<SVGSVGElement>('#interactive-curve-svg');
  const curvePath = section.querySelector<SVGPathElement>('#curve-svg-path');
  const line1 = section.querySelector<SVGLineElement>('#curve-line-1');
  const line2 = section.querySelector<SVGLineElement>('#curve-line-2');
  const handle1 = section.querySelector<SVGCircleElement>('#curve-handle-1');
  const handle2 = section.querySelector<SVGCircleElement>('#curve-handle-2');
  const readout = section.querySelector<HTMLElement>('#curve-values-readout');
  const puck = section.querySelector<HTMLElement>('#curve-preview-puck');
  const previewTrack = section.querySelector<HTMLElement>('#curve-preview-track');

  const waveTrack = section.querySelector<HTMLElement>('#waveform-bars');
  const waveBars = Array.from(section.querySelectorAll<HTMLElement>('[data-wave-frame]'));
  const audioFrameLabel = section.querySelector<HTMLElement>('#audio-scrub-frame');
  const muteBtn = section.querySelector<HTMLButtonElement>('#audio-mute-btn');
  const onionBeforeInput = section.querySelector<HTMLInputElement>('#onion-before-range');
  const onionAfterInput = section.querySelector<HTMLInputElement>('#onion-after-range');
  const onionReadout = section.querySelector<HTMLElement>('#onion-range-readout');

  let mode: EasingPreset = 'easeInOut';
  let cp: [number, number, number, number] = [0.42, 0, 0.58, 1];
  let draggingHandle: 1 | 2 | null = null;
  let isVisible = false;
  let puckAnim: Animation | null = null;
  let cachedTravel = previewTrack ? Math.max(120, previewTrack.clientWidth - 52) : 240;

  let scrubFrame = 11;
  let audioMuted = false;
  let audioCtx: AudioContext | null = null;

  // Run puck animation 100% on the GPU compositor thread via Web Animations API (zero JS rAF loop!)
  const startOrUpdatePuckAnimation = () => {
    if (!puck) return;
    puckAnim?.cancel();
    if (!motionEnabledFn() || !isVisible) return;

    const clampedY1 = Math.max(0, Math.min(1, cp[1]));
    const clampedY2 = Math.max(0, Math.min(1, cp[3]));
    const easingStr =
      mode === 'stepped'
        ? 'steps(2, end)'
        : `cubic-bezier(${cp[0].toFixed(3)}, ${clampedY1.toFixed(3)}, ${cp[2].toFixed(3)}, ${clampedY2.toFixed(3)})`;

    puckAnim = puck.animate(
      [
        { transform: 'translate3d(0px, 0, 0)' },
        { transform: `translate3d(${cachedTravel}px, 0, 0)` },
      ],
      {
        duration: 1500,
        iterations: Infinity,
        direction: 'alternate',
        easing: easingStr,
      }
    );
  };

  const trackResizeObserver =
    previewTrack && typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(() => {
          cachedTravel = Math.max(120, previewTrack.clientWidth - 52);
          startOrUpdatePuckAnimation();
        })
      : null;
  if (previewTrack && trackResizeObserver) trackResizeObserver.observe(previewTrack);

  const updateCurveVisuals = () => {
    if (!curvePath || !line1 || !line2 || !handle1 || !handle2 || !readout) return;
    const x1 = 16 + cp[0] * 248;
    const y1 = 148 - cp[1] * 124;
    const x2 = 16 + cp[2] * 248;
    const y2 = 148 - cp[3] * 124;

    line1.setAttribute('x2', x1.toFixed(1));
    line1.setAttribute('y2', y1.toFixed(1));
    line2.setAttribute('x2', x2.toFixed(1));
    line2.setAttribute('y2', y2.toFixed(1));
    handle1.setAttribute('cx', x1.toFixed(1));
    handle1.setAttribute('cy', y1.toFixed(1));
    handle2.setAttribute('cx', x2.toFixed(1));
    handle2.setAttribute('cy', y2.toFixed(1));

    if (mode === 'stepped') {
      curvePath.setAttribute('d', 'M 16 148 L 264 148 L 264 24');
      handle1.style.opacity = '0.25';
      handle2.style.opacity = '0.25';
      readout.textContent = 'Stepped (Hold)';
    } else {
      curvePath.setAttribute('d', `M 16 148 C ${x1.toFixed(1)} ${y1.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}, 264 24`);
      handle1.style.opacity = '1';
      handle2.style.opacity = '1';
      readout.textContent = `cubic-bezier(${cp.map((n) => n.toFixed(2)).join(', ')})`;
    }
    startOrUpdatePuckAnimation();
  };

  if (presetSelect) {
    presetSelect.addEventListener('change', () => {
      mode = presetSelect.value as EasingPreset;
      if (mode !== 'cubic' && mode !== 'stepped') {
        cp = [...PRESETS[mode]];
      }
      updateCurveVisuals();
    });
  }

  if (svg) {
    svg.addEventListener('pointerdown', (e) => {
      const h = (e.target as Element).getAttribute('data-handle');
      if (h === '1' || h === '2') {
        draggingHandle = Number(h) as 1 | 2;
        svg.setPointerCapture(e.pointerId);
      }
    });

    svg.addEventListener('pointermove', (e) => {
      if (!draggingHandle) return;
      const rect = svg.getBoundingClientRect();
      const vx = ((e.clientX - rect.left) / rect.width) * 280;
      const vy = ((e.clientY - rect.top) / rect.height) * 172;
      const nx = Math.max(0, Math.min(1, (vx - 16) / 248));
      const ny = Math.max(0, Math.min(1, (148 - vy) / 124));
      if (draggingHandle === 1) {
        cp[0] = nx;
        cp[1] = ny;
      } else {
        cp[2] = nx;
        cp[3] = ny;
      }
      mode = 'cubic';
      if (presetSelect) presetSelect.value = 'cubic';
      updateCurveVisuals();
    });

    const release = () => {
      draggingHandle = null;
    };
    svg.addEventListener('pointerup', release);
    svg.addEventListener('pointercancel', release);
  }

  const playScrubBlip = (frameIdx: number) => {
    if (audioMuted) return;
    try {
      const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return;
      if (!audioCtx) audioCtx = new AudioCtor();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = 180 + (frameIdx % 12) * 28;
      gain.gain.setValueAtTime(0.05, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.045);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.05);
    } catch {
      // ignore if audio blocked
    }
  };

  const updateWaveformUI = () => {
    waveBars.forEach((bar, idx) => {
      bar.classList.toggle('is-active', idx === scrubFrame);
    });
    if (audioFrameLabel) {
      audioFrameLabel.textContent = `Frame ${scrubFrame + 1} / ${waveBars.length} (${((scrubFrame / 24) * 1000).toFixed(0)}ms)`;
    }
  };

  if (waveTrack) {
    let scrubbing = false;
    const scrubAtPointer = (clientX: number) => {
      const rect = waveTrack.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(0.999, (clientX - rect.left) / rect.width));
      const nextFrame = Math.floor(ratio * waveBars.length);
      if (nextFrame !== scrubFrame) {
        scrubFrame = nextFrame;
        updateWaveformUI();
        playScrubBlip(scrubFrame);
      }
    };
    waveTrack.addEventListener('pointerdown', (e) => {
      scrubbing = true;
      waveTrack.setPointerCapture(e.pointerId);
      scrubAtPointer(e.clientX);
    });
    waveTrack.addEventListener('pointermove', (e) => {
      if (scrubbing) scrubAtPointer(e.clientX);
    });
    waveTrack.addEventListener('pointerup', () => {
      scrubbing = false;
    });
  }

  if (muteBtn) {
    muteBtn.addEventListener('click', () => {
      audioMuted = !audioMuted;
      muteBtn.textContent = audioMuted ? 'Unmute Audio' : 'Mute Audio';
      muteBtn.classList.toggle('btn--active', audioMuted);
    });
  }

  const updateOnionReadout = () => {
    if (!onionBeforeInput || !onionAfterInput || !onionReadout) return;
    onionReadout.textContent = `${onionBeforeInput.value} before / ${onionAfterInput.value} after`;
  };
  onionBeforeInput?.addEventListener('input', updateOnionReadout);
  onionAfterInput?.addEventListener('input', updateOnionReadout);

  const observer = new IntersectionObserver(
    (entries) => {
      isVisible = entries[0]?.isIntersecting ?? false;
      startOrUpdatePuckAnimation();
    },
    { threshold: 0.05 }
  );
  observer.observe(section);

  const onMotionChange = () => startOrUpdatePuckAnimation();
  window.addEventListener('kinedra-motion-change', onMotionChange);

  updateCurveVisuals();
  updateWaveformUI();
  updateOnionReadout();

  return {
    destroy() {
      puckAnim?.cancel();
      observer.disconnect();
      trackResizeObserver?.disconnect();
      window.removeEventListener('kinedra-motion-change', onMotionChange);
      if (audioCtx) {
        audioCtx.close().catch(() => {});
      }
    },
  };
}
