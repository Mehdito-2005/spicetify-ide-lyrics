class SpicetifyIDELyricsEngine {
  constructor() {
    this.version = "1.3.1";
    this.enabled = true;
    this.isFullscreen = false;
    this.isLockActive = false;
    this.currentLockMode = "lock";
    this._lockActivatedAt = 0;
    this._lockInitialMouse = null;
    this._preLockFullscreen = false;
    this._lastActivityTime = Date.now();
    this._lockClockTimer = null;
    this._screensaverClockTimer = null;
    this._idleCheckTimer = null;

    let storedSettings = {};
    try {
      const saved = localStorage.getItem(STORAGE_SETTINGS_KEY);
      if (saved) storedSettings = JSON.parse(saved);
      const savedEnabled = localStorage.getItem(STORAGE_ENABLED_KEY);
      if (savedEnabled !== null) this.enabled = savedEnabled === "true";
    } catch (e) {}

    this.settings = { ...DEFAULT_SETTINGS, ...storedSettings, cleanFeed: false };
    Object.keys(ENUM_VALIDATORS).forEach((key) => {
      this.settings[key] = normalizeEnum(key, this.settings[key]);
    });
    this.settings.artworkBgOpacity = clamp(Number(this.settings.artworkBgOpacity) || 0.82, 0.20, 1);
    this.settings.artworkBgBlur = clamp(Number(this.settings.artworkBgBlur) || 0, 0, 48);
    this.settings.interludeThresholdSec = clamp(Number(this.settings.interludeThresholdSec) || 3.5, 1.0, 15.0);
    this.settings.ideMode = this.settings.ideMode !== false;
    this.settings.showFrameGuide = this.settings.showFrameGuide !== false;
    this.settings.cinematicFx = this.settings.cinematicFx !== false;
    this.settings.showHudToasts = this.settings.showHudToasts !== false;
    this.settings.kenBurnsMotion = this.settings.kenBurnsMotion !== false;
    this.settings.adaptiveScrim = this.settings.adaptiveScrim !== false;
    this.settings.energyEmphasis = this.settings.energyEmphasis !== false;
    this.settings.lowSpecMode = this.settings.lowSpecMode === true;

    this._kineticWordHistory = [];
    this._kineticWordSeq = 0;
    this._lastKineticSignature = "";
    this._lastKineticSpawnMs = 0;
    this._lastKineticLineIdx = -1;
    this._lastKineticChunkIdx = -1;
    this._kineticChunkCache = { key: "", chunks: [] };
    this._spectrumBands = new Float32Array(32);
    this._lastRevealMode = null;
    this._presetFeedbackTimer = null;
    this._ambientMotes = null;
    this._lastCinematicBassStr = "";
    this._lastVignetteOpacityStr = "";
    this._songEnergy = 0;
    this._lastSongEnergyStr = "";
    this._lastTransformStr = "";
    this._lastFontFamily = "";
    this._lastProgressPct = "";
    this._artworkPaletteCache = new Map();
    this._lastAvgLuminance = 0.35;
    this._noLyricsTimer = null;
    this.commandPaletteEl = null;
    this.commandPaletteOpen = false;
    this._paletteFiltered = [];
    this._paletteSelectedIndex = 0;
    this.noLyricsBannerEl = null;
    this.showCoverShowcase = this.settings.showCoverShowcase !== false;
    this.dockMinimized = false;
    this.isScrubbing = false;
    this.lastArtworkTrackUrl = "";
    this.rawLyrics = [];
    this.palette = { ...(CURATED_THEMES[this.settings.themePreset] || DEFAULT_PALETTE) };
    this._albumContrastGlow = null;
    this.audioState = { bassPulse: 0 };
    this.currentCameraZoom = 1.0;
    this.isCurrentlySpeaking = false;
    this._lastBeatFired = 0;
    this.compiledLines = [];
    this.cachedLineNodes = [];
    this.activeLineIndex = -1;
    this.activeTokenIndex = -1;
    this.currentScrollRem = 0;
    this.targetScrollRem = 0;
    this.currentTime = 0;
    this.duration = 0;
    this.currentTrackId = null;
    this.lyricsCache = new Map();
    this.settingsPanelOpen = false;
    this.rafId = null;
    this._destroyed = false;
    this._renderCallback = null;
    this._lastCssVarsSig = "";

    let storedKeybinds = {};
    try {
      const savedKb = localStorage.getItem(STORAGE_KEYBINDS_KEY);
      if (savedKb) storedKeybinds = JSON.parse(savedKb);
    } catch (e) {}
    this.keybinds = { ...DEFAULT_KEYBINDS, ...storedKeybinds };
    this.recordingKeybindAction = null;
  }

  init() {
    window.__SPICETIFY_IDE_LYRICS_ACTIVE__ = this;
    this.injectStyles();
    this.mountDOM();
    this.bindPlayerEvents();
    this.bindKeyboardShortcuts();
    this.registerTopbarButton();
    this.initIdleWatcher();
    this.startRenderLoop();
    this.onTrackChange();
    console.log(`[Spicetify IDE Lyrics] Initialized v${this.version}`);
  }

  injectStyles() {
    if (document.getElementById("spicetify-ide-lyrics-styles")) return;
    const style = document.createElement("style");
    style.id = "spicetify-ide-lyrics-styles";
    style.textContent = EXTENSION_CSS;
    document.head.appendChild(style);
  }

  applyVisualStyles() {
    const s = this.settings;
    if (!this.root) return;
    const lineHeightVal = (1.48 * (s.lineSpacing || 1)).toFixed(3);
    const glowMultVal = Number(s.glowIntensity || 1).toFixed(2);
    const cssSig = `${s.fontSize}|${lineHeightVal}|${glowMultVal}`;
    if (this._lastCssVarsSig !== cssSig) {
      this._lastCssVarsSig = cssSig;
      this.root.style.setProperty("--ide-font-size", `${s.fontSize}px`);
      this.root.style.setProperty("--ide-line-height", lineHeightVal);
      this.root.style.setProperty("--ide-glow-mult", glowMultVal);
    }
    if (!this.codePlane) return;

    const fk = normalizeEnum("fontFamily", s.fontFamily);
    const nextFont = SPICETIFY_FONT_MAP[fk] || SPICETIFY_FONT_MAP.mono;
    if (this._lastFontFamily !== nextFont) {
      this._lastFontFamily = nextFont;
      this.codePlane.style.fontFamily = nextFont;
    }

    const isCompact = Boolean(this._isCompact || this.root.classList.contains("is-compact"));
    if (!s.dynamicWordZoom || isCompact) {
      this.currentCameraZoom = 1.0;
      this.currentPanX = 0;
      this.targetPanX = 0;
      this.sustainedPanX = 0;
    }

    let nextTransform;
    if (isCompact) {
      nextTransform = `translateY(${this.currentScrollRem.toFixed(1)}px)`;
    } else {
      const zoom = this.currentCameraZoom || 1.0;
      const bounceScale = s.beatBounce ? (this.audioState.bassPulse * 0.024 * (s.bounceIntensity || 1.2)) : 0;
      const totalScale = zoom + bounceScale;
      const effectiveRotY = this.isRtlSong ? -s.rotY : s.rotY;
      const panX = this.currentPanX ?? 0;
      nextTransform = `translate3d(${panX.toFixed(1)}px, ${this.currentScrollRem.toFixed(1)}px, 0px) rotateX(${s.rotX}deg) rotateY(${effectiveRotY}deg) rotateZ(${s.rotZ}deg) scale(${totalScale.toFixed(3)})`;
    }

    if (this._lastTransformStr !== nextTransform || !this.codePlane.style.transform) {
      this._lastTransformStr = nextTransform;
      this.codePlane.style.transform = nextTransform;
    }
  }

  saveSettings() {
    try {
      const { cleanFeed, ...persisted } = this.settings;
      localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(persisted));
    } catch (e) {}
  }

  applyLyricRevealMode() {
    const mode = normalizeEnum("lyricRevealMode", this.settings.lyricRevealMode);
    this.settings.lyricRevealMode = mode;
    if (this.codePlane) {
      this.codePlane.classList.toggle("is-typewriter", mode === "typewriter");
    }
    this._lastRevealMode = null;
    this.activeTokenIndex = -1;
  }

  bindPlayerEvents() {
    this._spSongChangeHandler = () => {
      if (!this._destroyed) this.onTrackChange();
    };
    this._spProgressHandler = (e) => {
      if (this._destroyed) return;
      this.currentTime = (e.data || 0) / 1000;
      this._lastProgressWallMs = performance.now();
      if (!this.root?.classList.contains("is-active")) return;
      this.syncWordCursor(this.currentTime, this._lastProgressWallMs);
      this.syncPlaybackUI();
    };
    this._spPlayPauseHandler = () => {
      if (this._destroyed) return;
      this._lastActivityTime = Date.now();
      const isPlaying = Boolean(Spicetify?.Player?.isPlaying?.());
      if (this.root) this.root.classList.toggle("is-paused", !isPlaying);
      if (!this.root?.classList.contains("is-active")) return;
      this.syncWordCursor(this.currentTime || 0);
      this.syncPlaybackUI();
    };
    Spicetify.Player.addEventListener("songchange", this._spSongChangeHandler);
    Spicetify.Player.addEventListener("onprogress", this._spProgressHandler);
    Spicetify.Player.addEventListener("onplaypause", this._spPlayPauseHandler);
  }

  syncWordCursor(curTime, nowMs = performance.now()) {
    if (!this.compiledLines.length) return;
    const offsetSec = (Number(this.settings.syncOffsetMs) || 0) / 1000;
    const effectiveTime = curTime + offsetSec;
    const revealMode = normalizeEnum("lyricRevealMode", this.settings.lyricRevealMode);
    const isTypewriter = revealMode === "typewriter";
    const modeChanged = this._lastRevealMode !== revealMode;
    this._lastRevealMode = revealMode;

    if (this.codePlane) {
      this.codePlane.classList.toggle("is-typewriter", isTypewriter);
    }

    const activeLineIdx = this.findActiveLineIndex(effectiveTime);
    this.updateInterludeIndicator(effectiveTime, activeLineIdx);

    const lineChanged = activeLineIdx !== this.activeLineIndex;
    if (lineChanged || modeChanged) {
      const prevNode = this.activeLineIndex >= 0 ? this.cachedLineNodes[this.activeLineIndex] : null;
      if (prevNode?.tokens) {
        const prevToks = prevNode.tokens;
        for (let j = 0; j < prevToks.length; j++) {
          prevToks[j].classList.remove("active-word", "is-word-bounce", "is-sung", "is-upcoming");
        }
      }
      this.activeLineIndex = activeLineIdx;
      this.activeTokenIndex = -1;
    }

    if (lineChanged || modeChanged || (isTypewriter && activeLineIdx < 0)) {
      const nodes = this.cachedLineNodes;
      for (let idx = 0; idx < nodes.length; idx++) {
        const node = nodes[idx];
        const { row, line, tokens } = node;
        const isActive = idx === activeLineIdx;
        const dist = activeLineIdx >= 0 ? Math.abs(idx - activeLineIdx) : 99;
        const isFutureLine = isTypewriter && (activeLineIdx >= 0 ? idx > activeLineIdx : (line.startTime > effectiveTime));
        row.classList.toggle("is-active-line", isActive);
        row.classList.toggle("is-near-1", !isActive && dist === 1);
        row.classList.toggle("is-near-2", !isActive && dist === 2);
        row.classList.toggle("is-future-line", isFutureLine);

        if (!isTypewriter) {
          if (node.caretEl) node.caretEl.classList.remove("is-visible", "is-typing-solid");
          if (modeChanged || !isActive) {
            for (let j = 0; j < tokens.length; j++) {
              const tok = tokens[j];
              tok.classList.remove("is-typing", "is-untyped");
              tok.style.removeProperty("--type-pct");
              if (!isActive) {
                tok.classList.remove("active-word", "is-word-bounce", "is-sung", "is-upcoming");
              }
            }
          }
        } else if (!isActive) {
          if (node.caretEl) node.caretEl.classList.remove("is-visible", "is-typing-solid");
          const isPastLine = activeLineIdx >= 0 ? idx < activeLineIdx : (line.startTime <= effectiveTime);
          for (let j = 0; j < tokens.length; j++) {
            const tok = tokens[j];
            tok.classList.remove("active-word", "is-word-bounce", "is-sung", "is-upcoming", "is-typing");
            tok.style.removeProperty("--type-pct");
            tok.classList.toggle("is-untyped", !isPastLine);
          }
        }
      }
    }

    if (activeLineIdx < 0) {
      this.isCurrentlySpeaking = false;
      this.targetPanX = 0;
      this._trackedLineIdx = -1;
      this._lineLastPanX = this.isRtlSong ? -Infinity : Infinity;
      this._lastTrackTimeSec = effectiveTime;
      return;
    }

    const activeLine = this.compiledLines[activeLineIdx];
    const numTokens = activeLine.tokens.length;
    const timings = activeLine.wordTimings;
    const hasTimings = Array.isArray(timings) && timings.length > 0;
    let activeTokIdx = 0;
    let wordProgress = 0;
    let lineDone = false;

    if (hasTimings) {
      for (let w = 0; w < timings.length; w++) {
        if (effectiveTime >= timings[w].start) activeTokIdx = w;
        else break;
      }
      const lastEnd = timings[timings.length - 1].end;
      if (effectiveTime >= lastEnd) {
        lineDone = true;
        activeTokIdx = timings.length - 1;
        wordProgress = 1;
      } else {
        const wt = timings[Math.min(timings.length - 1, activeTokIdx)];
        wordProgress = wt
          ? clamp((effectiveTime - wt.start) / Math.max(0.06, wt.end - wt.start), 0, 1)
          : 0;
      }
    } else if (numTokens > 0) {
      const lineDuration = Math.max(0.1, activeLine.endTime - activeLine.startTime);
      const progress = clamp((effectiveTime - activeLine.startTime) / lineDuration, 0, 1);
      if (progress >= 0.995) {
        lineDone = true;
        activeTokIdx = numTokens - 1;
        wordProgress = 1;
      } else {
        const scaled = progress * numTokens;
        activeTokIdx = Math.min(numTokens - 1, Math.floor(scaled));
        wordProgress = clamp(scaled - activeTokIdx, 0, 1);
      }
    }

    const isPlaying = Boolean(Spicetify?.Player?.isPlaying?.());
    const curTiming = hasTimings ? timings[Math.min(timings.length - 1, activeTokIdx)] : null;
    const inWordSpan = curTiming
      ? (effectiveTime >= curTiming.start && effectiveTime < curTiming.end)
      : (wordProgress < 0.99);
    const isActivelyTyping = isPlaying && !lineDone && numTokens > 0 && inWordSpan;
    this.isCurrentlySpeaking = isActivelyTyping;
    this.updateKineticWordStage(activeLine, activeLineIdx, activeTokIdx);

    const activeNode = this.cachedLineNodes[activeLineIdx];
    const rowNode = activeNode?.row;
    if (!rowNode) return;

    const allTokens = activeNode.tokens;
    const activeTok = allTokens[activeTokIdx] || null;
    const trackEnabled = this.settings.wordTracking !== false && this.settings.wordTrackingMode !== "stable" && allTokens.length > 0;
    const nextTok = (trackEnabled && this.settings.wordTrackingMode === "anticipate") ? allTokens[activeTokIdx + 1] : null;

    // Batch all layout reads before any token or caret style writes
    const planeCenterY = (this.codePlane?.clientHeight || this.codePlane?.offsetHeight || 0) / 2;
    const rowTop = rowNode.offsetTop || 0;
    const rowHeight = rowNode.offsetHeight || 0;
    let rowLeft = 0;
    let planeCenterX = 0;
    let anchorLeft = 0;
    let anchorTop = 0;
    let anchorWidth = 0;
    let anchorHeight = 24;
    let nextTokLeft = 0;
    let nextTokTop = 0;
    let nextTokWidth = 0;

    if (activeTok && (isTypewriter || trackEnabled)) {
      anchorLeft = activeTok.offsetLeft;
      anchorTop = activeTok.offsetTop;
      anchorWidth = activeTok.offsetWidth;
      anchorHeight = activeTok.offsetHeight || 24;
    }
    if (trackEnabled && activeTok) {
      planeCenterX = (this.codePlane?.clientWidth || window.innerWidth || 1200) / 2;
      rowLeft = rowNode.offsetLeft || 0;
      if (nextTok) {
        nextTokLeft = nextTok.offsetLeft;
        nextTokTop = nextTok.offsetTop;
        nextTokWidth = nextTok.offsetWidth || 0;
      }
    }

    if (planeCenterY > 0 && rowHeight > 0) {
      this.targetScrollRem = planeCenterY - (rowTop + rowHeight / 2);
    } else {
      this.targetScrollRem = -(activeLineIdx * 48);
    }

    if (!isTypewriter) {
      if (activeTokIdx !== this.activeTokenIndex || modeChanged) {
        this.activeTokenIndex = activeTokIdx;
        for (let idx = 0; idx < allTokens.length; idx++) {
          const tok = allTokens[idx];
          const isCur = idx === activeTokIdx;
          tok.classList.toggle("active-word", isCur);
          tok.classList.toggle("is-sung", idx < activeTokIdx);
          tok.classList.toggle("is-upcoming", idx > activeTokIdx);
          if (isCur && this.settings.beatBounce) {
            tok.classList.remove("is-word-bounce");
            requestAnimationFrame(() => {
              if (!this._destroyed) tok.classList.add("is-word-bounce");
            });
            this.audioState.bassPulse = 1.0;
          }
        }
      }
    } else {
      if (activeTokIdx !== this.activeTokenIndex) {
        this.activeTokenIndex = activeTokIdx;
        if (this.settings.beatBounce && !lineDone) {
          this.audioState.bassPulse = 1.0;
        }
      }
      let caretPct = 100;
      for (let idx = 0; idx < allTokens.length; idx++) {
        const tok = allTokens[idx];
        tok.classList.remove("active-word", "is-word-bounce", "is-sung", "is-upcoming");
        if (lineDone || idx < activeTokIdx) {
          tok.classList.remove("is-typing", "is-untyped");
          tok.style.removeProperty("--type-pct");
        } else if (idx === activeTokIdx) {
          const charCount = tok._chars || 1;
          const typedChars = Math.max(1, Math.ceil(clamp(wordProgress, 0.01, 1) * charCount));
          const pct = Math.min(100, (typedChars / charCount) * 100);
          tok.classList.remove("is-untyped");
          tok.classList.add("is-typing");
          tok.style.setProperty("--type-pct", `${pct.toFixed(1)}%`);
          caretPct = pct;
        } else {
          tok.classList.remove("is-typing");
          tok.style.removeProperty("--type-pct");
          tok.classList.add("is-untyped");
        }
      }

      if (activeTok) {
        if (!activeNode.caretEl) {
          const caret = document.createElement("span");
          caret.className = "spicetify-tw-caret tw-caret";
          caret.setAttribute("aria-hidden", "true");
          rowNode.appendChild(caret);
          activeNode.caretEl = caret;
        }
        const isRtlLine = rowNode.classList.contains("is-rtl");
        const frac = clamp(caretPct / 100, 0, 1);
        const cx = isRtlLine
          ? anchorLeft + anchorWidth * (1 - frac) - 2
          : anchorLeft + anchorWidth * frac + 2;
        const cy = anchorTop + 2;
        const ch = Math.max(16, anchorHeight - 4);
        activeNode.caretEl.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0)`;
        activeNode.caretEl.style.height = `${ch.toFixed(1)}px`;
        activeNode.caretEl.classList.add("is-visible");
        activeNode.caretEl.classList.toggle("is-typing-solid", Boolean(isActivelyTyping));
      } else if (activeNode.caretEl) {
        activeNode.caretEl.classList.remove("is-visible", "is-typing-solid");
      }
    }

    if (!trackEnabled || !activeTok) {
      this.targetPanX = 0;
      return;
    }

    if (planeCenterY > 0 && anchorHeight > 0) {
      this.targetScrollRem = planeCenterY - (rowTop + anchorTop + anchorHeight / 2);
    }

    const wordLeft = rowLeft + anchorLeft;
    const wordTop = rowTop + anchorTop;
    const edgeX = this.isRtlSong
      ? wordLeft + (1 - wordProgress) * anchorWidth
      : wordLeft + wordProgress * anchorWidth;

    let focusX = edgeX;
    if (nextTok && Math.abs((rowTop + nextTokTop) - wordTop) <= 10) {
      const t = clamp((wordProgress - 0.35) / (0.95 - 0.35), 0, 1);
      const lookahead = t * t * (3 - 2 * t);
      const nextWordCenterX = rowLeft + nextTokLeft + nextTokWidth / 2;
      focusX = edgeX + (nextWordCenterX - edgeX) * lookahead;
    }

    const zoomScale = this.settings.wordZoomScale || 1.25;
    const panGain = Math.min(0.85, 0.35 + Math.max(0, zoomScale - 1.0) * 1.2);
    const maxPan = Math.min(380, (window.innerWidth || 1200) * 0.28);
    let clampedPan = clamp(-(focusX - planeCenterX) * panGain, -maxPan, maxPan);

    const timeJump = this._lastTrackTimeSec !== undefined &&
      (Math.abs(effectiveTime - this._lastTrackTimeSec) > 2.0 || effectiveTime < this._lastTrackTimeSec - 0.05);
    const wrappedToNewSubLine = this._trackedVisualTop !== undefined && Math.abs(wordTop - this._trackedVisualTop) > 10;
    if (this._trackedLineIdx !== activeLineIdx || wrappedToNewSubLine || timeJump) {
      this._trackedLineIdx = activeLineIdx;
      this._trackedVisualTop = wordTop;
      this._lineLastPanX = this.isRtlSong ? -Infinity : Infinity;
    }
    this._lastTrackTimeSec = effectiveTime;

    if (this.isRtlSong) {
      if (clampedPan < (this._lineLastPanX ?? -Infinity)) clampedPan = this._lineLastPanX;
      else this._lineLastPanX = clampedPan;
    } else {
      if (clampedPan > (this._lineLastPanX ?? Infinity)) clampedPan = this._lineLastPanX;
      else this._lineLastPanX = clampedPan;
    }
    this.targetPanX = clampedPan;
    this.lastSpokenTimestamp = nowMs;
    this.sustainedPanX = clampedPan;
  }

  isRenderActive() {
    if (this._destroyed) return false;
    if (typeof document !== "undefined" && document.hidden) return false;
    return Boolean(this.enabled && this.root && this.root.classList.contains("is-active"));
  }

  pauseRenderLoop() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  resumeRenderLoop() {
    if (this._destroyed || this.rafId || !this._renderCallback) return;
    if (!this.isRenderActive()) return;
    this._lastRenderTime = performance.now();
    this.rafId = requestAnimationFrame(this._renderCallback);
  }

  startRenderLoop() {
    this._lastRenderTime = performance.now();
    let wavePhase = 0;

    const render = (time) => {
      if (!this.isRenderActive()) {
        this.rafId = null;
        return;
      }
      const dt = clamp((time - this._lastRenderTime) / 1000, 0.0001, 0.1);
      this._lastRenderTime = time;

      const isPlaying = Boolean(Spicetify?.Player?.isPlaying?.());
      if (this._lastProgressWallMs && isPlaying) {
        const subFrameTime = (this.currentTime || 0) + clamp((time - this._lastProgressWallMs) / 1000, 0, 0.25);
        this.syncWordCursor(subFrameTime, time);
      }

      const prevScroll = this.currentScrollRem;
      const prevZoom = this.currentCameraZoom;
      const prevPan = this.currentPanX || 0;
      const prevBass = this.audioState.bassPulse || 0;

      const scrollAlpha = 1 - Math.exp(-8 * dt);
      this.currentScrollRem += (this.targetScrollRem - this.currentScrollRem) * scrollAlpha;
      this.audioState.bassPulse = Math.max(0, this.audioState.bassPulse - dt * 2.8);

      const targetZoom = this.settings.dynamicWordZoom && this.activeLineIndex >= 0 ? (this.settings.wordZoomScale || 1.25) : 1.0;
      this.currentCameraZoom += (targetZoom - this.currentCameraZoom) * (1 - Math.exp(-5 * dt));

      let targetX = 0;
      if (this.settings.dynamicWordZoom && this.settings.wordTracking !== false && this.settings.wordTrackingMode !== "stable") {
        if (this.activeLineIndex >= 0) {
          targetX = this.targetPanX ?? 0;
        } else if (time - (this.lastSpokenTimestamp || 0) < 1000) {
          targetX = this.sustainedPanX ?? 0;
        }
      } else {
        this.sustainedPanX = 0;
        this.currentPanX = 0;
      }

      const panRate = (this.activeLineIndex < 0 && targetX === 0) ? 1.5 : 4.5;
      this.currentPanX = (this.currentPanX || 0) + (targetX - (this.currentPanX || 0)) * (1 - Math.exp(-panRate * dt));
      if (this.settings.wordTrackingMode === "stable" || this.settings.wordTracking === false) {
        this.currentPanX = 0;
      }
      const maxPan = Math.min(380, (window.innerWidth || 1200) * 0.28);
      this.currentPanX = clamp(this.currentPanX, -maxPan, maxPan);

      const transformMoving =
        Math.abs(this.currentScrollRem - prevScroll) > 0.02 ||
        Math.abs(this.currentCameraZoom - prevZoom) > 0.0005 ||
        Math.abs((this.currentPanX || 0) - prevPan) > 0.02 ||
        Math.abs((this.audioState.bassPulse || 0) - prevBass) > 0.002;
      if (transformMoving) {
        this.applyVisualStyles();
      }

      const mode = normalizeEnum("backdropMode", this.settings.backdropMode);
      const canvasHidden = this._isCompact || isSolidBackdrop(mode) || mode === "simple" || mode === "custom" || mode === "artwork";
      if (!this.isLockActive && !canvasHidden && this.ctx && this.canvas && this.root?.classList.contains("is-active")) {
        if (isPlaying || (this.audioState.bassPulse || 0) > 0.005 || this.isCinematicActive()) {
          wavePhase += dt * (1.2 * (this.settings.waveAmplitude || 1.15));
          this.drawWaves(wavePhase, dt);
        }
      } else if (this.isCinematicActive() && (this.audioState.bassPulse || 0) !== prevBass) {
        this.updateCinematicVignette(this.audioState.bassPulse || 0, dt);
      }

      if (this.isRenderActive()) {
        this.rafId = requestAnimationFrame(render);
      } else {
        this.rafId = null;
      }
    };

    this._renderCallback = render;
    if (!this._visibilityChangeHandler && typeof document !== "undefined") {
      this._visibilityChangeHandler = () => {
        if (document.hidden) this.pauseRenderLoop();
        else this.resumeRenderLoop();
      };
      document.addEventListener("visibilitychange", this._visibilityChangeHandler);
    }
    this.resumeRenderLoop();
  }

  destroy() {
    this._destroyed = true;
    this.pauseRenderLoop();
    if (this._idleCheckTimer) { clearInterval(this._idleCheckTimer); this._idleCheckTimer = null; }
    if (this._lockClockTimer) { clearInterval(this._lockClockTimer); this._lockClockTimer = null; }
    if (this._screensaverClockTimer) { clearInterval(this._screensaverClockTimer); this._screensaverClockTimer = null; }
    if (this._syncHudTimer) { clearTimeout(this._syncHudTimer); this._syncHudTimer = null; }
    if (this._presetFeedbackTimer) { clearTimeout(this._presetFeedbackTimer); this._presetFeedbackTimer = null; }
    if (this._noLyricsTimer) { clearTimeout(this._noLyricsTimer); this._noLyricsTimer = null; }
    if (this._customBgObjectUrl) {
      try { URL.revokeObjectURL(this._customBgObjectUrl); } catch (e) {}
      this._customBgObjectUrl = null;
    }
    this.clearCursorIdleState();

    if (this._resizeHandler) {
      window.removeEventListener("resize", this._resizeHandler);
      this._resizeHandler = null;
    }
    if (this._keydownHandler) {
      window.removeEventListener("keydown", this._keydownHandler);
      this._keydownHandler = null;
    }
    if (this._idleActivityHandler) {
      ["mousemove", "mousedown", "pointerdown", "touchstart", "wheel", "keydown"].forEach((evt) => {
        window.removeEventListener(evt, this._idleActivityHandler);
      });
      this._idleActivityHandler = null;
    }
    if (this._fullscreenChangeHandler && typeof document !== "undefined") {
      document.removeEventListener("fullscreenchange", this._fullscreenChangeHandler);
      this._fullscreenChangeHandler = null;
    }
    if (typeof Spicetify !== "undefined" && Spicetify?.Player?.removeEventListener) {
      try {
        if (this._spSongChangeHandler) Spicetify.Player.removeEventListener("songchange", this._spSongChangeHandler);
        if (this._spProgressHandler) Spicetify.Player.removeEventListener("onprogress", this._spProgressHandler);
        if (this._spPlayPauseHandler) Spicetify.Player.removeEventListener("onplaypause", this._spPlayPauseHandler);
      } catch (e) {}
      this._spSongChangeHandler = null;
      this._spProgressHandler = null;
      this._spPlayPauseHandler = null;
    }
    if (this._visibilityChangeHandler && typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", this._visibilityChangeHandler);
      this._visibilityChangeHandler = null;
    }

    if (this.canvas) {
      this.canvas.width = 0;
      this.canvas.height = 0;
    }
    this.root?.remove();
    this.pill?.remove();
    this.settingsPanel?.remove();

    this.cachedLineNodes = [];
    this.compiledLines = [];
    this.rawLyrics = [];
    this._kineticWordHistory = [];
    this._ambientMotes = null;
    this._artworkPaletteCache?.clear();
    this.lyricsCache?.clear();
    this._settingsGroups?.clear();
    this._settingsSliders?.clear();
    this._scEls = null;
    this._dockEls = null;
    this._pillEls = null;
    this._lockEls = null;
    this._kineticEls = null;
    this._settingsRows = null;
    this._settingsSearchEls = null;
    this._cpEls = null;
    this.lockOverlay = null;
    this.screensaverClock = null;
    this.coverShowcase = null;
    this.playerDock = null;
    this.pill = null;
    this.settingsPanel = null;
    this.commandPaletteEl = null;
    this.kineticStageEl = null;
    this.kineticWordsEl = null;
    this.noLyricsBannerEl = null;
    this.canvas = null;
    this.ctx = null;
    this.root = null;

    if (typeof window !== "undefined" && window.__SPICETIFY_IDE_LYRICS_ACTIVE__ === this) {
      delete window.__SPICETIFY_IDE_LYRICS_ACTIVE__;
    }
  }
}

Object.assign(
  SpicetifyIDELyricsEngine.prototype,
  paletteMethods,
  lyricsMethods,
  stageMethods,
  controlsMethods
);

const engine = new SpicetifyIDELyricsEngine();
engine.init();
