const SLIDER_FORMATS = {
  rotX: (v) => `${Math.round(v)}°`,
  rotY: (v) => `${Math.round(v)}°`,
  fontSize: (v) => `${Math.round(v)}px`,
  glowIntensity: (v) => `${Number(v).toFixed(2)}x`,
  syncOffsetMs: (v) => {
    const r = Math.round(v || 0);
    return `${r > 0 ? "+" : ""}${r}ms`;
  },
  artworkBgOpacity: (v) => `${Math.round((v ?? 0.82) * 100)}%`,
  artworkBgBlur: (v) => `${Math.round(v ?? 0)}px`,
  interludeThresholdSec: (v) => `${Number(v ?? 3.5).toFixed(1)}s`,
  customBgOpacity: (v) => `${Math.round((v ?? 0.6) * 100)}%`,
  customBgBlur: (v) => `${Math.round(v ?? 0)}px`
};

const BG_SLIDER_KEYS = new Set(["customBgOpacity", "customBgBlur", "artworkBgOpacity", "artworkBgBlur"]);

const STUDIO_SETTINGS_KEYS = new Set([
  "neonBorder", "neonBorderStyle", "neonColorMode", "waveStyle", "lyricContrast",
  "ideMode", "fontFamily", "backdropMode", "frameRatio", "showFrameGuide",
  "cinematicFx", "kenBurnsMotion", "adaptiveScrim", "energyEmphasis", "lowSpecMode"
]);

function renderBtnGroup(labelHtml, group, options, activeVal, opts = {}) {
  const strActive = String(activeVal);
  const rowCls = "spicetify-settings-row" + (opts.rowClass ? ` ${opts.rowClass}` : "");
  const rowAttr = opts.rowSetting ? ` data-row-setting="${opts.rowSetting}"` : "";
  const rowStyle = opts.rowStyle ? ` style="${opts.rowStyle}"` : "";
  const grpStyle = opts.wrap ? ` style="${opts.wrap === true ? "flex-wrap:wrap;" : opts.wrap}"` : "";
  const btns = options.map(([val, html]) =>
    `<button type="button" class="spicetify-group-btn${String(val) === strActive ? " is-active" : ""}" data-val="${val}">${html}</button>`
  ).join("");
  return `<div class="${rowCls}"${rowAttr}${rowStyle}><div class="spicetify-settings-label-row"><label>${labelHtml}</label><div class="spicetify-settings-btn-group" data-group="${group}"${grpStyle}>${btns}</div></div></div>`;
}

function renderToggle(labelHtml, key, activeBool, opts = {}) {
  return renderBtnGroup(labelHtml, key, [["true", "ON"], ["false", "OFF"]], activeBool ? "true" : "false", opts);
}

function renderSlider(label, key, { min, max, step, value, attr = "data-cfg", raw = false }) {
  const formatted = SLIDER_FORMATS[key] ? SLIDER_FORMATS[key](value) : String(value);
  const stepAttr = step !== undefined ? ` step="${step}"` : "";
  const inner = `<div class="spicetify-settings-label-row"><label>${label}</label><span data-val="${key}">${formatted}</span></div>`
    + `<input type="range" class="spicetify-settings-slider" ${attr}="${key}" min="${min}" max="${max}"${stepAttr} value="${value}" />`;
  return raw ? inner : `<div class="spicetify-settings-row">${inner}</div>`;
}

function renderSection(cat, titleHtml, badgeHtml, bodyHtml) {
  return `<div class="spicetify-settings-section" data-section-cat="${cat}">`
    + `<div class="spicetify-settings-section-title"><span>${titleHtml}</span><span class="spicetify-section-title-right">${badgeHtml}<span class="spicetify-section-chevron">▾</span></span></div>`
    + `<div class="spicetify-settings-section-body">${bodyHtml}</div>`
    + `</div>`;
}

function bindScrubber(engine, scrubber, onInput) {
  if (!scrubber) return;
  const commitScrub = () => {
    if (!engine.isScrubbing) return;
    engine.isScrubbing = false;
    Spicetify.Player?.seek?.((parseFloat(scrubber.value) || 0) * 1000);
  };
  const cancelScrub = () => { engine.isScrubbing = false; };
  scrubber.addEventListener("pointerdown", () => {
    engine.isScrubbing = true;
    const onWinEnd = (ev) => {
      window.removeEventListener("pointerup", onWinEnd);
      window.removeEventListener("pointercancel", onWinEnd);
      if (ev.type === "pointercancel") cancelScrub();
      else commitScrub();
    };
    window.addEventListener("pointerup", onWinEnd);
    window.addEventListener("pointercancel", onWinEnd);
  });
  scrubber.addEventListener("input", (e) => {
    engine.isScrubbing = true;
    onInput(parseFloat(e.target.value) || 0);
  });
  scrubber.addEventListener("change", commitScrub);
  scrubber.addEventListener("pointerup", commitScrub);
  scrubber.addEventListener("pointercancel", cancelScrub);
  scrubber.addEventListener("blur", cancelScrub);
}

const controlsMethods = {
  mountDOM() {
    this.root = document.createElement("div");
    this.root.id = "spicetify-ide-visualizer-root";

    this.customBgEl = document.createElement("div");
    this.customBgEl.className = "spicetify-ide-custom-bg";
    this.customBgEl.setAttribute("aria-hidden", "true");
    this.customBgImg = document.createElement("img");
    this.customBgImg.className = "spicetify-ide-custom-bg-img";
    this.customBgImg.alt = "";
    this.customBgVideo = document.createElement("video");
    this.customBgVideo.className = "spicetify-ide-custom-bg-video";
    this.customBgVideo.autoplay = true;
    this.customBgVideo.loop = true;
    this.customBgVideo.muted = true;
    this.customBgVideo.playsInline = true;
    this.customBgEl.appendChild(this.customBgImg);
    this.customBgEl.appendChild(this.customBgVideo);
    this.root.appendChild(this.customBgEl);

    this.canvas = document.createElement("canvas");
    this.canvas.id = "spicetify-ide-canvas";
    this.ctx = this.canvas.getContext("2d");
    this.root.appendChild(this.canvas);

    this.stage = document.createElement("div");
    this.stage.className = "spicetify-ide-stage";
    this.codePlane = document.createElement("div");
    this.codePlane.className = "spicetify-ide-plane";
    this.stage.appendChild(this.codePlane);

    this.interludeEl = document.createElement("div");
    this.interludeEl.className = "spicetify-ide-interlude";
    this.interludeEl.setAttribute("aria-hidden", "true");
    this.interludeEl.innerHTML = '<span class="spicetify-ide-interlude-label"></span><div class="spicetify-ide-interlude-track"><div class="spicetify-ide-interlude-fill"></div></div>';
    this.interludeLabelEl = this.interludeEl.querySelector(".spicetify-ide-interlude-label");
    this.interludeFillEl = this.interludeEl.querySelector(".spicetify-ide-interlude-fill");
    this.stage.appendChild(this.interludeEl);

    this.kineticStageEl = document.createElement("div");
    this.kineticStageEl.id = "spicetify-ide-kinetic-stage";
    this.kineticStageEl.setAttribute("aria-hidden", "true");
    this.kineticStageEl.innerHTML = '<div id="spicetify-ide-kinetic-clock"><span class="spicetify-kinetic-date"></span><span class="spicetify-kinetic-time"></span></div><div class="spicetify-kinetic-words"></div>';
    this.kineticWordsEl = this.kineticStageEl.querySelector(".spicetify-kinetic-words");
    this._kineticEls = {
      date: this.kineticStageEl.querySelector(".spicetify-kinetic-date"),
      time: this.kineticStageEl.querySelector(".spicetify-kinetic-time")
    };
    this.stage.appendChild(this.kineticStageEl);

    this.progressHairlineEl = document.createElement("div");
    this.progressHairlineEl.className = "spicetify-ide-progress-hairline";
    this.progressHairlineEl.setAttribute("aria-hidden", "true");
    this.stage.appendChild(this.progressHairlineEl);

    this.noLyricsBannerEl = document.createElement("div");
    this.noLyricsBannerEl.className = "spicetify-ide-lyrics-status";
    this.noLyricsBannerEl.setAttribute("aria-hidden", "true");
    this.stage.appendChild(this.noLyricsBannerEl);

    this.syncHudEl = document.createElement("div");
    this.syncHudEl.className = "spicetify-ide-sync-hud";
    this.syncHudEl.setAttribute("aria-hidden", "true");

    this.vignette = document.createElement("div");
    this.vignette.id = "spicetify-ide-vignette";
    this.vignette.setAttribute("aria-hidden", "true");

    this.frameGuideEl = document.createElement("div");
    this.frameGuideEl.id = "spicetify-ide-frame-guide";
    this.frameGuideEl.className = "spicetify-ide-frame-guide";
    this.frameGuideEl.setAttribute("aria-hidden", "true");
    this.frameGuideLabelEl = document.createElement("span");
    this.frameGuideLabelEl.className = "spicetify-frame-guide-label";
    this.frameGuideEl.appendChild(this.frameGuideLabelEl);

    this.root.appendChild(this.stage);
    this.root.appendChild(this.vignette);
    this.root.appendChild(this.frameGuideEl);
    this.root.appendChild(this.syncHudEl);

    this.mountCoverShowcase();
    this.mountPlayerDock();
    this.mountFloatingPill();
    this.mountSettingsPanel();
    this.mountLockAndScreensaver();

    document.body.appendChild(this.root);
    this._resizeHandler = () => this.resizeCanvas();
    window.addEventListener("resize", this._resizeHandler);
    this._fullscreenChangeHandler = () => {
      const fsActive = Boolean(document.fullscreenElement);
      if (this.isFullscreen !== fsActive) {
        this.isFullscreen = fsActive;
        if (fsActive) this.resetCursorIdleTimer();
        else this.clearCursorIdleState();
        this.resizeCanvas();
        this.syncControlsUI();
      }
    };
    document.addEventListener("fullscreenchange", this._fullscreenChangeHandler);

    this.resizeCanvas();
    this.applyPaletteToCSS(this.palette);
    this.applyLyricRevealMode();
    this.applyVisualStyles();
    this.syncControlsUI();
  },

  mountFloatingPill() {
    this.pill = document.createElement("div");
    this.pill.id = "spicetify-ide-floating-pill";
    this.pill.innerHTML = `
      <button data-act="toggle-enable" class="${this.enabled ? "is-on" : ""}">⚡ ${this.enabled ? "ON" : "OFF"}</button>
      <button data-act="toggle-theme" class="${this.settings.matchSongTheme ? "is-on" : ""}" title="Toggle Song-Adaptive Album-Art Theme">Song Theme</button>
      <button data-act="cycle-style" title="Cycle Syntax Style">Style: ${this.settings.syntaxStyle || "mixed"}</button>
      <button data-act="toggle-settings">Settings</button>
      <button data-act="toggle-focus" class="${this.settings.dynamicWordZoom ? "is-on" : ""}" title="Focus on active sung word">Focus: ${this.settings.dynamicWordZoom ? "ON" : "OFF"}</button>
      <button data-act="toggle-cover" class="${this.showCoverShowcase ? "is-on" : ""}" title="Toggle Cover Showcase">Cover</button>
      <button data-act="toggle-lock">Lock</button>
      <button data-act="toggle-clean-feed" class="${this.settings.cleanFeed ? "is-on" : ""}" title="Clean Feed / Edit Recording Mode (E)">Clean</button>
      <button data-act="toggle-fs">Fullscreen</button>
      <button data-act="close-visualizer">✕</button>
    `;
    this.root.appendChild(this.pill);

    this._pillEls = {
      enable: this.pill.querySelector('button[data-act="toggle-enable"]'),
      theme: this.pill.querySelector('button[data-act="toggle-theme"]'),
      style: this.pill.querySelector('button[data-act="cycle-style"]'),
      settings: this.pill.querySelector('button[data-act="toggle-settings"]'),
      focus: this.pill.querySelector('button[data-act="toggle-focus"]'),
      cover: this.pill.querySelector('button[data-act="toggle-cover"]'),
      clean: this.pill.querySelector('button[data-act="toggle-clean-feed"]'),
      fs: this.pill.querySelector('button[data-act="toggle-fs"]')
    };

    this.pill.addEventListener("click", (e) => {
      const btn = e.target.closest("button");
      if (!btn) return;
      const act = btn.dataset.act;
      if (act === "toggle-enable") {
        this.enabled = !this.enabled;
        try { localStorage.setItem(STORAGE_ENABLED_KEY, this.enabled ? "true" : "false"); } catch (err) {}
        if (!this.enabled && this.settings.cleanFeed) this.setCleanFeed(false);
        if (!this.enabled && this.settingsPanelOpen) this.toggleSettingsPanel();
        this.syncControlsUI();
        if (this.isRenderActive()) this.resumeRenderLoop();
        else this.pauseRenderLoop();
      } else if (act === "toggle-theme") {
        this.toggleMatchSongTheme();
      } else if (act === "cycle-style") {
        this.cycleSyntaxStyle();
      } else if (act === "toggle-settings") {
        this.toggleSettingsPanel();
      } else if (act === "toggle-focus") {
        this.toggleFocusMode();
      } else if (act === "toggle-cover") {
        this.toggleCoverShowcase();
      } else if (act === "toggle-lock") {
        if (this.isLockActive) this.deactivateLockOrScreensaver();
        else this.activateLockOrScreensaver(true);
      } else if (act === "toggle-clean-feed") {
        this.setCleanFeed(!this.settings.cleanFeed);
      } else if (act === "toggle-fs") {
        this.toggleFullscreen();
      } else if (act === "close-visualizer") {
        this.hideVisualizer();
      }
    });
  },

  mountSettingsPanel() {
    const s = this.settings;
    const neonVal = normalizeEnum("neonBorder", s.neonBorder);
    const neonLabel = neonVal === "vibrant" ? "Vibrant" : (neonVal === "subtle" ? "Subtle" : "Off");
    const neonStyleOpts = [
      ["steady", "Static"], ["breathe", "Breathing"], ["orbit", "Orbit"], ["dual-orbit", "Twin Orbit"],
      ["pulse", "Beat Pulse"], ["sweep", "Wave Sweep"], ["corners", "Corners"], ["prism", "Prism"]
    ].map(([val, lbl]) => [val, `<span class="spicetify-neon-style-glyph" data-glyph="${val}"></span>${lbl}`]);

    const neonColorOpts = [
      ["contrast", '<span class="spicetify-neon-color-swatch" data-swatch="contrast"></span>Contrast'],
      ["theme", '<span class="spicetify-neon-color-swatch" data-swatch="theme"></span>Theme']
    ];

    const themeOpts = Object.keys(CURATED_THEMES).map((k) => [k, THEME_LABELS[k] || k]);
    const syntaxOpts = [
      ["mixed", "Mixed"], ["oop", "OOP"], ["control", "Control"], ["pattern", "Pattern"],
      ["loops", "Loops"], ["python", "Python"], ["javascript", "JavaScript"], ["dict", "Dict"],
      ["chain", "Chain"], ["classic", "Classic"]
    ];
    const vibeButtons = Object.keys(VIBE_PRESETS).map((id) => {
      const p = VIBE_PRESETS[id];
      return `<button type="button" class="spicetify-vibe-btn" data-act="apply-vibe-preset" data-vibe="${id}">`
        + `<span class="spicetify-vibe-dot" style="background:${p.dot}"></span>`
        + `<span class="spicetify-vibe-name">${p.label}</span>`
        + `<span class="spicetify-vibe-tag">${p.tag}</span></button>`;
    }).join("");

    const customUrlVal = (s.customBgUrl && !String(s.customBgUrl).startsWith("data:") && !String(s.customBgUrl).startsWith("blob:"))
      ? String(s.customBgUrl).replace(/"/g, "&quot;")
      : "";

    const stageBody = [
      renderToggle("Song-Adaptive Theme", "matchSongTheme", s.matchSongTheme),
      renderBtnGroup("Stage Layout (I / G / Shift+G)", "stageLayout", [
        ["classic", "Classic Stage"], ["immersive", "Immersive Album"], ["kinetic", "Kinetic 3D"]
      ], normalizeEnum("stageLayout", s.stageLayout)),
      renderBtnGroup("Kinetic Pacing", "kineticMode", [["phrase", "Phrase"], ["line", "Line"]], normalizeEnum("kineticMode", s.kineticMode), { rowSetting: "kineticMode" }),
      renderBtnGroup("Kinetic Speed", "kineticSpeed", [["chill", "Chill"], ["normal", "Normal"], ["snappy", "Snappy"]], normalizeEnum("kineticSpeed", s.kineticSpeed), { rowSetting: "kineticSpeed" }),
      renderBtnGroup(
        `Neon Screen Edge Glow <span class="spicetify-neon-status-pill ${neonVal !== "off" ? "is-active" : ""}" data-neon-status-pill>${neonLabel}</span>`,
        "neonBorder", [["off", "Off"], ["subtle", "Subtle"], ["vibrant", "Vibrant"]], neonVal
      ),
      renderBtnGroup("Glow Style", "neonBorderStyle", neonStyleOpts, normalizeEnum("neonBorderStyle", s.neonBorderStyle), {
        rowSetting: "neonBorderStyle", rowClass: neonVal === "off" ? "is-collapsed" : "", wrap: "flex-wrap:wrap;gap:4px;"
      }),
      renderBtnGroup("Glow Color", "neonColorMode", neonColorOpts, normalizeEnum("neonColorMode", s.neonColorMode), {
        rowSetting: "neonColorMode", rowClass: neonVal === "off" ? "is-collapsed" : ""
      }),
      renderBtnGroup("IDE Color Theme (T)", "themePreset", themeOpts, s.themePreset || "cyberpunk", { wrap: true }),
      renderBtnGroup("Display Mode", "ideMode", [["true", "IDE Code"], ["false", "Clean Lyrics"]], s.ideMode !== false ? "true" : "false"),
      renderBtnGroup("Syntax Style", "syntaxStyle", syntaxOpts, s.syntaxStyle || "mixed", { wrap: true }),
      renderBtnGroup("Font Family", "fontFamily", [["mono", "Mono"], ["sans", "Sans"], ["serif", "Serif"], ["rounded", "Rounded"]], normalizeEnum("fontFamily", s.fontFamily)),
      renderBtnGroup("Lyric Contrast", "lyricContrast", [["standard", "Standard"], ["crisp", "Crisp"], ["high", "High"], ["pill", "Pill"]], normalizeEnum("lyricContrast", s.lyricContrast)),
      `<div class="spicetify-settings-row"><div class="spicetify-settings-label-row" style="margin-bottom:4px;"><label>1-Click Vibe Presets (V)</label></div><div class="spicetify-vibe-preset-grid" data-vibe-grid>${vibeButtons}</div></div>`,
      renderBtnGroup("Lyric Reveal Mode", "lyricRevealMode", [["highlight", "Highlight"], ["typewriter", "Typewriter"]], normalizeEnum("lyricRevealMode", s.lyricRevealMode)),
      renderToggle("Word Focus Zoom", "dynamicWordZoom", s.dynamicWordZoom),
      renderToggle("Cover Showcase", "showCoverShowcase", this.showCoverShowcase)
    ].join("");

    const motionBody = [
      renderSlider("Pitch (Tilt X)", "rotX", { min: -30, max: 45, value: s.rotX }),
      renderSlider("Yaw (Tilt Y)", "rotY", { min: -45, max: 45, value: s.rotY }),
      renderSlider("Font Size", "fontSize", { min: 16, max: 64, value: s.fontSize }),
      renderSlider("Glow Intensity", "glowIntensity", { min: 0.2, max: 2.5, step: 0.05, value: s.glowIntensity }),
      renderBtnGroup("Tracking Style", "wordTrackingMode", [
        ["stable", "Stable (Zero Bounce)"], ["live", "Real-Time (Follow Voice)"], ["anticipate", "Anticipate (Glides Ahead)"]
      ], s.wordTrackingMode || "stable")
    ].join("");

    const backdropBody = [
      renderToggle("Clean Feed (Hide UI Chrome — Hotkey E)", "cleanFeed", s.cleanFeed),
      renderBtnGroup("Visualizer Style", "waveStyle", [["waves", "Waves"], ["bars", "Spectrum"], ["halo", "Halo"]], normalizeEnum("waveStyle", s.waveStyle)),
      renderBtnGroup("Background Style", "backdropMode", [
        ["ambient", "Waves"], ["simple", "Simple"], ["artwork", "Album"], ["custom", "Custom"],
        ["vignette", "Vignette"], ["black", "Black"], ["green", "Green"], ["blue", "Blue"]
      ], normalizeEnum("backdropMode", s.backdropMode), { wrap: true }),
      `<div class="spicetify-settings-row" data-row-setting="artworkBgControls" style="${s.backdropMode === "artwork" ? "" : "display:none;"}"><div class="spicetify-custom-bg-controls">`
        + renderSlider("Album Hero Brightness", "artworkBgOpacity", { min: "0.20", max: 1, step: 0.05, value: s.artworkBgOpacity ?? 0.82, attr: "data-key", raw: true })
        + renderSlider("Album Hero Blur", "artworkBgBlur", { min: 0, max: 48, step: 2, value: s.artworkBgBlur ?? 0, attr: "data-key", raw: true })
        + `</div></div>`,
      renderToggle("Ken Burns Motion", "kenBurnsMotion", s.kenBurnsMotion !== false),
      renderToggle("Low-Spec Blur Guard", "lowSpecMode", s.lowSpecMode === true),
      renderSlider("Interlude Threshold", "interludeThresholdSec", { min: "1.0", max: "15.0", step: 0.5, value: s.interludeThresholdSec ?? 3.5, attr: "data-key" }),
      `<div class="spicetify-settings-row" data-row-setting="customBgControls" style="${s.backdropMode === "custom" ? "" : "display:none;"}"><div class="spicetify-custom-bg-controls">`
        + `<div class="spicetify-custom-bg-actions"><button type="button" class="spicetify-custom-bg-btn" data-act="upload-custom-bg">Upload Image / Video</button><button type="button" class="spicetify-custom-bg-btn" data-act="clear-custom-bg">Clear</button><input type="file" accept="image/*,video/*" data-custom-bg-file style="display:none;" /></div>`
        + `<div class="spicetify-custom-bg-url-row"><input type="text" class="spicetify-custom-bg-url-input" data-custom-bg-url placeholder="Or paste image / video URL (https://...)" value="${customUrlVal}" /><button type="button" class="spicetify-custom-bg-btn" data-act="apply-custom-bg-url">Set</button></div>`
        + renderSlider("Background Brightness", "customBgOpacity", { min: 0.15, max: 1, step: 0.05, value: s.customBgOpacity ?? 0.6, attr: "data-key", raw: true })
        + renderSlider("Background Blur", "customBgBlur", { min: 0, max: 16, step: 1, value: s.customBgBlur ?? 0, attr: "data-key", raw: true })
        + `</div></div>`,
      renderBtnGroup("Edit Framing Ratio", "frameRatio", [["off", "Off"], ["9:16", "9:16"], ["16:9", "16:9"], ["1:1", "1:1"]], normalizeEnum("frameRatio", s.frameRatio)),
      renderToggle("Show Safe Frame Guide Lines", "showFrameGuide", s.showFrameGuide !== false, {
        rowSetting: "showFrameGuide", rowStyle: normalizeEnum("frameRatio", s.frameRatio) !== "off" ? "" : "opacity:0.4; pointer-events:none;"
      }),
      renderToggle("Cinematic Polish (Motes &amp; Bloom)", "cinematicFx", s.cinematicFx !== false, {
        rowSetting: "cinematicFx", rowStyle: isSolidBackdrop(s.backdropMode) ? "opacity:0.4; pointer-events:none;" : ""
      })
    ].join("");

    const syncBody = [
      renderSlider("Sync Offset", "syncOffsetMs", { min: -1000, max: 1000, step: 25, value: s.syncOffsetMs || 0 }),
      renderBtnGroup("Text Flow Direction", "textDirection", [["auto", "Auto"], ["ltr", "LTR"], ["rtl", "RTL (Persian/Arabic)"]], s.textDirection || "auto"),
      renderBtnGroup("Inline Code Comments", "annotationMode", [["off", "Off"], ["roman", "Roman"], ["trans", "Trans"], ["both", "Both"]], s.annotationMode || "both"),
      renderToggle("Active Line Only (Hide past &amp; future lines)", "activeLineOnly", s.activeLineOnly),
      renderBtnGroup("Adlibs (Parenthesized &amp; BG)", "adlibMode", [["separate", "Separate"], ["hide", "Hide"], ["inline", "Inline"]], normalizeEnum("adlibMode", s.adlibMode)),
      renderToggle("Background Vocals (/* bg: ... */)", "showBackgroundVocals", s.showBackgroundVocals !== false),
      renderBtnGroup("Idle / Lock Mode", "idleMode", [["off", "Off"], ["screensaver", "Screensaver"], ["lock", "Lock Screen"]], s.idleMode || "lock"),
      renderBtnGroup("Auto-Idle Timeout (while song plays)", "idleTimeout", [["0", "Off"], ["30", "30s"], ["60", "1m"], ["120", "2m"], ["300", "5m"]], Number(s.idleTimeout ?? 60))
    ].join("");

    const presetsBody = `
      <div class="spicetify-preset-actions">
        <button type="button" class="spicetify-preset-btn" data-act="copy-preset">Copy Preset</button>
        <button type="button" class="spicetify-preset-btn" data-act="import-preset">Import Preset</button>
      </div>
      <div class="spicetify-preset-import-box" data-preset-import-box>
        <textarea class="spicetify-preset-textarea" data-preset-input rows="4" placeholder='Paste preset JSON here (e.g. {"themePreset":"dracula","lyricRevealMode":"typewriter"})'></textarea>
        <div class="spicetify-preset-actions">
          <button type="button" class="spicetify-preset-btn is-primary" data-act="apply-preset-import">Apply Preset</button>
          <button type="button" class="spicetify-preset-btn" data-act="cancel-preset-import">Cancel</button>
        </div>
      </div>
      <div class="spicetify-preset-feedback" data-preset-feedback aria-live="polite"></div>`;

    const keysBody = `
      <div class="spicetify-keybinds-list" id="spicetify-keybinds-list"></div>
      <div class="spicetify-settings-row" style="margin-top: 6px;">
        <button type="button" class="spicetify-reset-danger-btn" style="background:rgba(255,255,255,0.08);color:#fff;padding:5px 12px;border-radius:6px;cursor:pointer;width:100%;font-size:11px;" data-act="reset-keybinds">Reset Keybinds to Defaults</button>
      </div>`;

    this.settingsPanel = document.createElement("div");
    this.settingsPanel.id = "spicetify-ide-settings-panel";
    this.settingsPanel.innerHTML = `
      <div class="spicetify-settings-header">
        <h3 class="spicetify-settings-title">IDE Lyrics Settings</h3>
        <button style="background:none;border:none;color:#fff;font-size:16px;cursor:pointer;" data-act="close-settings">✕</button>
      </div>
      <div class="spicetify-settings-toolbar">
        <div class="spicetify-settings-search-wrap">
          <input type="text" class="spicetify-settings-search" data-settings-search placeholder="Filter settings..." aria-label="Filter settings" />
          <button type="button" class="spicetify-settings-search-clear" data-act="clear-settings-search" title="Clear search">✕</button>
        </div>
        <div class="spicetify-settings-cat-pills" data-settings-cats>
          <button type="button" class="spicetify-cat-pill is-active" data-cat="all">All</button>
          <button type="button" class="spicetify-cat-pill" data-cat="stage">Stage &amp; Vibe</button>
          <button type="button" class="spicetify-cat-pill" data-cat="motion">Motion</button>
          <button type="button" class="spicetify-cat-pill" data-cat="backdrop">Backdrop</button>
          <button type="button" class="spicetify-cat-pill" data-cat="sync">Sync &amp; Lang</button>
          <button type="button" class="spicetify-cat-pill" data-cat="keys">Keys</button>
        </div>
      </div>
      <div class="spicetify-settings-body">
        <div class="spicetify-settings-empty" data-settings-empty>No matching settings</div>
        ${renderSection("stage", "Theme, Style &amp; Showcase", '<span class="spicetify-section-badge" data-section-badge="stage"></span>', stageBody)}
        ${renderSection("motion", "Perspective Angles &amp; Typography", '<span class="spicetify-section-badge" data-section-badge="motion"></span>', motionBody)}
        ${renderSection("backdrop", "Edit Studio &amp; Immersion", '<span class="spicetify-section-badge" data-section-badge="backdrop"></span>', backdropBody)}
        ${renderSection("sync", "Sync, Language &amp; Lock Screen", '<span class="spicetify-section-badge" data-section-badge="sync"></span>', syncBody)}
        ${renderSection("keys", "Presets &amp; Backup (JSON)", '<span class="spicetify-section-badge">v1</span>', presetsBody)}
        ${renderSection("keys", "Keyboard Shortcuts", `<span class="spicetify-section-badge" data-section-badge="keys">${Object.keys(this.keybinds).length} keys</span>`, keysBody)}
      </div>
      <div class="spicetify-settings-footer">
        <button class="spicetify-reset-danger-btn" style="background:rgba(255,255,255,0.1);color:#fff;padding:6px 14px;border-radius:999px;cursor:pointer;" data-act="reset-settings">Reset</button>
        <button style="background:linear-gradient(135deg,var(--tok-keyword),var(--tok-method));border:none;color:#fff;font-weight:700;padding:6px 18px;border-radius:999px;cursor:pointer;" data-act="close-settings">Done</button>
      </div>
    `;
    this.root.appendChild(this.settingsPanel);

    // Cache settings panel DOM refs
    this._settingsGroups = new Map();
    this.settingsPanel.querySelectorAll("[data-group]").forEach((grp) => {
      this._settingsGroups.set(grp.dataset.group, {
        el: grp,
        buttons: Array.from(grp.querySelectorAll(".spicetify-group-btn"))
      });
    });

    this._settingsSliders = new Map();
    this.settingsPanel.querySelectorAll("input[data-cfg], input[data-key]").forEach((input) => {
      const key = input.dataset.cfg || input.dataset.key;
      this._settingsSliders.set(key, {
        input,
        label: this.settingsPanel.querySelector(`[data-val="${key}"]`)
      });
    });

    this._settingsRows = {
      guideRow: this.settingsPanel.querySelector('[data-row-setting="showFrameGuide"]'),
      cinRow: this.settingsPanel.querySelector('[data-row-setting="cinematicFx"]'),
      neonStatusPill: this.settingsPanel.querySelector("[data-neon-status-pill]"),
      neonStyleRow: this.settingsPanel.querySelector('[data-row-setting="neonBorderStyle"]'),
      neonColorRow: this.settingsPanel.querySelector('[data-row-setting="neonColorMode"]'),
      kModeRow: this.settingsPanel.querySelector('[data-row-setting="kineticMode"]'),
      kSpeedRow: this.settingsPanel.querySelector('[data-row-setting="kineticSpeed"]'),
      customBgRow: this.settingsPanel.querySelector('[data-row-setting="customBgControls"]'),
      artworkBgRow: this.settingsPanel.querySelector('[data-row-setting="artworkBgControls"]'),
      customBgFile: this.settingsPanel.querySelector("input[data-custom-bg-file]"),
      customBgUrl: this.settingsPanel.querySelector("input[data-custom-bg-url]"),
      presetBox: this.settingsPanel.querySelector("[data-preset-import-box]"),
      presetInput: this.settingsPanel.querySelector("[data-preset-input]"),
      presetFeedback: this.settingsPanel.querySelector("[data-preset-feedback]"),
      keybindsList: this.settingsPanel.querySelector("#spicetify-keybinds-list"),
      vibeBtns: Array.from(this.settingsPanel.querySelectorAll('button[data-act="apply-vibe-preset"]')),
      badges: {
        stage: this.settingsPanel.querySelector('[data-section-badge="stage"]'),
        motion: this.settingsPanel.querySelector('[data-section-badge="motion"]'),
        backdrop: this.settingsPanel.querySelector('[data-section-badge="backdrop"]'),
        sync: this.settingsPanel.querySelector('[data-section-badge="sync"]'),
        keys: this.settingsPanel.querySelector('[data-section-badge="keys"]')
      }
    };

    this._settingsSearchEls = {
      input: this.settingsPanel.querySelector("[data-settings-search]"),
      clearBtn: this.settingsPanel.querySelector('[data-act="clear-settings-search"]'),
      catPills: this.settingsPanel.querySelector("[data-settings-cats]"),
      emptyEl: this.settingsPanel.querySelector("[data-settings-empty]"),
      sections: Array.from(this.settingsPanel.querySelectorAll(".spicetify-settings-section"))
    };

    this.renderKeybindsList();
    this.mountCommandPalette();
    this.bindSettingsEvents();
  },

  bindSettingsEvents() {
    const { input: spSearchInput, clearBtn: spSearchClear, catPills: spCatPills } = this._settingsSearchEls;
    this._settingsActiveCat = "all";
    if (spSearchInput) {
      spSearchInput.addEventListener("input", () => this.filterSettingsPanel());
    }
    if (spSearchClear) {
      spSearchClear.addEventListener("click", () => {
        if (spSearchInput) spSearchInput.value = "";
        this.filterSettingsPanel();
      });
    }
    if (spCatPills) {
      spCatPills.addEventListener("click", (ev) => {
        const pill = ev.target.closest(".spicetify-cat-pill");
        if (!pill) return;
        this._settingsActiveCat = pill.dataset.cat || "all";
        spCatPills.querySelectorAll(".spicetify-cat-pill").forEach((p) => p.classList.toggle("is-active", p === pill));
        this.filterSettingsPanel();
      });
    }
    this.settingsPanel.querySelectorAll(".spicetify-settings-section-title").forEach((hdr) => {
      hdr.addEventListener("click", () => {
        hdr.closest(".spicetify-settings-section")?.classList.toggle("is-collapsed");
      });
    });

    this.settingsPanel.addEventListener("input", (e) => {
      const input = e.target.closest("input[data-cfg], input[data-key]");
      if (!input) return;
      const key = input.dataset.cfg || input.dataset.key;
      const val = parseFloat(input.value);
      if (!Number.isFinite(val)) return;
      this.settings[key] = val;
      const entry = this._settingsSliders.get(key);
      const label = entry?.label || this.settingsPanel.querySelector(`[data-val="${key}"]`);
      if (label && SLIDER_FORMATS[key]) {
        label.textContent = SLIDER_FORMATS[key](val);
      }
      this.saveSettings();
      this.applyVisualStyles();
      if (BG_SLIDER_KEYS.has(key)) {
        this.applyCustomBackground();
      } else if (key === "syncOffsetMs") {
        this.syncWordCursor(this.currentTime || 0);
      } else if (key === "interludeThresholdSec") {
        const effectiveTime = (this.currentTime || 0) + (Number(this.settings.syncOffsetMs) || 0) / 1000;
        this.updateInterludeIndicator(effectiveTime, this.activeLineIndex);
      }
    });

    const spCustomBgFile = this._settingsRows.customBgFile;
    if (spCustomBgFile) {
      spCustomBgFile.addEventListener("change", (ev) => {
        const file = ev.target?.files?.[0];
        if (file) this.handleCustomBgFile(file);
        ev.target.value = "";
      });
    }

    this.settingsPanel.addEventListener("click", (e) => {
      const btn = e.target.closest("button");
      if (!btn) return;
      const group = btn.closest("[data-group]");
      if (group) {
        this.handleSettingsGroupClick(group, btn);
        return;
      }
      const act = btn.dataset.act;
      if (act === "apply-vibe-preset") {
        if (btn.dataset.vibe) this.applyVibePreset(btn.dataset.vibe);
      } else if (act === "upload-custom-bg") {
        this._settingsRows.customBgFile?.click();
      } else if (act === "apply-custom-bg-url") {
        const url = (this._settingsRows.customBgUrl?.value || "").trim();
        if (url) {
          this.setCustomBackground(url, /\.(mp4|webm|ogg|mov)(\?|$)/i.test(url) ? "video" : "image");
        }
      } else if (act === "clear-custom-bg") {
        this.clearCustomBackground();
        if (this._settingsRows.customBgUrl) this._settingsRows.customBgUrl.value = "";
      } else if (act === "copy-preset") {
        this.copySettingsPreset();
      } else if (act === "import-preset") {
        const { presetBox: box, presetInput: input } = this._settingsRows;
        if (box) {
          const isOpen = box.classList.toggle("is-open");
          if (isOpen && input) input.focus();
        }
      } else if (act === "apply-preset-import") {
        const { presetBox: box, presetInput: input } = this._settingsRows;
        const result = this.importSettingsPreset(input ? input.value : "");
        if (result.ok && box) {
          box.classList.remove("is-open");
          if (input) input.value = "";
        }
      } else if (act === "cancel-preset-import") {
        const { presetBox: box, presetInput: input } = this._settingsRows;
        if (box) box.classList.remove("is-open");
        if (input) input.value = "";
      } else if (act === "reset-keybinds") {
        this.keybinds = { ...DEFAULT_KEYBINDS };
        try { localStorage.removeItem(STORAGE_KEYBINDS_KEY); } catch (err) {}
        this.recordingKeybindAction = null;
        this.renderKeybindsList();
      } else if (act === "close-settings") {
        this.toggleSettingsPanel();
      } else if (act === "reset-settings") {
        this.resetAllSettings();
      }
    });
  },

  handleSettingsGroupClick(group, btn) {
    const key = group.dataset.group;
    let val = btn.dataset.val;
    if (key === "cleanFeed") {
      this.setCleanFeed(val === "true");
      return;
    }
    if (key === "idleTimeout") val = parseInt(val, 10);
    else if (ENUM_VALIDATORS[key]) val = normalizeEnum(key, val);
    else if (BOOLEAN_SETTINGS.has(key)) val = (val === "true");

    this.settings[key] = val;
    const cachedGrp = this._settingsGroups.get(key);
    const buttons = cachedGrp ? cachedGrp.buttons : Array.from(group.querySelectorAll(".spicetify-group-btn"));
    for (let i = 0; i < buttons.length; i++) {
      buttons[i].classList.toggle("is-active", buttons[i] === btn);
    }

    if (key === "textDirection") {
      this.updateTextDirection();
      if (this.codePlane) this.codePlane.classList.toggle("is-rtl", !!this.isRtlSong);
      for (let i = 0; i < this.cachedLineNodes.length; i++) {
        this.cachedLineNodes[i].row?.classList?.toggle("is-rtl", !!this.isRtlSong);
      }
      this.syncWordCursor(this.currentTime || 0);
    } else if (key === "lyricRevealMode") {
      this.applyLyricRevealMode();
      this.syncWordCursor(this.currentTime || 0);
    } else if (key === "annotationMode" || key === "showBackgroundVocals") {
      this.buildCodeDOM();
      this.syncWordCursor(this.currentTime || 0);
    } else if (key === "adlibMode" || key === "syntaxStyle") {
      this.recompileCurrentLyrics();
    } else if (key === "matchSongTheme") {
      if (val) {
        this.refreshCurrentTrackArtwork(true);
      } else {
        this._artworkReqId = (this._artworkReqId || 0) + 1;
        this.applyThemePreset(this.settings.themePreset);
      }
    } else if (key === "themePreset") {
      this.settings.matchSongTheme = false;
      this._artworkReqId = (this._artworkReqId || 0) + 1;
      this.applyThemePreset(val);
    } else if (key === "showCoverShowcase") {
      this.showCoverShowcase = val;
      this.resizeCanvas();
    } else if (key === "stageLayout") {
      this.setStageLayout(val);
      return;
    } else if (key === "kineticMode" || key === "kineticSpeed") {
      this._kineticChunkCache = { key: "", chunks: [] };
      this._lastKineticSignature = "";
      this.applyEditStudioState();
      this.syncWordCursor(this.currentTime || 0);
    } else if (STUDIO_SETTINGS_KEYS.has(key)) {
      if (key === "neonColorMode") this.syncActiveNeonGlowVars();
      if (key === "adaptiveScrim" || key === "backdropMode") this.applyAdaptiveScrimVars(this._lastAvgLuminance ?? 0.35);
      this.applyEditStudioState();
      this.resizeCanvas();
    }

    this.saveSettings();
    this.applyVisualStyles();
    this.syncControlsUI();
  },

  resetAllSettings() {
    Object.assign(this.settings, DEFAULT_SETTINGS);
    this.settings.cleanFeed = false;
    this.clearKineticStage(true);
    this.applyEditStudioState();
    this.applyLyricRevealMode();
    this.showCoverShowcase = this.settings.showCoverShowcase !== false;
    this.saveSettings();
    this.syncActiveNeonGlowVars();
    if (this.settings.matchSongTheme) this.refreshCurrentTrackArtwork(true);
    else this.applyThemePreset(this.settings.themePreset);
    this.updateTextDirection();
    if (Array.isArray(this.rawLyrics) && this.rawLyrics.length > 0) {
      this.recompileCurrentLyrics();
    } else if (this.compiledLines.length > 0) {
      this.buildCodeDOM();
      this.syncWordCursor(this.currentTime || 0);
    }
    this.resizeCanvas();
    this.applyVisualStyles();
    this.syncControlsUI();
    this.toggleSettingsPanel();
  },

  mountLockAndScreensaver() {
    this.lockOverlay = document.createElement("div");
    this.lockOverlay.id = "spicetify-ide-lock-overlay";
    this.lockOverlay.innerHTML = `
      <div class="spicetify-lock-header">
        <div class="spicetify-lock-badge">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
            <path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z"/>
          </svg>
          <span>Lock Screen</span>
        </div>
        <div class="spicetify-lock-clock" id="spicetify-lock-clock">--:--</div>
        <div class="spicetify-lock-date" id="spicetify-lock-date">---</div>
      </div>
      <div class="spicetify-lock-track-card">
        <div class="spicetify-lock-art-wrap">
          <img class="spicetify-lock-art" id="spicetify-lock-art" src="" alt="" />
          <span class="spicetify-lock-art-fallback" id="spicetify-lock-art-fallback" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"/></svg>
          </span>
        </div>
        <div style="overflow:hidden;min-width:0;flex:1;">
          <div class="spicetify-lock-track-status">
            <span class="spicetify-lock-pulse-dot"></span>
            <span class="spicetify-lock-status-label">Now Playing</span>
          </div>
          <div class="spicetify-lock-track-title" id="spicetify-lock-track-title">Spotify</div>
          <div class="spicetify-lock-track-artist" id="spicetify-lock-track-artist">Artist</div>
        </div>
        <div class="spicetify-lock-progress"><div class="spicetify-lock-progress-fill" id="spicetify-lock-progress-fill"></div></div>
      </div>
      <div class="spicetify-lock-hint"><kbd class="spicetify-kbd">Esc</kbd> <kbd class="spicetify-kbd">Space</kbd> <kbd class="spicetify-kbd">Click</kbd><span>or move mouse to unlock</span></div>
    `;
    this.lockOverlay.addEventListener("click", () => this.deactivateLockOrScreensaver());
    this.root.appendChild(this.lockOverlay);

    this._lockEls = {
      clock: this.lockOverlay.querySelector("#spicetify-lock-clock"),
      date: this.lockOverlay.querySelector("#spicetify-lock-date"),
      statusLabel: this.lockOverlay.querySelector(".spicetify-lock-status-label"),
      pulseDot: this.lockOverlay.querySelector(".spicetify-lock-pulse-dot"),
      title: this.lockOverlay.querySelector("#spicetify-lock-track-title"),
      artist: this.lockOverlay.querySelector("#spicetify-lock-track-artist"),
      art: this.lockOverlay.querySelector("#spicetify-lock-art"),
      artFallback: this.lockOverlay.querySelector("#spicetify-lock-art-fallback"),
      progFill: this.lockOverlay.querySelector("#spicetify-lock-progress-fill")
    };

    this.screensaverClock = document.createElement("div");
    this.screensaverClock.id = "spicetify-ide-screensaver-clock";
    this.root.appendChild(this.screensaverClock);
  },

  mountCoverShowcase() {
    if (!this.root) return;
    if (this.coverShowcase) this.coverShowcase.remove();

    const showcase = document.createElement("div");
    showcase.id = "spicetify-ide-cover-showcase";
    showcase.innerHTML = `
      <div class="spicetify-cover-art-frame" data-showcase="frame" title="Click to Play / Pause">
        <img class="spicetify-cover-art-img" data-showcase="art" alt="Album Cover" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" />
        <div class="spicetify-cover-art-overlay" data-showcase="overlay">Play / Pause</div>
      </div>
      <div class="spicetify-cover-showcase-meta">
        <div class="spicetify-cover-meta-left">
          <div class="spicetify-cover-showcase-title" data-showcase="title">Spotify IDE Visualizer</div>
          <div class="spicetify-cover-showcase-artist" data-showcase="artist">Spotify Artist</div>
          <div class="spicetify-cover-showcase-album" data-showcase="album"></div>
        </div>
        <div class="spicetify-cover-meta-right"></div>
      </div>
      <div class="spicetify-cover-controls">
        <div class="spicetify-cover-scrubber-wrap">
          <input type="range" class="spicetify-cover-scrubber" data-showcase="scrubber" min="0" max="200" step="0.1" value="0" title="Drag to seek" />
          <div class="spicetify-cover-times">
            <span class="spicetify-cover-time" data-showcase="time-cur">00:00</span>
            <span class="spicetify-cover-badge" data-showcase="status">Now Playing</span>
            <span class="spicetify-cover-time" data-showcase="time-rem">-00:00</span>
          </div>
        </div>
        <div class="spicetify-cover-main-transport">
          <button type="button" class="spicetify-cover-trans-btn" data-act="prev-track" title="Previous Track">
            <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><path d="M6 6h2v12H6zm3.5 6l8.5 6V6z"/></svg>
          </button>
          <button type="button" class="spicetify-cover-trans-btn is-play-main" data-act="play-pause" title="Play / Pause">
            <svg class="spicetify-icon-play" viewBox="0 0 24 24" width="28" height="28" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
            <svg class="spicetify-icon-pause" viewBox="0 0 24 24" width="28" height="28" fill="currentColor" style="display:none;"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>
          </button>
          <button type="button" class="spicetify-cover-trans-btn" data-act="next-track" title="Next Track">
            <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z"/></svg>
          </button>
        </div>
        <div class="spicetify-cover-sub-transport">
          <button type="button" class="spicetify-cover-sub-btn" data-act="repeat" title="Toggle Repeat">Repeat</button>
          <button type="button" class="spicetify-cover-sub-btn" data-act="shuffle" title="Toggle Shuffle">Shuffle</button>
        </div>
      </div>
    `;

    this._scEls = {
      frame: showcase.querySelector('[data-showcase="frame"]'),
      art: showcase.querySelector('[data-showcase="art"]'),
      title: showcase.querySelector('[data-showcase="title"]'),
      artist: showcase.querySelector('[data-showcase="artist"]'),
      album: showcase.querySelector('[data-showcase="album"]'),
      status: showcase.querySelector('[data-showcase="status"]'),
      overlay: showcase.querySelector('[data-showcase="overlay"]'),
      playIcon: showcase.querySelector(".spicetify-icon-play"),
      pauseIcon: showcase.querySelector(".spicetify-icon-pause"),
      cur: showcase.querySelector('[data-showcase="time-cur"]'),
      rem: showcase.querySelector('[data-showcase="time-rem"]'),
      scrubber: showcase.querySelector('[data-showcase="scrubber"]')
    };

    if (this._scEls.frame) {
      this._scEls.frame.addEventListener("click", (e) => {
        e.stopPropagation();
        Spicetify.Player?.togglePlay?.();
      });
    }

    bindScrubber(this, this._scEls.scrubber, (val) => {
      if (this._scEls.cur) this._scEls.cur.textContent = this.formatTime(val);
      if (this._scEls.rem) this._scEls.rem.textContent = "-" + this.formatTime(Math.max(0, (this.duration || 0) - val));
    });

    showcase.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-act]");
      if (!btn) return;
      const act = btn.dataset.act;
      if (act === "play-pause") Spicetify.Player?.togglePlay?.();
      else if (act === "prev-track") Spicetify.Player?.back?.();
      else if (act === "next-track") Spicetify.Player?.next?.();
      else if (act === "shuffle") Spicetify.Player?.toggleShuffle?.();
      else if (act === "repeat") Spicetify.Player?.toggleRepeat?.();
    });

    this.coverShowcase = showcase;
    this.root.appendChild(showcase);
  },

  mountPlayerDock() {
    if (!this.root) return;
    if (this.playerDock) this.playerDock.remove();

    const dock = document.createElement("div");
    dock.id = "spicetify-ide-player-dock";
    if (this.dockMinimized) dock.classList.add("is-minimized");
    dock.innerHTML = `
      <div class="spicetify-dock-scrubber-row">
        <span class="spicetify-dock-time" data-dock="time-cur">00:00</span>
        <input type="range" class="spicetify-dock-slider" data-dock="scrubber" min="0" max="200" step="0.1" value="0" title="Drag to seek" />
        <span class="spicetify-dock-time" data-dock="time-tot">00:00</span>
      </div>
      <div class="spicetify-dock-main-row">
        <div class="spicetify-dock-track">
          <img class="spicetify-dock-art" data-dock="art" alt="Cover" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" />
          <div class="spicetify-dock-meta">
            <div class="spicetify-dock-title" data-dock="title">Spotify IDE Visualizer</div>
            <div class="spicetify-dock-artist" data-dock="artist">Click any code line to seek</div>
          </div>
        </div>
        <div class="spicetify-dock-transport">
          <button type="button" class="spicetify-dock-btn" data-act="prev-track" title="Previous Track">|&lt;&lt;</button>
          <button type="button" class="spicetify-dock-btn is-play" data-act="play-pause" title="Play / Pause">Play</button>
          <button type="button" class="spicetify-dock-btn" data-act="next-track" title="Next Track">&gt;&gt;|</button>
        </div>
        <div class="spicetify-dock-extra-controls">
          <button type="button" class="spicetify-dock-btn" data-act="cycle-style">Style: ${this.settings.syntaxStyle || "mixed"}</button>
          <button type="button" class="spicetify-dock-btn ${this.settings.matchSongTheme ? "is-active" : ""}" data-act="toggle-theme">Theme</button>
          <button type="button" class="spicetify-dock-btn ${this.settings.dynamicWordZoom ? "is-active" : ""}" data-act="toggle-focus">Focus</button>
          <button type="button" class="spicetify-dock-btn ${this.showCoverShowcase ? "is-active" : ""}" data-act="toggle-cover">Cover</button>
          <button type="button" class="spicetify-dock-btn" data-act="toggle-settings">Settings</button>
          <button type="button" class="spicetify-dock-btn" data-act="toggle-fs">Full</button>
          <button type="button" class="spicetify-dock-btn" data-act="minimize">${this.dockMinimized ? "▲" : "▼"}</button>
        </div>
      </div>
    `;

    this._dockEls = {
      title: dock.querySelector('[data-dock="title"]'),
      artist: dock.querySelector('[data-dock="artist"]'),
      art: dock.querySelector('[data-dock="art"]'),
      cur: dock.querySelector('[data-dock="time-cur"]'),
      tot: dock.querySelector('[data-dock="time-tot"]'),
      scrubber: dock.querySelector('[data-dock="scrubber"]'),
      play: dock.querySelector('button[data-act="play-pause"]'),
      theme: dock.querySelector('button[data-act="toggle-theme"]'),
      style: dock.querySelector('button[data-act="cycle-style"]'),
      focus: dock.querySelector('button[data-act="toggle-focus"]'),
      cover: dock.querySelector('button[data-act="toggle-cover"]'),
      fs: dock.querySelector('button[data-act="toggle-fs"]')
    };

    bindScrubber(this, this._dockEls.scrubber, (val) => {
      if (this._dockEls.cur) this._dockEls.cur.textContent = this.formatTime(val);
    });

    dock.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-act]");
      if (!btn) return;
      const act = btn.dataset.act;
      if (act === "play-pause") Spicetify.Player?.togglePlay?.();
      else if (act === "prev-track") Spicetify.Player?.back?.();
      else if (act === "next-track") Spicetify.Player?.next?.();
      else if (act === "cycle-style") this.cycleSyntaxStyle();
      else if (act === "toggle-theme") this.toggleMatchSongTheme();
      else if (act === "toggle-focus") this.toggleFocusMode();
      else if (act === "toggle-cover") this.toggleCoverShowcase();
      else if (act === "toggle-settings") this.toggleSettingsPanel();
      else if (act === "toggle-fs") this.toggleFullscreen();
      else if (act === "minimize") {
        this.dockMinimized = !this.dockMinimized;
        dock.classList.toggle("is-minimized", this.dockMinimized);
        btn.textContent = this.dockMinimized ? "▲" : "▼";
      }
    });

    this.playerDock = dock;
    this.root.appendChild(dock);
  },

  syncPlaybackUI(force = false) {
    if (!force && (!this.root || !this.root.classList.contains("is-active"))) return;
    if (this.root) {
      this.root.classList.toggle("is-disabled", !this.enabled);
      this.root.classList.toggle("is-active-line-only", Boolean(this.settings.activeLineOnly));
      this.root.classList.toggle("is-fullscreen", Boolean(this.isFullscreen));
    }

    const { title, artist, album, artUrl, duration } = this.getTrackMetadata();
    const isPlaying = Boolean(Spicetify?.Player?.isPlaying?.());
    const curTime = this.currentTime || 0;
    this.duration = duration;
    this.updateStageProgress(curTime, duration);

    const curFormatted = this.formatTime(curTime);
    const maxStr = String(Math.max(1, Math.ceil(duration)));
    const valStr = String(clamp(curTime, 0, duration));

    const sc = this._scEls;
    if (sc) {
      if (sc.title && sc.title.textContent !== title) sc.title.textContent = title;
      if (sc.artist && sc.artist.textContent !== artist) sc.artist.textContent = artist;
      if (sc.album && sc.album.textContent !== album) sc.album.textContent = album;
      const statusText = isPlaying ? "Now Playing" : "Paused";
      if (sc.status && sc.status.textContent !== statusText) sc.status.textContent = statusText;
      const overlayText = isPlaying ? "Pause Track" : "Play Track";
      if (sc.overlay && sc.overlay.textContent !== overlayText) sc.overlay.textContent = overlayText;
      if (sc.art && artUrl && sc.art.getAttribute("src") !== artUrl) sc.art.src = artUrl;
      if (sc.playIcon && sc.pauseIcon) {
        sc.playIcon.style.display = isPlaying ? "none" : "block";
        sc.pauseIcon.style.display = isPlaying ? "block" : "none";
      }
      if (sc.cur && sc.cur.textContent !== curFormatted) sc.cur.textContent = curFormatted;
      const remFormatted = "-" + this.formatTime(Math.max(0, duration - curTime));
      if (sc.rem && sc.rem.textContent !== remFormatted) sc.rem.textContent = remFormatted;
      if (sc.scrubber && !this.isScrubbing) {
        if (sc.scrubber.max !== maxStr) sc.scrubber.max = maxStr;
        sc.scrubber.value = valStr;
      }
    }

    const dk = this._dockEls;
    if (dk) {
      if (dk.title && dk.title.textContent !== title) dk.title.textContent = title;
      const artistLine = album ? `${artist} • ${album}` : artist;
      if (dk.artist && dk.artist.textContent !== artistLine) dk.artist.textContent = artistLine;
      if (dk.art && artUrl && dk.art.getAttribute("src") !== artUrl) dk.art.src = artUrl;
      const totFormatted = this.formatTime(duration);
      if (dk.tot && dk.tot.textContent !== totFormatted) dk.tot.textContent = totFormatted;
      if (!this.isScrubbing) {
        if (dk.cur && dk.cur.textContent !== curFormatted) dk.cur.textContent = curFormatted;
        if (dk.scrubber) {
          if (dk.scrubber.max !== maxStr) dk.scrubber.max = maxStr;
          dk.scrubber.value = valStr;
        }
      }
      const playText = isPlaying ? "Pause" : "Play";
      if (dk.play && dk.play.textContent !== playText) dk.play.textContent = playText;
      if (dk.theme) dk.theme.classList.toggle("is-active", !!this.settings.matchSongTheme);
      const styleText = `Style: ${this.settings.syntaxStyle || "mixed"}`;
      if (dk.style && dk.style.textContent !== styleText) dk.style.textContent = styleText;
      if (dk.focus) dk.focus.classList.toggle("is-active", !!this.settings.dynamicWordZoom);
      if (dk.cover) dk.cover.classList.toggle("is-active", !!this.showCoverShowcase);
      if (dk.fs) dk.fs.classList.toggle("is-active", !!this.isFullscreen);
    }

    const pl = this._pillEls;
    if (pl) {
      if (pl.enable) {
        pl.enable.classList.toggle("is-on", !!this.enabled);
        const enableText = `⚡ ${this.enabled ? "ON" : "OFF"}`;
        if (pl.enable.textContent !== enableText) pl.enable.textContent = enableText;
      }
      if (pl.theme) pl.theme.classList.toggle("is-on", !!this.settings.matchSongTheme);
      const pillStyleText = `Style: ${this.settings.syntaxStyle || "mixed"}`;
      if (pl.style && pl.style.textContent !== pillStyleText) pl.style.textContent = pillStyleText;
      if (pl.settings) pl.settings.classList.toggle("is-on", !!this.settingsPanelOpen);
      if (pl.focus) {
        pl.focus.classList.toggle("is-on", !!this.settings.dynamicWordZoom);
        const focusText = `Focus: ${this.settings.dynamicWordZoom ? "ON" : "OFF"}`;
        if (pl.focus.textContent !== focusText) pl.focus.textContent = focusText;
      }
      if (pl.cover) pl.cover.classList.toggle("is-on", !!this.showCoverShowcase);
      if (pl.clean) pl.clean.classList.toggle("is-on", !!this.settings.cleanFeed);
      if (pl.fs) pl.fs.classList.toggle("is-on", !!this.isFullscreen);
    }
  },

  syncSettingsUI() {
    if (!this.settingsPanel || !this._settingsGroups) return;
    const s = this.settings;
    const syncGroup = (name, val) => {
      const grp = this._settingsGroups.get(name);
      if (!grp) return;
      const strVal = String(val);
      for (let i = 0; i < grp.buttons.length; i++) {
        grp.buttons[i].classList.toggle("is-active", grp.buttons[i].dataset.val === strVal);
      }
    };

    const neonVal = normalizeEnum("neonBorder", s.neonBorder);
    const stageLayout = normalizeEnum("stageLayout", s.stageLayout);
    const backdropMode = normalizeEnum("backdropMode", s.backdropMode);
    const frameRatio = normalizeEnum("frameRatio", s.frameRatio);
    const waveStyle = normalizeEnum("waveStyle", s.waveStyle);

    syncGroup("matchSongTheme", !!s.matchSongTheme);
    syncGroup("themePreset", s.themePreset || "cyberpunk");
    syncGroup("syntaxStyle", s.syntaxStyle || "mixed");
    syncGroup("lyricRevealMode", normalizeEnum("lyricRevealMode", s.lyricRevealMode));
    syncGroup("dynamicWordZoom", !!s.dynamicWordZoom);
    syncGroup("activeLineOnly", !!s.activeLineOnly);
    syncGroup("cleanFeed", !!s.cleanFeed);
    syncGroup("backdropMode", backdropMode);
    syncGroup("frameRatio", frameRatio);
    syncGroup("showFrameGuide", s.showFrameGuide !== false);
    syncGroup("cinematicFx", s.cinematicFx !== false);
    syncGroup("stageLayout", stageLayout);
    syncGroup("kineticMode", normalizeEnum("kineticMode", s.kineticMode));
    syncGroup("kineticSpeed", normalizeEnum("kineticSpeed", s.kineticSpeed));
    syncGroup("neonBorder", neonVal);
    syncGroup("neonBorderStyle", normalizeEnum("neonBorderStyle", s.neonBorderStyle));
    syncGroup("neonColorMode", normalizeEnum("neonColorMode", s.neonColorMode));
    syncGroup("waveStyle", waveStyle);
    syncGroup("lyricContrast", normalizeEnum("lyricContrast", s.lyricContrast));
    syncGroup("ideMode", s.ideMode !== false);
    syncGroup("fontFamily", normalizeEnum("fontFamily", s.fontFamily));
    syncGroup("showCoverShowcase", !!this.showCoverShowcase);
    syncGroup("kenBurnsMotion", s.kenBurnsMotion !== false);
    syncGroup("lowSpecMode", s.lowSpecMode === true);
    syncGroup("wordTrackingMode", s.wordTrackingMode || "stable");
    syncGroup("textDirection", s.textDirection || "auto");
    syncGroup("annotationMode", s.annotationMode || "both");
    syncGroup("showBackgroundVocals", s.showBackgroundVocals !== false);
    syncGroup("adlibMode", normalizeEnum("adlibMode", s.adlibMode));
    syncGroup("idleMode", s.idleMode || "lock");
    syncGroup("idleTimeout", Number(s.idleTimeout ?? 60));

    const r = this._settingsRows;
    if (r.guideRow) {
      const hasRatio = frameRatio !== "off";
      r.guideRow.style.opacity = hasRatio ? "1" : "0.4";
      r.guideRow.style.pointerEvents = hasRatio ? "auto" : "none";
    }
    if (r.cinRow) {
      const solid = isSolidBackdrop(backdropMode);
      r.cinRow.style.opacity = solid ? "0.4" : "1";
      r.cinRow.style.pointerEvents = solid ? "none" : "auto";
    }
    if (r.neonStatusPill) {
      r.neonStatusPill.textContent = neonVal === "vibrant" ? "Vibrant" : (neonVal === "subtle" ? "Subtle" : "Off");
      r.neonStatusPill.classList.toggle("is-active", neonVal !== "off");
    }
    if (r.neonStyleRow) r.neonStyleRow.classList.toggle("is-collapsed", neonVal === "off");
    if (r.neonColorRow) r.neonColorRow.classList.toggle("is-collapsed", neonVal === "off");
    const isKinetic = stageLayout === "kinetic";
    if (r.kModeRow) r.kModeRow.style.opacity = isKinetic ? "1" : "0.52";
    if (r.kSpeedRow) r.kSpeedRow.style.opacity = isKinetic ? "1" : "0.52";

    this._settingsSliders.forEach(({ input, label }, key) => {
      const val = s[key];
      if (val === undefined) return;
      if (input) input.value = String(val);
      if (label && SLIDER_FORMATS[key]) label.textContent = SLIDER_FORMATS[key](val);
    });

    this.syncVibePresetUI();

    const b = r.badges;
    if (b.stage) b.stage.textContent = `${s.themePreset || "cyberpunk"} · ${stageLayout}`;
    if (b.motion) b.motion.textContent = `${Math.round(s.fontSize)}px · ${s.wordTrackingMode || "stable"}`;
    if (b.backdrop) b.backdrop.textContent = `${backdropMode} · ${waveStyle}`;
    if (b.sync) b.sync.textContent = `${s.idleMode || "lock"} · ${Number(s.idleTimeout ?? 60)}s`;
    if (b.keys) b.keys.textContent = `${Object.keys(this.keybinds).length} keys`;
  },

  syncControlsUI() {
    this.syncPlaybackUI(true);
    this.syncSettingsUI();
  },

  toggleCoverShowcase() {
    this.showCoverShowcase = !this.showCoverShowcase;
    this.settings.showCoverShowcase = this.showCoverShowcase;
    this.saveSettings();
    this.resizeCanvas();
    this.syncControlsUI();
  },

  toggleFocusMode() {
    this.settings.dynamicWordZoom = !this.settings.dynamicWordZoom;
    if (!this.settings.dynamicWordZoom) {
      this.currentCameraZoom = 1.0;
      this.currentPanX = 0;
      this.targetPanX = 0;
      this.sustainedPanX = 0;
    }
    this.saveSettings();
    this.applyVisualStyles();
    this.syncControlsUI();
  },

  toggleMatchSongTheme() {
    this.settings.matchSongTheme = !this.settings.matchSongTheme;
    this.saveSettings();
    if (this.settings.matchSongTheme) {
      this.refreshCurrentTrackArtwork(true);
    } else {
      this._artworkReqId = (this._artworkReqId || 0) + 1;
      this.applyThemePreset(this.settings.themePreset);
    }
    this.syncControlsUI();
  },

  cycleSyntaxStyle() {
    const modes = ["mixed", "oop", "control", "pattern"];
    const idx = (modes.indexOf(this.settings.syntaxStyle || "mixed") + 1) % modes.length;
    this.settings.syntaxStyle = modes[idx];
    this.saveSettings();
    this.recompileCurrentLyrics();
    this.syncControlsUI();
  },

  toggleSettingsPanel() {
    this.settingsPanelOpen = !this.settingsPanelOpen;
    if (this.settingsPanel) {
      this.settingsPanel.style.display = this.settingsPanelOpen ? "flex" : "none";
      if (this.settingsPanelOpen) {
        this.renderKeybindsList();
      }
    }
    if (this.settingsPanelOpen) this.clearCursorIdleState();
    else this.resetCursorIdleTimer();
    this.syncControlsUI();
  },

  toggleVisualizer() {
    if (this.root.classList.contains("is-active")) this.hideVisualizer();
    else this.showVisualizer();
  },

  showVisualizer() {
    this.root.classList.add("is-active");
    this.resizeCanvas();
    this.onTrackChange();
    this.syncControlsUI();
    this.resumeRenderLoop();
  },

  hideVisualizer() {
    if (this.settings.cleanFeed) this.setCleanFeed(false);
    this.deactivateLockOrScreensaver();
    this.clearCursorIdleState();
    this.root.classList.remove("is-active");
    this.pauseRenderLoop();
  },

  toggleFullscreen() {
    this.isFullscreen = !this.isFullscreen;
    if (this.isFullscreen) {
      if (document.documentElement.requestFullscreen) {
        Promise.resolve(document.documentElement.requestFullscreen()).catch(() => {});
      }
      this.resetCursorIdleTimer();
    } else {
      if (document.fullscreenElement && document.exitFullscreen) {
        Promise.resolve(document.exitFullscreen()).catch(() => {});
      }
      this.clearCursorIdleState();
    }
    this.resizeCanvas();
    this.syncControlsUI();
  },

  nudgeSyncOffset(deltaMs, exactMs = null) {
    const current = Number(this.settings?.syncOffsetMs) || 0;
    const rawNext = exactMs !== null ? exactMs : current + deltaMs;
    const next = clamp(Math.round(rawNext), -1000, 1000);
    this.settings.syncOffsetMs = next;
    this.saveSettings();
    this.syncControlsUI();
    this.syncWordCursor(this.currentTime || 0);
    this.showSyncOffsetHud(next);
  },

  showHudToast(message, durationMs = 1500) {
    if (!this.syncHudEl || this.settings?.showHudToasts === false) return;
    this.syncHudEl.textContent = String(message || "");
    this.syncHudEl.classList.add("is-visible");
    if (this._syncHudTimer) clearTimeout(this._syncHudTimer);
    this._syncHudTimer = setTimeout(() => {
      this.syncHudEl?.classList.remove("is-visible");
      this._syncHudTimer = null;
    }, Math.max(300, Number(durationMs) || 1500));
  },

  showSyncOffsetHud(ms) {
    const rounded = Math.round(ms || 0);
    this.showHudToast(`sync: ${rounded > 0 ? "+" : ""}${rounded}ms`, 1200);
  },

  filterSettingsPanel() {
    if (!this.settingsPanel || !this._settingsSearchEls) return;
    const { input, clearBtn, emptyEl, sections } = this._settingsSearchEls;
    const q = (input?.value || "").trim().toLowerCase();
    const cat = this._settingsActiveCat || "all";
    if (clearBtn) clearBtn.classList.toggle("is-visible", q.length > 0);
    const mode = normalizeEnum("backdropMode", this.settings.backdropMode);

    let visibleSections = 0;
    for (let i = 0; i < sections.length; i++) {
      const sec = sections[i];
      const secCat = sec.dataset.sectionCat || "";
      if (!(q.length > 0 || cat === "all" || secCat === cat)) {
        sec.style.display = "none";
        continue;
      }
      const rows = sec.querySelectorAll(".spicetify-settings-row, .spicetify-keybind-row, .spicetify-preset-actions");
      let secMatches = 0;
      if (!q) {
        for (let j = 0; j < rows.length; j++) {
          const rs = rows[j].dataset.rowSetting;
          if (rs === "customBgControls") rows[j].style.display = mode === "custom" ? "" : "none";
          else if (rs === "artworkBgControls") rows[j].style.display = mode === "artwork" ? "" : "none";
          else rows[j].style.display = "";
        }
        secMatches = 1;
      } else {
        const titleText = (sec.querySelector(".spicetify-settings-section-title")?.textContent || "").toLowerCase();
        const titleHit = titleText.includes(q);
        for (let j = 0; j < rows.length; j++) {
          const hit = titleHit || (rows[j].textContent || "").toLowerCase().includes(q);
          rows[j].style.display = hit ? "" : "none";
          if (hit) secMatches++;
        }
        if (secMatches > 0) sec.classList.remove("is-collapsed");
      }
      sec.style.display = secMatches > 0 ? "" : "none";
      if (secMatches > 0) visibleSections++;
    }
    if (emptyEl) emptyEl.classList.toggle("is-visible", visibleSections === 0);
  },

  matchesKeybind(e, kb) {
    if (!kb) return false;
    const keyLower = (e.key || "").toLowerCase();
    const codeMatch = kb.code && e.code === kb.code;
    const keyMatch = kb.key && keyLower === kb.key.toLowerCase();
    if (!codeMatch && !keyMatch) return false;
    if ((e.ctrlKey || e.metaKey) !== !!(kb.ctrl || kb.meta)) return false;
    if (!!e.altKey !== !!kb.alt) return false;
    if (!!e.shiftKey !== !!kb.shift) return false;
    return true;
  },

  formatKeyDisplay(e) {
    const isMac = isMacPlatform();
    const parts = [];
    if (e.ctrlKey) parts.push(isMac ? "⌃" : "Ctrl");
    if (e.altKey) parts.push(isMac ? "⌥" : "Alt");
    if (e.shiftKey) parts.push(isMac ? "⇧" : "Shift");
    if (e.metaKey) parts.push(isMac ? "⌘" : "Cmd");

    let keyName = e.key;
    if (e.code === "Space" || keyName === " ") keyName = "Space";
    else if (e.code === "ArrowRight") keyName = "→";
    else if (e.code === "ArrowLeft") keyName = "←";
    else if (e.code === "ArrowUp") keyName = "↑";
    else if (e.code === "ArrowDown") keyName = "↓";
    else if (keyName.length === 1) keyName = keyName.toUpperCase();

    parts.push(keyName);
    return isMac ? parts.join("") : parts.join(" + ");
  },

  renderKeybindsList() {
    const list = this._settingsRows?.keybindsList;
    if (!list) return;
    list.innerHTML = "";
    const frag = document.createDocumentFragment();

    Object.keys(this.keybinds).forEach((actKey) => {
      const item = this.keybinds[actKey];
      const row = document.createElement("div");
      row.className = "spicetify-keybind-row";

      const action = document.createElement("span");
      action.className = "spicetify-keybind-action";
      action.textContent = item.name || actKey;

      const badge = document.createElement("button");
      badge.type = "button";
      badge.className = "spicetify-keybind-badge" + (this.recordingKeybindAction === actKey ? " is-recording" : "");
      badge.textContent = this.recordingKeybindAction === actKey ? "Press key..." : item.label;
      badge.dataset.actKey = actKey;
      badge.addEventListener("click", (e) => {
        e.stopPropagation();
        this.recordingKeybindAction = this.recordingKeybindAction === actKey ? null : actKey;
        this.renderKeybindsList();
      });

      row.appendChild(action);
      row.appendChild(badge);
      frag.appendChild(row);
    });
    list.appendChild(frag);
  },

  showPresetFeedback(message, isError = false) {
    const el = this._settingsRows?.presetFeedback;
    if (!el) return;
    el.textContent = String(message || "");
    el.classList.toggle("is-ok", !isError && Boolean(message));
    el.classList.toggle("is-err", isError && Boolean(message));
    if (this._presetFeedbackTimer) {
      clearTimeout(this._presetFeedbackTimer);
      this._presetFeedbackTimer = null;
    }
    if (message) {
      this._presetFeedbackTimer = setTimeout(() => {
        el.textContent = "";
        el.classList.remove("is-ok", "is-err");
        this._presetFeedbackTimer = null;
      }, 4000);
    }
  },

  exportSettingsPreset() {
    const { cleanFeed, ...persisted } = this.settings;
    const safeCustomUrl = typeof persisted.customBgUrl === "string" && /^https?:\/\//i.test(persisted.customBgUrl.trim())
      ? persisted.customBgUrl.trim()
      : "";
    return JSON.stringify({
      format: PRESET_FORMAT,
      version: PRESET_VERSION,
      target: "spicetify",
      settings: {
        ...persisted,
        backdropMode: normalizeEnum("backdropMode", persisted.backdropMode),
        frameRatio: normalizeEnum("frameRatio", persisted.frameRatio),
        lyricRevealMode: normalizeEnum("lyricRevealMode", persisted.lyricRevealMode),
        customBgUrl: safeCustomUrl
      }
    }, null, 2);
  },

  copySettingsPreset() {
    const json = this.exportSettingsPreset();
    const onSuccess = () => this.showPresetFeedback("Preset JSON copied to clipboard.", false);
    const fallbackCopy = () => {
      try {
        const ta = document.createElement("textarea");
        ta.value = json;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        ta.style.pointerEvents = "none";
        document.body.appendChild(ta);
        ta.select();
        const ok = typeof document.execCommand === "function" && document.execCommand("copy");
        ta.remove();
        if (ok) {
          onSuccess();
          return;
        }
      } catch (err) {}
      this.showPresetFeedback("Preset ready below (copy manually).", false);
      const { presetBox: box, presetInput: input } = this._settingsRows || {};
      if (box) box.classList.add("is-open");
      if (input) {
        input.value = json;
        if (typeof input.select === "function") input.select();
      }
    };

    if (typeof navigator !== "undefined" && navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      try {
        const res = navigator.clipboard.writeText(json);
        if (res && typeof res.then === "function") {
          res.then(onSuccess).catch(fallbackCopy);
          return json;
        }
        onSuccess();
        return json;
      } catch (err) {
        fallbackCopy();
        return json;
      }
    }
    fallbackCopy();
    return json;
  },

  importSettingsPreset(rawInput) {
    const fail = (error) => {
      this.showPresetFeedback(error, true);
      return { ok: false, error };
    };
    if (typeof rawInput !== "string" || !rawInput.trim()) return fail("Paste a JSON preset first.");
    const trimmed = rawInput.trim();
    if (trimmed.length > 50000) return fail("Preset JSON exceeds maximum size.");

    let parsed;
    try {
      parsed = JSON.parse(trimmed);
    } catch (err) {
      return fail("Invalid JSON syntax.");
    }

    const isPlainObj = (v) => Boolean(v) && typeof v === "object" && !Array.isArray(v);
    if (!isPlainObj(parsed)) return fail("Preset must be a JSON object.");

    let sourceSettings = parsed;
    if (Object.prototype.hasOwnProperty.call(parsed, "settings")) {
      if (!isPlainObj(parsed.settings)) return fail("Preset settings field must be an object.");
      sourceSettings = parsed.settings;
    }

    const validated = {};
    let appliedCount = 0;

    for (const [key, value] of Object.entries(sourceSettings)) {
      if (key === "__proto__" || key === "constructor" || key === "prototype" || key === "cleanFeed") continue;
      if (Object.prototype.hasOwnProperty.call(NUMERIC_RANGES, key)) {
        if (typeof value === "number" && Number.isFinite(value)) {
          const [min, max] = NUMERIC_RANGES[key];
          validated[key] = clamp(value, min, max);
          appliedCount++;
        }
      } else if (BOOLEAN_SETTINGS.has(key)) {
        if (typeof value === "boolean") {
          validated[key] = value;
          appliedCount++;
        }
      } else if (key === "themePreset" || ENUM_VALIDATORS[key]) {
        const valid = validateEnum(key, value);
        if (valid !== null) {
          validated[key] = valid;
          appliedCount++;
        }
      } else if (key === "customBgUrl" && typeof value === "string") {
        const url = value.trim();
        if (url === "" || /^https?:\/\//i.test(url)) {
          validated[key] = url;
          appliedCount++;
        }
      }
    }

    if (appliedCount === 0) return fail("No valid settings found in preset.");

    if (Object.prototype.hasOwnProperty.call(validated, "themePreset") && !Object.prototype.hasOwnProperty.call(validated, "matchSongTheme")) {
      validated.matchSongTheme = false;
    }

    Object.assign(this.settings, validated);
    this.settings.cleanFeed = false;
    this.showCoverShowcase = this.settings.showCoverShowcase !== false;

    if (this.settings.matchSongTheme) {
      this.refreshCurrentTrackArtwork(true);
    } else {
      this._artworkReqId = (this._artworkReqId || 0) + 1;
      this.applyThemePreset(this.settings.themePreset);
    }

    this.applyEditStudioState();
    this.applyLyricRevealMode();
    this.updateTextDirection();

    if (Array.isArray(this.rawLyrics) && this.rawLyrics.length > 0) {
      this.recompileCurrentLyrics();
    } else if (this.compiledLines.length > 0) {
      this.buildCodeDOM();
      this.syncWordCursor(this.currentTime || 0);
    }

    this.saveSettings();
    this.resizeCanvas();
    this.applyVisualStyles();
    this.syncControlsUI();

    this.showPresetFeedback(`Imported ${appliedCount} setting${appliedCount === 1 ? "" : "s"}.`, false);
    return { ok: true, appliedCount };
  },

  mountCommandPalette() {
    if (!this.root || this.commandPaletteEl) return;
    const cp = document.createElement("div");
    cp.className = "spicetify-ide-command-palette";
    cp.setAttribute("role", "dialog");
    cp.setAttribute("aria-label", "Command Palette");
    cp.innerHTML = `
      <div class="spicetify-ide-command-palette-card">
        <div class="spicetify-cp-input-wrap">
          <input type="text" class="spicetify-cp-input" data-cp-input placeholder="Type a command, vibe, theme, stage, backdrop..." aria-label="Command search" />
          <span class="spicetify-cp-esc">Esc</span>
        </div>
        <div class="spicetify-cp-list" data-cp-list></div>
      </div>
    `;
    const input = cp.querySelector("[data-cp-input]");
    const list = cp.querySelector("[data-cp-list]");
    this._cpEls = { input, list };

    cp.addEventListener("click", (e) => {
      if (e.target === cp) {
        this.closeCommandPalette();
        return;
      }
      const itemBtn = e.target.closest("[data-cp-idx]");
      if (itemBtn) {
        this.executeCommandPaletteItem(parseInt(itemBtn.dataset.cpIdx, 10), e.shiftKey);
      }
    });

    if (input) {
      input.addEventListener("input", () => {
        this._paletteSelectedIndex = 0;
        this.renderCommandPaletteList(input.value);
      });
      input.addEventListener("keydown", (e) => {
        if (e.key === "ArrowDown") {
          e.preventDefault();
          if (this._paletteFiltered.length) {
            this._paletteSelectedIndex = (this._paletteSelectedIndex + 1) % this._paletteFiltered.length;
            this.renderCommandPaletteList(input.value, true);
          }
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          if (this._paletteFiltered.length) {
            this._paletteSelectedIndex = (this._paletteSelectedIndex - 1 + this._paletteFiltered.length) % this._paletteFiltered.length;
            this.renderCommandPaletteList(input.value, true);
          }
        } else if (e.key === "Enter") {
          e.preventDefault();
          this.executeCommandPaletteItem(this._paletteSelectedIndex, e.shiftKey);
        } else if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          this.closeCommandPalette();
        }
      });
    }

    this.commandPaletteEl = cp;
    this.root.appendChild(cp);
  },

  getCommandPaletteItems() {
    const s = this.settings;
    const items = [];

    Object.keys(VIBE_PRESETS).forEach((id) => {
      const p = VIBE_PRESETS[id];
      items.push({
        cat: "Vibe",
        label: p.label,
        key: id === "cyberpunk-neon" ? "V" : "",
        active: normalizeEnum("stageLayout", s.stageLayout) === p.stageLayout && normalizeEnum("neonBorder", s.neonBorder) === p.neonBorder && (s.themePreset || "cyberpunk") === p.themePreset && normalizeEnum("backdropMode", s.backdropMode) === p.backdropMode,
        run: () => this.applyVibePreset(id, true)
      });
    });

    [
      { id: "classic", label: "Stage: Classic 3D", key: "Shift+G" },
      { id: "immersive", label: "Stage: Immersive Album", key: "I" },
      { id: "kinetic", label: "Stage: Kinetic 3D", key: "G" }
    ].forEach((st) => {
      items.push({
        cat: "Stage",
        label: st.label,
        key: st.key,
        active: normalizeEnum("stageLayout", s.stageLayout) === st.id,
        run: () => this.setStageLayout(st.id, true)
      });
    });

    items.push({
      cat: "Theme",
      label: "Theme: Song-Adaptive",
      key: "T",
      active: !!s.matchSongTheme,
      run: () => {
        this.settings.matchSongTheme = true;
        this.saveSettings();
        this.refreshCurrentTrackArtwork(true);
        this.syncControlsUI();
        this.showHudToast("Theme: Song-Adaptive");
      }
    });

    Object.keys(CURATED_THEMES).forEach((tKey) => {
      const pretty = THEME_LABELS[tKey] || tKey;
      items.push({
        cat: "Theme",
        label: `Theme: ${pretty}`,
        key: "",
        active: !s.matchSongTheme && s.themePreset === tKey,
        run: () => {
          this.settings.matchSongTheme = false;
          this._artworkReqId = (this._artworkReqId || 0) + 1;
          this.applyThemePreset(tKey);
          this.saveSettings();
          this.syncControlsUI();
          this.showHudToast(`Theme: ${pretty}`);
        }
      });
    });

    ["ambient", "simple", "artwork", "vignette", "black", "green", "blue"].forEach((bd) => {
      items.push({
        cat: "Backdrop",
        label: `Backdrop: ${bd}`,
        key: "",
        active: normalizeEnum("backdropMode", s.backdropMode) === bd,
        run: () => {
          this.settings.backdropMode = bd;
          this.saveSettings();
          this.applyEditStudioState();
          this.resizeCanvas();
          this.syncControlsUI();
          this.showHudToast(`Backdrop: ${bd}`);
        }
      });
    });

    ENUM_VALIDATORS.waveStyle.values.forEach((ws) => {
      items.push({
        cat: "Waves",
        label: `Wave Style: ${ws}`,
        key: "",
        active: normalizeEnum("waveStyle", s.waveStyle) === ws,
        run: () => {
          this.settings.waveStyle = ws;
          this.saveSettings();
          this.applyEditStudioState();
          this.syncControlsUI();
          this.showHudToast(`Waves: ${ws}`);
        }
      });
    });

    ENUM_VALIDATORS.lyricRevealMode.values.forEach((rm) => {
      items.push({
        cat: "Reveal",
        label: `Reveal Mode: ${rm}`,
        key: "",
        active: normalizeEnum("lyricRevealMode", s.lyricRevealMode) === rm,
        run: () => {
          this.settings.lyricRevealMode = rm;
          this.saveSettings();
          this.applyLyricRevealMode();
          this.syncWordCursor(this.currentTime || 0);
          this.syncControlsUI();
          this.showHudToast(`Reveal: ${rm}`);
        }
      });
    });

    items.push(
      { cat: "Action", label: "Lock Screen / Screensaver", key: "Ctrl+Alt+S", active: this.isLockActive, run: () => { this.activateLockOrScreensaver(true); this.showHudToast("Lock Screen"); } },
      { cat: "Action", label: "Toggle Clean Feed", key: "E", active: !!s.cleanFeed, run: () => { this.setCleanFeed(!this.settings.cleanFeed); this.showHudToast(`Clean Feed: ${this.settings.cleanFeed ? "ON" : "OFF"}`); } },
      { cat: "Action", label: "Nudge Sync +25ms", key: "]", active: false, run: () => this.nudgeSyncOffset(25) },
      { cat: "Action", label: "Nudge Sync -25ms", key: "[", active: false, run: () => this.nudgeSyncOffset(-25) },
      { cat: "Action", label: "Copy Preset JSON", key: "", active: false, run: () => { this.copySettingsPreset(); this.showHudToast("Preset JSON copied"); } },
      { cat: "Action", label: "Open / Close Settings", key: "S", active: this.settingsPanelOpen, run: () => this.toggleSettingsPanel() },
      { cat: "Action", label: "Reset Layout to Classic", key: "", active: false, run: () => this.setStageLayout("classic", true) }
    );
    return items;
  },

  renderCommandPaletteList(query = "", preserveSelection = false) {
    const listEl = this._cpEls?.list;
    if (!listEl) return;
    const q = String(query || "").trim().toLowerCase();
    const all = this.getCommandPaletteItems();
    const filtered = q ? all.filter((it) => `${it.cat} ${it.label}`.toLowerCase().includes(q)) : all;
    this._paletteFiltered = filtered;
    if (!preserveSelection || this._paletteSelectedIndex >= filtered.length) {
      this._paletteSelectedIndex = 0;
    }

    listEl.innerHTML = "";
    if (!filtered.length) {
      const empty = document.createElement("div");
      empty.className = "spicetify-cp-empty";
      empty.textContent = "No matching commands";
      listEl.appendChild(empty);
      return;
    }

    const frag = document.createDocumentFragment();
    for (let idx = 0; idx < filtered.length; idx++) {
      const it = filtered[idx];
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "spicetify-cp-item" + (idx === this._paletteSelectedIndex ? " is-selected" : "");
      btn.dataset.cpIdx = String(idx);

      const left = document.createElement("span");
      left.className = "spicetify-cp-item-left";
      const cat = document.createElement("span");
      cat.className = "spicetify-cp-cat";
      cat.textContent = it.cat;
      const lbl = document.createElement("span");
      lbl.className = "spicetify-cp-label";
      lbl.textContent = it.label;
      left.appendChild(cat);
      left.appendChild(lbl);

      const right = document.createElement("span");
      right.className = "spicetify-cp-right";
      if (it.active) {
        const badge = document.createElement("span");
        badge.className = "spicetify-cp-active-badge";
        badge.textContent = "Active";
        right.appendChild(badge);
      }
      if (it.key) {
        const chip = document.createElement("span");
        chip.className = "spicetify-cp-keychip";
        chip.textContent = it.key;
        right.appendChild(chip);
      }
      btn.appendChild(left);
      btn.appendChild(right);
      frag.appendChild(btn);
    }
    listEl.appendChild(frag);
  },

  executeCommandPaletteItem(idx, keepOpen = false) {
    const item = this._paletteFiltered?.[idx];
    if (!item || typeof item.run !== "function") return;
    item.run();
    if (keepOpen) {
      this.renderCommandPaletteList(this._cpEls?.input?.value || "", true);
    } else {
      this.closeCommandPalette();
    }
  },

  openCommandPalette() {
    if (!this.commandPaletteEl || this.settings.cleanFeed) return;
    this.commandPaletteOpen = true;
    this.commandPaletteEl.classList.add("is-open");
    this._paletteSelectedIndex = 0;
    const input = this._cpEls?.input;
    if (input) input.value = "";
    this.renderCommandPaletteList("");
    if (input && typeof input.focus === "function") input.focus();
    this.clearCursorIdleState();
  },

  closeCommandPalette() {
    if (!this.commandPaletteEl) return;
    this.commandPaletteOpen = false;
    this.commandPaletteEl.classList.remove("is-open");
    this.resetCursorIdleTimer();
  },

  toggleCommandPalette(forceOpen = null) {
    const target = forceOpen === null ? !this.commandPaletteOpen : Boolean(forceOpen);
    if (target) this.openCommandPalette();
    else this.closeCommandPalette();
  },

  registerTopbarButton() {
    if (Spicetify.Topbar?.Button) {
      new Spicetify.Topbar.Button(
        "3D IDE Lyrics",
        '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M9.4 16.6L4.8 12l4.6-4.6L8 6l-6 6 6 6 1.4-1.4zm5.2 0l4.6-4.6-4.6-4.6L16 6l6 6-6 6-1.4-1.4z"/></svg>',
        () => this.toggleVisualizer()
      );
    }
  },

  bindKeyboardShortcuts() {
    this._keydownHandler = (e) => {
      this._lastActivityTime = Date.now();
      const key = (e.key || "").toLowerCase();
      const code = e.code || "";
      const activeTag = document.activeElement?.tagName?.toLowerCase();
      const isInput = activeTag === "input" || activeTag === "textarea" || activeTag === "select" || Boolean(document.activeElement?.isContentEditable);
      const isVisible = Boolean(this.root?.classList.contains("is-active"));
      const hasCtrlOrCmd = e.ctrlKey || e.metaKey;

      if (this.recordingKeybindAction) {
        if (["Control", "Alt", "Shift", "Meta"].includes(e.key)) return;
        e.preventDefault();
        e.stopPropagation();
        if (key === "escape" || code === "Escape") {
          this.recordingKeybindAction = null;
          this.renderKeybindsList();
          return;
        }
        const actKey = this.recordingKeybindAction;
        this.keybinds[actKey] = {
          ...(this.keybinds[actKey] || {}),
          label: this.formatKeyDisplay(e),
          key,
          code,
          ctrl: !!e.ctrlKey,
          alt: !!e.altKey,
          shift: !!e.shiftKey,
          meta: !!e.metaKey
        };
        this.recordingKeybindAction = null;
        try { localStorage.setItem(STORAGE_KEYBINDS_KEY, JSON.stringify(this.keybinds)); } catch (err) {}
        this.renderKeybindsList();
        return;
      }

      if (key === "escape") {
        if (this.commandPaletteOpen) {
          e.preventDefault();
          this.closeCommandPalette();
          return;
        }
        if (this.settingsPanelOpen) {
          e.preventDefault();
          this.toggleSettingsPanel();
          return;
        }
        if (this.isLockActive) {
          e.preventDefault();
          if (e.repeat) return;
          this.deactivateLockOrScreensaver();
          return;
        }
        if (this.settings.cleanFeed) {
          e.preventDefault();
          this.setCleanFeed(false);
          return;
        }
        if (this.isFullscreen) {
          e.preventDefault();
          this.toggleFullscreen();
          return;
        }
      }

      if (this.isLockActive) {
        e.preventDefault();
        if (e.repeat) return;
        this.deactivateLockOrScreensaver();
        return;
      }

      if (!isInput || hasCtrlOrCmd || e.altKey) {
        if (isVisible && !this.settings.cleanFeed && this.matchesKeybind(e, this.keybinds.commandPalette)) {
          e.preventDefault();
          this.toggleCommandPalette();
          return;
        }
        if (this.matchesKeybind(e, this.keybinds.screensaverLock)) {
          e.preventDefault();
          if (this.isLockActive) this.deactivateLockOrScreensaver();
          else this.activateLockOrScreensaver(true);
          return;
        }
        if (this.matchesKeybind(e, this.keybinds.toggleVisualizer)) {
          e.preventDefault();
          this.toggleVisualizer();
          return;
        }
        if (this.matchesKeybind(e, this.keybinds.toggleFullscreen)) {
          e.preventDefault();
          this.showVisualizer();
          this.toggleFullscreen();
          return;
        }
      }

      if (isInput || this.commandPaletteOpen || !isVisible) return;

      const actions = [
        [this.keybinds.toggleSettings, () => this.toggleSettingsPanel()],
        [this.keybinds.toggleCleanFeed, () => this.setCleanFeed(!this.settings.cleanFeed)],
        [this.keybinds.toggleImmersive, () => this.setStageLayout(this.settings.stageLayout === "immersive" ? "classic" : "immersive")],
        [this.keybinds.cycleStage, () => this.cycleStageLayout()],
        [this.keybinds.toggleKinetic, () => this.setStageLayout(this.settings.stageLayout === "kinetic" ? "classic" : "kinetic")],
        [this.keybinds.cycleVibe, () => this.cycleVibePreset()],
        [this.keybinds.cycleTheme, () => this.cycleCuratedTheme()],
        [this.keybinds.playPause, () => Spicetify.Player?.togglePlay?.()],
        [this.keybinds.nextTrack, () => Spicetify.Player?.next?.()],
        [this.keybinds.prevTrack, () => Spicetify.Player?.back?.()]
      ];
      for (let i = 0; i < actions.length; i++) {
        if (this.matchesKeybind(e, actions[i][0])) {
          e.preventDefault();
          actions[i][1]();
          return;
        }
      }

      const noModifiers = !e.ctrlKey && !e.altKey && !e.metaKey && !e.shiftKey;
      const navModifiers = (e.shiftKey || e.ctrlKey || e.metaKey) && !e.altKey;

      if (noModifiers && (code === "KeyK" || key === "k")) {
        e.preventDefault();
        Spicetify.Player?.togglePlay?.();
        return;
      }
      if ((navModifiers && (code === "ArrowRight" || key === "arrowright")) || (noModifiers && (code === "KeyN" || key === "n"))) {
        e.preventDefault();
        Spicetify.Player?.next?.();
        return;
      }
      if ((navModifiers && (code === "ArrowLeft" || key === "arrowleft")) || (noModifiers && (code === "KeyP" || key === "p"))) {
        e.preventDefault();
        Spicetify.Player?.back?.();
        return;
      }
      if (noModifiers && (code === "ArrowRight" || key === "arrowright")) {
        e.preventDefault();
        const cur = (Spicetify.Player?.getProgress?.() ?? (this.currentTime * 1000)) || 0;
        Spicetify.Player?.seek?.(cur + 5000);
        return;
      }
      if (noModifiers && (code === "ArrowLeft" || key === "arrowleft")) {
        e.preventDefault();
        const cur = (Spicetify.Player?.getProgress?.() ?? (this.currentTime * 1000)) || 0;
        Spicetify.Player?.seek?.(Math.max(0, cur - 5000));
        return;
      }
      if (noModifiers && (code === "KeyF" || key === "f")) {
        e.preventDefault();
        this.toggleFullscreen();
        return;
      }
      if (!e.ctrlKey && !e.altKey && !e.metaKey) {
        if (code === "BracketLeft" || e.key === "[") {
          e.preventDefault();
          this.nudgeSyncOffset(-25);
        } else if (code === "BracketRight" || e.key === "]") {
          e.preventDefault();
          this.nudgeSyncOffset(25);
        } else if (code === "Backslash" || e.key === "\\") {
          e.preventDefault();
          this.nudgeSyncOffset(null, 0);
        }
      }
    };
    window.addEventListener("keydown", this._keydownHandler);
  }
};
