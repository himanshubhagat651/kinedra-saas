import './styles/tokens.css';
import './styles/motion.css';
import './styles/layout.css';

import {
  ASPECT_PRESETS,
  DEFAULT_SWATCHES,
  EXPORT_FORMATS,
  FAQS,
  KINEDRA_APP_URL,
  MODES,
  TOOL_SHORTCUTS,
  brandLogoSvg,
} from './data/kinedraData';
import { initHeroStage } from './simulators/heroStage';
import { initModeLab } from './simulators/modeLab';
import { initSymmetryLab } from './simulators/symmetryLab';
import { initCurvesAndTimeline } from './simulators/curvesAndTimeline';

const WAVE_PEAKS = [
  0.22, 0.45, 0.78, 0.92, 0.56, 0.31, 0.18, 0.64, 0.88, 0.72, 0.41, 0.25,
  0.54, 0.83, 0.96, 0.68, 0.37, 0.21, 0.48, 0.74, 0.61, 0.35, 0.16, 0.49,
  0.86, 0.91, 0.58, 0.29, 0.66, 0.79, 0.44, 0.22, 0.38, 0.52, 0.28, 0.15,
];

function renderPage(): string {
  const heroModesMarkup = MODES.map(
    (m) => `
      <button
        type="button"
        class="mode-pill"
        data-hero-mode="${m.id}"
        aria-pressed="${m.id === 'vector' ? 'true' : 'false'}"
      >
        <span class="mode-dot" style="background:${m.color};"></span>
        <span>${m.tabLabel}</span>
      </button>
    `
  ).join('');

  const heroRasterFrames = Array.from({ length: 16 }, (_, idx) => {
    const isCel = idx === 0 || idx === 3 || idx === 7 || idx === 11;
    const isHoldStart = idx === 3 || idx === 7 || idx === 11;
    const isHoldMid = idx === 4 || idx === 8 || idx === 12;
    const isHoldEnd = idx === 5 || idx === 9 || idx === 13;
    const holdSpan = isHoldStart
      ? '<span class="cel-hold-span cel-hold-span--start" aria-hidden="true"></span>'
      : isHoldMid
        ? '<span class="cel-hold-span" aria-hidden="true"></span>'
        : isHoldEnd
          ? '<span class="cel-hold-span cel-hold-span--end" aria-hidden="true"></span>'
          : '';
    const dot = isCel ? '<span class="scrubber-cel" aria-hidden="true"></span>' : '';
    return `
      <button
        type="button"
        class="scrubber-cell ${idx === 3 ? 'is-current' : ''}"
        data-hero-frame="${idx}"
        aria-label="Raster track frame ${idx + 1}"
        aria-current="${idx === 3 ? 'true' : 'false'}"
      >${holdSpan}${dot}</button>
    `;
  }).join('');

  const heroRigFrames = Array.from({ length: 16 }, (_, idx) => {
    const isKey = idx === 0 || idx === 5 || idx === 10 || idx === 14;
    const dot = isKey ? '<span class="scrubber-key" aria-hidden="true"></span>' : '';
    return `
      <button
        type="button"
        class="scrubber-cell ${idx === 3 ? 'is-current' : ''}"
        data-hero-frame="${idx}"
        aria-label="Rig track frame ${idx + 1}"
      >${dot}</button>
    `;
  }).join('');

  const heroAudioFrames = Array.from({ length: 16 }, (_, idx) => {
    const amp = [0.28, 0.56, 0.85, 0.94, 0.62, 0.36, 0.44, 0.78, 0.92, 0.58, 0.32, 0.68, 0.86, 0.52, 0.35, 0.22][idx];
    return `
      <button
        type="button"
        class="scrubber-cell mini-audio-cell ${idx === 3 ? 'is-current' : ''}"
        data-hero-frame="${idx}"
        aria-label="Audio track frame ${idx + 1}"
      ><span class="mini-audio-bar" style="block-size:${Math.round(amp * 76)}%;" aria-hidden="true"></span></button>
    `;
  }).join('');

  const modeTabsMarkup = MODES.map(
    (m, idx) => `
      <button
        type="button"
        role="tab"
        id="tab-${m.id}"
        class="mode-tab"
        data-mode-tab="${m.id}"
        aria-selected="${idx === 0 ? 'true' : 'false'}"
        tabindex="${idx === 0 ? '0' : '-1'}"
      >
        <span class="mode-dot" style="background:${m.color};"></span>
        <span>${m.tabLabel}</span>
      </button>
    `
  ).join('');

  const shortcutsTableMarkup = TOOL_SHORTCUTS.map(
    (row) => `
      <tr>
        <td><span class="kbd">${row.key}</span></td>
        <td><strong>${row.tool}</strong></td>
        <td style="color:var(--ink-muted);">${row.detail}</td>
      </tr>
    `
  ).join('');

  const waveBarsMarkup = WAVE_PEAKS.map(
    (peak, idx) => `
      <span
        class="wave-bar ${idx === 11 ? 'is-active' : ''}"
        data-wave-frame="${idx}"
        style="block-size:${Math.round(peak * 100)}%;"
      ></span>
    `
  ).join('');

  const presetMarkup = ASPECT_PRESETS.map(
    (p, idx) => `
      <button
        type="button"
        class="preset-btn"
        data-aspect-preset="${p.id}"
        aria-pressed="${idx === 0 ? 'true' : 'false'}"
      >
        <strong style="font-size:0.88rem;">${p.label}</strong>
        <span class="tabular" style="font-size:0.8rem;color:var(--ink-muted);">${p.dims}</span>
      </button>
    `
  ).join('');

  const swatchesMarkup = DEFAULT_SWATCHES.map(
    (hex, idx) => `
      <button
        type="button"
        class="swatch-chip"
        data-swatch-hex="${hex}"
        aria-label="Select color ${hex}"
        aria-pressed="${idx === 4 ? 'true' : 'false'}"
        style="background:${hex};"
      ></button>
    `
  ).join('');

  const exportsMarkup = EXPORT_FORMATS.map(
    (ex) => `
      <article class="export-cell">
        <div class="export-ext tabular">${ex.ext}</div>
        <div style="font-weight:600;font-size:0.94rem;">${ex.name}</div>
        <p class="export-desc">${ex.detail}</p>
      </article>
    `
  ).join('');

  const faqMarkup = FAQS.map(
    (item) => `
      <details class="faq-item" name="kinedra-faq">
        <summary>${item.q}</summary>
        <p>${item.a}</p>
      </details>
    `
  ).join('');

  return `
    <header class="site-header">
      <div class="container header-inner">
        <a href="#hero" class="brand-link">
          ${brandLogoSvg(26)}
          <span>KineDra</span>
        </a>

        <nav aria-label="Primary">
          <ul class="nav-list">
            <li><a href="#modes" class="nav-link">Six Modes</a></li>
            <li><a href="#tools" class="nav-link">Drawing & Symmetry</a></li>
            <li><a href="#timeline-curves" class="nav-link">Timeline & Audio</a></li>
            <li><a href="#workflow" class="nav-link">Gallery & Sync</a></li>
            <li><a href="#platforms" class="nav-link">Export & Download</a></li>
          </ul>
        </nav>

        <div class="header-actions">
          <button type="button" class="btn btn--ghost btn--sm btn-hide-mobile" id="theme-toggle-btn">
            Light Theme
          </button>
          <button type="button" class="btn btn--ghost btn--sm btn-hide-mobile" id="open-shortcuts-btn" aria-label="Keyboard shortcuts reference">
            ?
          </button>
          <button type="button" class="btn btn--ghost btn--sm mobile-menu-btn" id="open-mobile-nav-btn" aria-label="Open menu">
            Menu
          </button>
        </div>
      </div>
    </header>

    <main id="main-content" tabindex="-1">
      <section id="hero" class="hero-band">
        <div class="kinetic-backdrop" id="kinetic-backdrop" aria-hidden="true">
          <div class="kinetic-track kinetic-track--forward">
            <div class="kinetic-track__inner">
              <span>2D RASTER</span>
              <span>PIXEL ART</span>
              <span>2-BONE IK</span>
              <span>2D RASTER</span>
              <span>PIXEL ART</span>
              <span>2-BONE IK</span>
            </div>
          </div>
          <div class="kinetic-track kinetic-track--reverse kinetic-track--solid">
            <div class="kinetic-track__inner">
              <span>THREE.JS 3D</span>
              <span>MOTION TYPE</span>
              <span>2D CAMERA</span>
              <span>THREE.JS 3D</span>
              <span>MOTION TYPE</span>
              <span>2D CAMERA</span>
            </div>
          </div>
        </div>

        <div class="container hero-grid">
          <div class="hero-reveal">
            <h1 class="hero-title">Six animation worlds. One unified timeline.</h1>
            <p class="hero-lead">
              Draw frame-by-frame raster cels, snap crisp pixel art, rig 2-bone IK vector limbs, stage kinetic typography, orbit three.js 3D models, and direct animated 2D cameras inside one instant studio.
            </p>
            <div class="hero-cta-row">
              <a href="${KINEDRA_APP_URL}" target="_blank" rel="noopener noreferrer" class="btn btn--primary">
                Try Web Studio
              </a>
              <a href="#platform-windows" class="btn">Windows v0.1.0</a>
              <a href="#platform-macos" class="btn">macOS DMG</a>
            </div>
            <dl class="hero-facts">
              <div>
                <dt>Timeline Range</dt>
                <dd class="tabular">1–60 FPS + Audio Scrub</dd>
              </div>
              <div>
                <dt>Exports</dt>
                <dd>JSON, PNG, ZIP, GIF, WebM, HTML</dd>
              </div>
              <div>
                <dt>Runtime</dt>
                <dd>Single-file Web + Desktop</dd>
              </div>
            </dl>
          </div>

          <div class="studio-shell hero-reveal hero-reveal--delayed" id="hero-studio-shell">
            <div class="studio-topbar">
              <div class="studio-mode-pills" role="group" aria-label="Preview layer mode">
                ${heroModesMarkup}
              </div>
              <span class="tabular" style="font-size:0.78rem;color:var(--ink-muted);" id="hero-frame-readout">4 / 16</span>
            </div>

            <div class="studio-viewport">
              <div class="studio-tool-rail" role="group" aria-label="Studio tool rail">
                <button type="button" class="tool-rail-btn" data-hero-tool="select" title="Move / Transform / Orbit (V)" aria-label="Move tool (V)" aria-pressed="false">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 3l14 9-7 2-3 7z"/></svg>
                </button>
                <button type="button" class="tool-rail-btn" data-hero-tool="brush" title="Brush (B)" aria-label="Brush tool (B)" aria-pressed="true">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m9.06 11.9 8.07-8.06a2.85 2.85 0 1 1 4.03 4.03l-8.06 8.08"/><path d="M7.07 14.94c-1.66 0-3 1.35-3 3.02 0 1.33-2.5 1.52-2 2.02 1.08 1.1 2.49 2.02 4 2.02 2.2 0 4-1.8 4-4.04a3.01 3.01 0 0 0-3-3.02z"/></svg>
                </button>
                <button type="button" class="tool-rail-btn" data-hero-tool="fill" title="Paint Bucket Fill (G)" aria-label="Paint bucket tool (G)" aria-pressed="false">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m19 11-8-8-8.6 8.6a2 2 0 0 0 0 2.8l5.2 5.2c.8.8 2 .8 2.8 0L19 11Z"/><path d="m5 2 5 5"/><path d="M2 13h15"/><path d="M22 20a2 2 0 1 1-4 0c0-1.6 1.7-2.4 2-4 .3 1.6 2 2.4 2 4Z"/></svg>
                </button>
                <button type="button" class="tool-rail-btn" data-hero-tool="lasso" title="Lasso Select (L)" aria-label="Lasso select tool (L)" aria-pressed="false">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="3 2" aria-hidden="true"><ellipse cx="12" cy="11" rx="8" ry="6"/><path d="M12 17v4"/></svg>
                </button>
                <button type="button" class="tool-rail-btn" data-hero-tool="pen" title="Vector Pen (P)" aria-label="Vector pen tool (P)" aria-pressed="false">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m12 19 7-7 3 3-7 7-3-3z"/><path d="m18 13-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/><circle cx="11" cy="11" r="2"/></svg>
                </button>
                <button type="button" class="tool-rail-btn" data-hero-tool="text" title="Text Tool (T)" aria-label="Text tool (T)" aria-pressed="false">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polyline points="4 7 4 4 20 4 20 7"/><line x1="9" y1="20" x2="15" y2="20"/><line x1="12" y1="4" x2="12" y2="20"/></svg>
                </button>
              </div>
              <div class="studio-canvas-wrap">
                <div class="studio-artboard" id="hero-studio-artboard">
                  <canvas id="hero-onion-canvas" class="studio-canvas-onion" width="600" height="340" aria-hidden="true"></canvas>
                  <canvas id="hero-stage-canvas" class="studio-canvas" width="600" height="340" aria-label="Interactive KineDra multi-mode stage preview"></canvas>
                </div>
                <div class="studio-zoom-pill tabular" aria-hidden="true">960×540 • 100%</div>
                <div class="studio-hud" id="hero-stage-hud"></div>
              </div>
            </div>

            <div class="studio-timeline">
              <div class="timeline-controls">
                <div class="timeline-group">
                  <button type="button" class="btn btn--sm" id="hero-prev-btn" aria-label="Previous frame">Prev</button>
                  <button type="button" class="btn btn--sm btn--primary" id="hero-play-btn">Pause</button>
                  <button type="button" class="btn btn--sm" id="hero-next-btn" aria-label="Next frame">Next</button>
                  <button type="button" class="btn btn--sm btn--active" id="hero-onion-btn" aria-pressed="true">Onion Skin</button>
                  <button type="button" class="btn btn--sm" id="hero-clear-ink-btn">Clear Ink</button>
                </div>
                <div class="timeline-group">
                  <label class="lab-control" for="hero-fps-input">
                    <span>FPS</span>
                    <input type="number" id="hero-fps-input" class="tabular" min="1" max="60" value="24" style="width:54px;" />
                  </label>
                </div>
              </div>
              <div class="timeline-stack">
                <div class="frame-scrubber">
                  <div class="scrubber-label is-active-track" data-track-mode="raster">
                    <span>Ink Cel</span>
                    <span style="color:var(--accent-cel);font-size:0.7rem;">On 2s</span>
                  </div>
                  <div class="scrubber-cells" role="group" aria-label="Scrub Ink Cel track">
                    ${heroRasterFrames}
                  </div>
                </div>
                <div class="frame-scrubber">
                  <div class="scrubber-label" data-track-mode="vector">
                    <span>Hero Rig</span>
                    <span style="color:var(--accent-key);font-size:0.7rem;">IK</span>
                  </div>
                  <div class="scrubber-cells" role="group" aria-label="Scrub Hero Rig track">
                    ${heroRigFrames}
                  </div>
                </div>
                <div class="frame-scrubber">
                  <div class="scrubber-label" data-track-mode="audio">
                    <span>Voice.wav</span>
                    <span style="color:var(--accent-tool-ink);font-size:0.7rem;">WAV</span>
                  </div>
                  <div class="scrubber-cells" role="group" aria-label="Scrub Audio track">
                    ${heroAudioFrames}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="modes" class="band band--deferred">
        <div class="container">
          <div class="band-header">
            <h2 class="band-title">Six dedicated engines sharing one composite stage</h2>
            <p class="band-lead">
              Stack raster ink over a 3D wireframe prop, parent a vector IK character to a 2D camera pan, or animate pixel sprites beside rounded motion title cards without exporting between apps.
            </p>
          </div>

          <div class="modes-tablist" role="tablist" aria-label="KineDra animation modes">
            ${modeTabsMarkup}
          </div>

          <div class="mode-panel-grid" role="tabpanel" aria-labelledby="tab-raster">
            <div class="mode-spec-box">
              <h3 class="mode-spec-title" id="mode-spec-title"></h3>
              <p class="mode-spec-desc" id="mode-spec-desc"></p>
              <ul class="spec-list" id="mode-spec-list"></ul>
            </div>

            <div class="lab-frame">
              <div class="lab-toolbar">
                <div class="lab-controls" id="lab-toolbar-controls"></div>
                <button type="button" class="btn btn--sm" id="lab-reset-btn">Reset Stage</button>
              </div>
              <div class="lab-canvas-wrap">
                <canvas id="mode-lab-canvas" class="lab-canvas" width="640" height="400" aria-label="Interactive mode demonstration canvas"></canvas>
              </div>
              <div class="lab-caption">
                <span id="lab-caption-text"></span>
                <a href="${KINEDRA_APP_URL}" target="_blank" rel="noopener noreferrer" style="color:var(--accent-tool-ink);font-weight:600;text-decoration:none;">
                  Try full mode in KineDra
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="tools" class="band band--deferred">
        <div class="container">
          <div class="band-header">
            <h2 class="band-title">Drawing, selection, symmetry, and touch navigation</h2>
            <p class="band-lead">
              Every tool binds to single-key shortcuts for desktop artists and gesture shortcuts for tablets: pinch-to-zoom (25%–300%), two-finger pan, and two/three-finger tap for Undo and Redo.
            </p>
          </div>

          <div class="tools-workbench">
            <div class="symmetry-stage">
              <div class="lab-toolbar">
                <div class="lab-controls">
                  <button type="button" class="btn btn--sm" data-sym-axis="none" aria-pressed="false">Mirror: Off</button>
                  <button type="button" class="btn btn--sm" data-sym-axis="x" aria-pressed="false">Mirror X</button>
                  <button type="button" class="btn btn--sm" data-sym-axis="y" aria-pressed="false">Mirror Y</button>
                  <button type="button" class="btn btn--sm btn--active" data-sym-axis="both" aria-pressed="true">Mirror XY</button>
                </div>
                <div class="lab-controls">
                  <label class="lab-control" for="symmetry-brush-size">
                    <span>Size <strong class="tabular" id="symmetry-size-out">6px</strong></span>
                    <input type="range" id="symmetry-brush-size" min="2" max="24" value="6" style="width:76px;" />
                  </label>
                  <button type="button" class="btn btn--sm" id="symmetry-clear-btn">Clear</button>
                </div>
              </div>
              <div class="lab-canvas-wrap">
                <canvas id="symmetry-canvas" class="lab-canvas" width="560" height="350" aria-label="Interactive symmetry drawing canvas"></canvas>
              </div>
              <div class="lab-caption">
                <span>Draw anywhere to test live axis symmetry guides.</span>
                <span class="tabular">Zoom 25%–300% • Middle-drag pan</span>
              </div>
            </div>

            <div class="tool-specs-column">
              <div class="table-wrap">
                <table class="tool-shortcut-table">
                  <thead>
                    <tr>
                      <th scope="col">Key</th>
                      <th scope="col">Tool</th>
                      <th scope="col">Capability</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${shortcutsTableMarkup}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="timeline-curves" class="band band--deferred">
        <div class="container">
          <div class="band-header">
            <h2 class="band-title">Timeline rigging, Bezier curves, filters, and lip-sync audio</h2>
            <p class="band-lead">
              Extend cel exposures by dragging edges or applying On 2s, sculpt custom timing handles in the graph editor, stack parent–child rigs with blend modes, and scrub audio frame-by-frame.
            </p>
          </div>

          <div class="curves-split">
            <div class="curve-panel">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:0.75rem;flex-wrap:wrap;">
                <h3 style="font-family:var(--font-display);font-size:1.25rem;margin:0;">Interactive Bezier Graph Editor</h3>
                <label class="lab-control" for="curve-preset-select">
                  <span>Preset</span>
                  <select id="curve-preset-select">
                    <option value="linear">Linear</option>
                    <option value="easeIn">Ease In</option>
                    <option value="easeOut">Ease Out</option>
                    <option value="easeInOut" selected>Ease In/Out</option>
                    <option value="stepped">Stepped (Hold)</option>
                    <option value="cubic">Custom Bezier</option>
                  </select>
                </label>
              </div>

              <div class="curve-svg-wrap">
                <svg id="interactive-curve-svg" class="curve-svg" viewBox="0 0 280 172" role="img" aria-label="Interactive cubic bezier timing curve with draggable control handles">
                  <line x1="16" y1="148" x2="264" y2="24" stroke="var(--rule-strong)" stroke-dasharray="4 4" stroke-width="1" />
                  <line id="curve-line-1" x1="16" y1="148" x2="120" y2="148" stroke="var(--ink-muted)" stroke-width="1.2" />
                  <line id="curve-line-2" x1="264" y1="24" x2="160" y2="24" stroke="var(--ink-muted)" stroke-width="1.2" />
                  <path id="curve-svg-path" d="M 16 148 C 120 148, 160 24, 264 24" fill="none" stroke="var(--accent-tool-ink)" stroke-width="3" />
                  <circle id="curve-handle-1" class="curve-handle" cx="120" cy="148" r="8" fill="var(--accent-key)" stroke="#ffffff" stroke-width="2" data-handle="1" />
                  <circle id="curve-handle-2" class="curve-handle" cx="160" cy="24" r="8" fill="var(--accent-key)" stroke="#ffffff" stroke-width="2" data-handle="2" />
                </svg>
              </div>

              <div style="display:flex;justify-content:space-between;align-items:center;font-size:0.84rem;color:var(--ink-muted);">
                <span>Drag the amber handles to test custom interpolation</span>
                <span class="tabular" id="curve-values-readout">cubic-bezier(0.42, 0.00, 0.58, 1.00)</span>
              </div>

              <div class="curve-preview-track" id="curve-preview-track" aria-hidden="true">
                <div class="curve-preview-puck" id="curve-preview-puck"></div>
              </div>
            </div>

            <div class="timeline-panel">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:0.75rem;flex-wrap:wrap;">
                <h3 style="font-family:var(--font-display);font-size:1.25rem;margin:0;">Audio Waveform & Lip-Sync Scrub</h3>
                <div style="display:flex;align-items:center;gap:0.6rem;">
                  <span class="tabular" style="font-size:0.84rem;color:var(--ink-muted);" id="audio-scrub-frame">Frame 12 / 36</span>
                  <button type="button" class="btn btn--sm" id="audio-mute-btn">Mute Audio</button>
                </div>
              </div>

              <div class="audio-waveform">
                <div class="waveform-bars" id="waveform-bars" role="group" aria-label="Scrub audio timeline waveform">
                  ${waveBarsMarkup}
                </div>
                <div style="display:flex;justify-content:space-between;font-size:0.82rem;color:var(--ink-muted);flex-wrap:wrap;gap:0.5rem;">
                  <span>Supports .mp3, .wav, .ogg, and .m4a</span>
                  <span>Click or drag bars for frame-by-frame scrub</span>
                </div>
              </div>

              <div style="border-block-start:1px solid var(--rule);padding-block-start:1rem;display:grid;gap:0.75rem;">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <strong style="font-size:0.95rem;">Multi-Frame Onion Skinning</strong>
                  <span class="tabular" style="font-size:0.84rem;color:var(--ink-muted);" id="onion-range-readout">2 before / 1 after</span>
                </div>
                <div style="display:flex;flex-wrap:wrap;gap:1rem;">
                  <label class="lab-control" for="onion-before-range">
                    <span>Before (0–4)</span>
                    <input type="range" id="onion-before-range" min="0" max="4" value="2" />
                  </label>
                  <label class="lab-control" for="onion-after-range">
                    <span>After (0–4)</span>
                    <input type="range" id="onion-after-range" min="0" max="4" value="1" />
                  </label>
                </div>
                <p style="margin:0;font-size:0.88rem;color:var(--ink-muted);">
                  Custom before/after tint colors automatically respect cel holds so static exposures stay clear while animating motion.
                </p>
              </div>
            </div>
          </div>

          <div class="layer-fx-grid">
            <article class="feature-ledger">
              <h3>Cel Exposure, Holds & Markers</h3>
              <p>
                Drag cel edges directly on the timeline to extend holds, step with +Hold / -Hold or On 2s, Duplicate or Clear cels, Copy & Paste (Ctrl+C / Ctrl+V) both cels and keyframes, lock Loop Ranges (In–Out), and drop Timeline Frame Markers (+ Marker).
              </p>
            </article>
            <article class="feature-ledger">
              <h3>Hierarchy, Blend Modes, Filters & Rotoscoping</h3>
              <p>
                Parent any layer to inherit position, rotation, scale, and opacity (0–100%). Reorder (▲ / ▼), Duplicate, Lock, and composite with Normal, Multiply, Screen, Overlay, Darken, or Lighten blends plus Blur, Drop Shadow, Brightness, and Reference Image (+ Ref) underlays excluded from export.
              </p>
            </article>
          </div>
        </div>
      </section>

      <section id="workflow" class="band band--deferred">
        <div class="container">
          <div class="band-header">
            <h2 class="band-title">Project gallery, custom palettes, and backup safety</h2>
            <p class="band-lead">
              Start fast from canvas ratio presets, build reusable color palettes, switch cleanly between Light and Dark studio themes, and protect long sessions against browser storage limits.
            </p>
          </div>

          <div class="workflow-spread">
            <div class="gallery-sim">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:0.75rem;flex-wrap:wrap;">
                <h3 style="font-family:var(--font-display);font-size:1.22rem;margin:0;">Canvas Presets & Swatch Bank</h3>
                <span class="tabular" id="selected-preset-readout" style="font-size:0.84rem;color:var(--ink-muted);">960×540 • #ef4444</span>
              </div>

              <div class="preset-strip" role="group" aria-label="Quick aspect ratio presets">
                ${presetMarkup}
              </div>

              <div>
                <div style="display:flex;justify-content:space-between;align-items:center;margin-block-end:0.6rem;">
                  <span style="font-size:0.88rem;font-weight:600;">Custom Color Palette (16+ swatches)</span>
                  <span style="font-size:0.8rem;color:var(--ink-muted);">Save .hex • Load .hex / .gpl</span>
                </div>
                <div class="palette-grid" role="group" aria-label="Color swatches">
                  ${swatchesMarkup}
                </div>
              </div>
            </div>

            <div class="tool-specs-column">
              <article class="feature-ledger" style="border-block-end:1px solid var(--rule);padding-block-end:1.25rem;">
                <h3>Project Gallery Start Screen</h3>
                <p>
                  Search projects instantly, sort by Last Modified or Name A–Z with live canvas thumbnails, Rename, Duplicate, or Delete files, and rely on a Save Changes (Yes / No / Close) guard before leaving modified scenes.
                </p>
              </article>
              <article class="feature-ledger" style="border-block-end:1px solid var(--rule);padding-block-end:1.25rem;">
                <h3>Auto-Save, Link File & Google Drive Sync</h3>
                <p>
                  Work stays protected with localStorage auto-save, 15-minute backup reminders, browser storage-limit warnings, Link File for direct local or Google Drive for Desktop file syncing, and G-Drive OAuth cloud sync on https:// or http://localhost.
                </p>
              </article>
              <article class="feature-ledger">
                <h3>Persistent Light & Dark Themes + Reference Modal</h3>
                <p>
                  Toggle Dark studio charcoal or Light drafting paper at any time—the switcher in this site header demonstrates the exact theme persistence alongside the Shortcuts Reference Modal (?).
                </p>
              </article>
            </div>
          </div>
        </div>
      </section>

      <section id="platforms" class="band band--deferred">
        <div class="container">
          <div class="band-header">
            <h2 class="band-title">Six export formats and cross-platform builds</h2>
            <p class="band-lead">
              Ship final animations as images, sprite archives, looping GIFs, WebM video, standalone interactive HTML players, or portable .kinedra.json project files on web, Windows, and macOS.
            </p>
          </div>

          <div class="export-matrix">
            ${exportsMarkup}
          </div>

          <div class="platform-grid">
            <article class="platform-block">
              <h3>Web App</h3>
              <p>
                Single-file KineDra.html studio ready for Vercel deployment with instant zero-install startup in modern desktop and tablet browsers.
              </p>
              <p class="platform-meta">Live at kinedra.vercel.app</p>
              <div>
                <a href="${KINEDRA_APP_URL}" target="_blank" rel="noopener noreferrer" class="btn btn--primary btn--sm">
                  Try Web Studio
                </a>
              </div>
            </article>

            <article class="platform-block" id="platform-windows">
              <h3>Windows Desktop</h3>
              <p>
                Dedicated desktop builds packaged for both full installation and zero-install USB/portable workflows.
              </p>
              <p class="platform-meta tabular">KineDra Setup 0.1.0.exe & KineDra-Portable.exe</p>
              <div>
                <a href="${KINEDRA_APP_URL}" target="_blank" rel="noopener noreferrer" class="btn btn--sm">
                  Launch Web Companion
                </a>
              </div>
            </article>

            <article class="platform-block" id="platform-macos">
              <h3>macOS Desktop</h3>
              <p>
                Native Apple disk image package compiled via automated GitHub Actions release pipelines.
              </p>
              <p class="platform-meta">KineDra-macOS-DMG (GitHub Actions)</p>
              <div>
                <a href="${KINEDRA_APP_URL}" target="_blank" rel="noopener noreferrer" class="btn btn--sm">
                  Launch Web Companion
                </a>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section id="faq" class="band band--deferred">
        <div class="container">
          <div class="band-header">
            <h2 class="band-title">Questions from studios and animators</h2>
            <p class="band-lead">
              Direct answers on offline capability, timeline layering, file formats, and cross-platform builds.
            </p>
          </div>
          <div class="faq-list">
            ${faqMarkup}
          </div>
        </div>
      </section>
    </main>

    <footer class="site-footer" id="footer">
      <div class="container">
        <div class="footer-top">
          <div>
            <a href="#hero" class="brand-link" style="margin-block-end:0.85rem;">
              ${brandLogoSvg(28)}
              <span>KineDra</span>
            </a>
            <p style="margin:0;color:var(--ink-muted);max-inline-size:38ch;font-size:0.94rem;">
              Unified 2D Raster, Pixel Art, Vector & 2-Bone IK Rigging, Motion Typography, three.js 3D, and 2D Camera Animation Studio.
            </p>
          </div>

          <div class="footer-col">
            <h3>Modes</h3>
            <ul>
              <li><a href="#modes">2D Raster & Warp</a></li>
              <li><a href="#modes">Pixel Art</a></li>
              <li><a href="#modes">2D Vector & IK</a></li>
              <li><a href="#modes">Motion Graphics</a></li>
              <li><a href="#modes">3D Viewport & Camera</a></li>
            </ul>
          </div>

          <div class="footer-col">
            <h3>Workflow</h3>
            <ul>
              <li><a href="#tools">Drawing & Symmetry</a></li>
              <li><a href="#timeline-curves">Bezier Graph Editor</a></li>
              <li><a href="#timeline-curves">Audio & Lip-Sync</a></li>
              <li><a href="#workflow">Gallery & Backup</a></li>
            </ul>
          </div>

          <div class="footer-col">
            <h3>Studio</h3>
            <ul>
              <li><a href="${KINEDRA_APP_URL}" target="_blank" rel="noopener noreferrer">Launch Web App</a></li>
              <li><a href="#platforms">Windows (.exe)</a></li>
              <li><a href="#platforms">macOS (.dmg)</a></li>
              <li><a href="#platforms">Export Formats</a></li>
            </ul>
          </div>
        </div>

        <div class="footer-wordmark" aria-hidden="true">
          <span>KINEDRA</span>
          <span style="color:var(--accent-playhead);">0.1</span>
        </div>

        <div class="footer-bottom">
          <span>KineDra Unified Animation Studio</span>
          <span>Browser, Windows & macOS</span>
        </div>
      </div>
    </footer>

    <dialog id="shortcuts-dialog" class="studio-dialog" aria-labelledby="shortcuts-dialog-title">
      <div class="dialog-head">
        <h2 id="shortcuts-dialog-title">Keyboard Shortcuts Reference</h2>
        <button type="button" class="btn btn--sm" id="close-shortcuts-btn">Close</button>
      </div>
      <table class="tool-shortcut-table">
        <tbody>
          ${TOOL_SHORTCUTS.map(
            (s) => `
              <tr>
                <td><span class="kbd">${s.key}</span></td>
                <td><strong>${s.tool}</strong></td>
              </tr>
            `
          ).join('')}
        </tbody>
      </table>
    </dialog>

    <dialog id="mobile-nav-dialog" class="studio-dialog" aria-labelledby="mobile-nav-title">
      <div class="dialog-head">
        <h2 id="mobile-nav-title">Navigate KineDra</h2>
        <button type="button" class="btn btn--sm" id="close-mobile-nav-btn">Close</button>
      </div>
      <nav aria-label="Mobile">
        <ul style="list-style:none;margin:0;padding:0;display:grid;gap:0.65rem;">
          <li><a href="#modes" class="btn" style="width:100%;justify-content:flex-start;">Six Modes</a></li>
          <li><a href="#tools" class="btn" style="width:100%;justify-content:flex-start;">Drawing & Symmetry</a></li>
          <li><a href="#timeline-curves" class="btn" style="width:100%;justify-content:flex-start;">Timeline & Audio</a></li>
          <li><a href="#workflow" class="btn" style="width:100%;justify-content:flex-start;">Gallery & Sync</a></li>
          <li><a href="#platforms" class="btn" style="width:100%;justify-content:flex-start;">Export & Download</a></li>
        </ul>
      </nav>
      <div class="mobile-dialog-actions">
        <button type="button" class="btn btn--sm" id="mobile-theme-btn">Switch Theme</button>
        <button type="button" class="btn btn--sm" id="mobile-shortcuts-btn">Shortcuts</button>
      </div>
    </dialog>
  `;
}

const root = document.getElementById('site-root');
if (root) {
  root.innerHTML = renderPage();

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  document.documentElement.setAttribute('data-motion', prefersReduced.matches ? 'paused' : 'running');

  const motionEnabled = () => !prefersReduced.matches;
  prefersReduced.addEventListener('change', () => {
    document.documentElement.setAttribute('data-motion', prefersReduced.matches ? 'paused' : 'running');
    window.dispatchEvent(new Event('kinedra-motion-change'));
  });

  // Pause background typography marquee when scrolled offscreen
  const backdrop = document.getElementById('kinetic-backdrop');
  const heroBand = document.getElementById('hero');
  if (backdrop && heroBand) {
    const heroVisObserver = new IntersectionObserver(
      (entries) => {
        backdrop.classList.toggle('is-offscreen', !(entries[0]?.isIntersecting ?? true));
      },
      { threshold: 0.01 }
    );
    heroVisObserver.observe(heroBand);
  }

  // Theme Toggle (Persistent Light / Dark Studio Theme)
  const themeBtn = document.getElementById('theme-toggle-btn') as HTMLButtonElement | null;
  const syncThemeBtn = () => {
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    if (themeBtn) themeBtn.textContent = isLight ? 'Dark Theme' : 'Light Theme';
  };
  syncThemeBtn();
  themeBtn?.addEventListener('click', () => {
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    if (isLight) {
      document.documentElement.removeAttribute('data-theme');
      localStorage.setItem('kinedra-saas-theme', 'dark');
    } else {
      document.documentElement.setAttribute('data-theme', 'light');
      localStorage.setItem('kinedra-saas-theme', 'light');
    }
    syncThemeBtn();
    window.dispatchEvent(new Event('kinedra-theme-change'));
  });

  // Native Dialogs: Shortcuts Reference (?) & Mobile Menu
  const shortcutsDialog = document.getElementById('shortcuts-dialog') as HTMLDialogElement | null;
  document.getElementById('open-shortcuts-btn')?.addEventListener('click', () => shortcutsDialog?.showModal());
  document.getElementById('close-shortcuts-btn')?.addEventListener('click', () => shortcutsDialog?.close());
  shortcutsDialog?.addEventListener('click', (e) => {
    if (e.target === shortcutsDialog) shortcutsDialog.close();
  });

  const mobileNavDialog = document.getElementById('mobile-nav-dialog') as HTMLDialogElement | null;
  document.getElementById('open-mobile-nav-btn')?.addEventListener('click', () => mobileNavDialog?.showModal());
  document.getElementById('close-mobile-nav-btn')?.addEventListener('click', () => mobileNavDialog?.close());
  document.getElementById('mobile-theme-btn')?.addEventListener('click', () => themeBtn?.click());
  document.getElementById('mobile-shortcuts-btn')?.addEventListener('click', () => {
    mobileNavDialog?.close();
    shortcutsDialog?.showModal();
  });
  mobileNavDialog?.querySelectorAll('a').forEach((a) => {
    a.addEventListener('click', () => mobileNavDialog.close());
  });
  mobileNavDialog?.addEventListener('click', (e) => {
    if (e.target === mobileNavDialog) mobileNavDialog.close();
  });

  // Keyboard shortcut '?' opens Shortcuts Reference modal cleanly
  window.addEventListener('keydown', (e) => {
    if (
      e.key === '?' &&
      !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement)
    ) {
      if (shortcutsDialog?.open) shortcutsDialog.close();
      else shortcutsDialog?.showModal();
    }
  });

  // Interactive Presets & Swatch Bank in Workflow Section
  let selectedPreset = '960x540';
  let selectedSwatch = '#ef4444';
  const presetReadout = document.getElementById('selected-preset-readout');
  const syncPresetReadout = () => {
    if (presetReadout) presetReadout.textContent = `${selectedPreset.replace('x', '×')} • ${selectedSwatch}`;
  };

  document.querySelectorAll<HTMLButtonElement>('[data-aspect-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedPreset = btn.dataset.aspectPreset || '960x540';
      document.querySelectorAll<HTMLButtonElement>('[data-aspect-preset]').forEach((b) => {
        b.setAttribute('aria-pressed', String(b.dataset.aspectPreset === selectedPreset));
      });
      syncPresetReadout();
    });
  });

  document.querySelectorAll<HTMLButtonElement>('[data-swatch-hex]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedSwatch = btn.dataset.swatchHex || '#ef4444';
      document.querySelectorAll<HTMLButtonElement>('[data-swatch-hex]').forEach((b) => {
        b.setAttribute('aria-pressed', String(b.dataset.swatchHex === selectedSwatch));
      });
      syncPresetReadout();
    });
  });

  // Initialize Interactive Studio Canvases
  const heroShell = document.getElementById('hero-studio-shell');
  if (heroShell) initHeroStage(heroShell, motionEnabled);

  const modesSection = document.getElementById('modes');
  if (modesSection) initModeLab(modesSection, motionEnabled);

  const toolsSection = document.getElementById('tools');
  if (toolsSection) initSymmetryLab(toolsSection);

  const curvesSection = document.getElementById('timeline-curves');
  if (curvesSection) initCurvesAndTimeline(curvesSection, motionEnabled);
}
