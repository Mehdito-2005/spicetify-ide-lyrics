const SHORT_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const CLAUSE_BREAK_RE = /[,;:.!?…—–]["'”’\)\]]*$/;
const HARD_PUNCT_RE = /[.!?…]["'”’\)\]]*$/;

const stageMethods = {
  isCinematicActive() {
    const isCompact = this._isCompact ?? Boolean(this.root?.classList?.contains("is-compact"));
    return this.settings.cinematicFx !== false && !isCompact && !isSolidBackdrop(this.settings.backdropMode);
  },

  setCleanFeed(val) {
    const next = Boolean(val);
    this.settings.cleanFeed = next;
    if (next) {
      if (this.settingsPanelOpen) this.toggleSettingsPanel();
      if (this.isLockActive) this.deactivateLockOrScreensaver();
    }
    this.applyEditStudioState();
    this.resizeCanvas();
    this.syncControlsUI();
  },

  updateEditFrameMetrics(w, h) {
    const ratioKey = normalizeEnum("frameRatio", this.settings.frameRatio);
    const R = EDIT_FRAME_RATIO_MAP[ratioKey];
    if (!this.root) return null;
    if (!R || !w || !h) {
      this.root.style.removeProperty("--edit-frame-w");
      this.root.style.removeProperty("--edit-frame-h");
      this.root.style.removeProperty("--edit-plane-max-w");
      if (this.frameGuideLabelEl) this.frameGuideLabelEl.textContent = "";
      return null;
    }
    let frameW;
    let frameH;
    if (w / Math.max(1, h) > R) {
      frameH = Math.round(h * 0.94);
      frameW = Math.round(frameH * R);
    } else {
      frameW = Math.round(w * 0.94);
      frameH = Math.round(frameW / R);
    }
    frameW = clamp(frameW, 160, Math.round(w));
    frameH = clamp(frameH, 160, Math.round(h));
    const planeMaxW = Math.max(200, Math.round(frameW * 0.88));
    this.root.style.setProperty("--edit-frame-w", `${frameW}px`);
    this.root.style.setProperty("--edit-frame-h", `${frameH}px`);
    this.root.style.setProperty("--edit-plane-max-w", `${planeMaxW}px`);
    if (this.frameGuideLabelEl) {
      this.frameGuideLabelEl.textContent = `${ratioKey} SAFE FRAME`;
    }
    return { frameW, frameH, planeMaxW };
  },

  applyEditStudioState() {
    const s = this.settings;
    const mode = normalizeEnum("backdropMode", s.backdropMode);
    const ratio = normalizeEnum("frameRatio", s.frameRatio);
    const solid = isSolidBackdrop(mode);
    const cleanOn = Boolean(s.cleanFeed);
    const showGuide = s.showFrameGuide !== false;
    const cinematicOn = this.isCinematicActive();

    const layout = normalizeEnum("stageLayout", s.stageLayout);
    const kineticMode = normalizeEnum("kineticMode", s.kineticMode);
    const kineticSpeed = normalizeEnum("kineticSpeed", s.kineticSpeed);
    const neonBorder = normalizeEnum("neonBorder", s.neonBorder);
    const neonBorderStyle = normalizeEnum("neonBorderStyle", s.neonBorderStyle);
    const neonColorMode = normalizeEnum("neonColorMode", s.neonColorMode);
    const waveStyle = normalizeEnum("waveStyle", s.waveStyle);
    const lyricContrast = normalizeEnum("lyricContrast", s.lyricContrast);
    const fontFamily = normalizeEnum("fontFamily", s.fontFamily);
    const ideOn = s.ideMode !== false;
    const isPlaying = Boolean(Spicetify?.Player?.isPlaying?.());
    const kenBurnsOn = s.kenBurnsMotion !== false && !solid;
    const lowSpecOn = s.lowSpecMode === true;

    if (this.root) {
      const cl = this.root.classList;
      cl.toggle("is-clean-feed", cleanOn);
      cl.toggle("is-immersive-mode", layout === "immersive");
      cl.toggle("is-kinetic-mode", layout === "kinetic");
      cl.toggle("is-plain-lyrics", !ideOn);
      cl.toggle("has-ken-burns", kenBurnsOn);
      cl.toggle("is-paused", !isPlaying);
      cl.toggle("is-low-spec", lowSpecOn);
      cl.toggle("is-solid-backdrop", solid);
      cl.toggle("has-frame-ratio", ratio !== "off");
      cl.toggle("show-frame-guide", showGuide);
      cl.toggle("is-cinematic-fx", cinematicOn);

      this.root.setAttribute("data-stage-layout", layout);
      this.root.setAttribute("data-kinetic-mode", kineticMode);
      this.root.setAttribute("data-kinetic-speed", kineticSpeed);
      this.root.setAttribute("data-neon-border", neonBorder);
      this.root.setAttribute("data-neon-style", neonBorderStyle);
      this.root.setAttribute("data-neon-color-mode", neonColorMode);
      this.root.setAttribute("data-wave-style", waveStyle);
      this.root.setAttribute("data-lyric-contrast", lyricContrast);
      this.root.setAttribute("data-font", fontFamily);
      this.root.setAttribute("data-backdrop", mode);
      this.root.setAttribute("data-frame-ratio", ratio);

      if (!cinematicOn || s.energyEmphasis === false) {
        this._songEnergy = 0;
        if (this._lastSongEnergyStr !== "0") {
          this.root.style.setProperty("--song-energy", "0");
          this._lastSongEnergyStr = "0";
        }
      }
      if (!cinematicOn) {
        if (this._lastCinematicBassStr !== "0") {
          this.root.style.setProperty("--cinematic-bass", "0");
          this._lastCinematicBassStr = "0";
        }
        if (this.vignette && this._lastVignetteOpacityStr !== "") {
          this.vignette.style.opacity = "";
          this._lastVignetteOpacityStr = "";
        }
      }
    }

    if (this.canvas) {
      const isCompact = this._isCompact ?? Boolean(this.root?.classList?.contains("is-compact"));
      this.canvas.style.display = (isCompact || solid || mode === "simple" || mode === "custom") ? "none" : "";
    }

    const rowCustom = this._settingsRows?.customBgRow;
    if (rowCustom) rowCustom.style.display = mode === "custom" ? "" : "none";
    const rowArtwork = this._settingsRows?.artworkBgRow;
    if (rowArtwork) rowArtwork.style.display = mode === "artwork" ? "" : "none";

    this.applyCustomBackground();
  },

  clearKineticStage(clearCache = true) {
    this._kineticWordHistory = [];
    this._kineticWordSeq = 0;
    this._lastKineticSignature = "";
    this._lastKineticSpawnMs = 0;
    this._lastKineticLineIdx = -1;
    this._lastKineticChunkIdx = -1;
    if (clearCache) this._kineticChunkCache = { key: "", chunks: [] };
    if (this.kineticWordsEl) this.kineticWordsEl.innerHTML = "";
    if (this.root) {
      this.root.style.removeProperty("--kinetic-cam-x");
      this.root.style.removeProperty("--kinetic-cam-yaw");
    }
  },

  setStageLayout(layoutName, showToast = false) {
    const layout = normalizeEnum("stageLayout", layoutName);
    this.settings.stageLayout = layout;
    this.clearKineticStage(false);
    this.saveSettings();
    this.applyEditStudioState();
    this.applyVisualStyles();
    this.syncControlsUI();
    this.updateKineticWordStage();
    if (showToast) {
      const labels = { classic: "Classic 3D", immersive: "Immersive Album", kinetic: "Kinetic 3D" };
      this.showHudToast(`Stage: ${labels[layout] || layout}`);
    }
  },

  syncVibePresetUI() {
    const btns = this._settingsRows?.vibeBtns;
    if (!btns) return;
    const s = this.settings;
    for (let i = 0; i < btns.length; i++) {
      const btn = btns[i];
      btn.classList.toggle("is-active", matchesVibePreset(s, VIBE_PRESETS[btn.dataset.vibe]));
    }
  },

  applyVibePreset(presetId, showToast = false) {
    const p = VIBE_PRESETS[presetId];
    if (!p) return false;
    const s = this.settings;
    s.stageLayout = p.stageLayout;
    if (p.kineticMode) s.kineticMode = normalizeEnum("kineticMode", p.kineticMode);
    if (p.kineticSpeed) s.kineticSpeed = normalizeEnum("kineticSpeed", p.kineticSpeed);
    s.neonBorder = p.neonBorder;
    if (p.neonBorderStyle) s.neonBorderStyle = normalizeEnum("neonBorderStyle", p.neonBorderStyle);
    if (p.neonColorMode) s.neonColorMode = normalizeEnum("neonColorMode", p.neonColorMode);
    s.matchSongTheme = Boolean(p.matchSongTheme);
    s.themePreset = p.themePreset;
    s.lyricRevealMode = p.lyricRevealMode;
    s.backdropMode = p.backdropMode;
    s.waveStyle = p.waveStyle;
    s.rotX = p.rotX;
    s.rotY = p.rotY;
    s.cinematicFx = p.cinematicFx;
    if (typeof p.beatBounce === "boolean") s.beatBounce = p.beatBounce;
    if (p.fontFamily) s.fontFamily = normalizeEnum("fontFamily", p.fontFamily);
    if (typeof p.ideMode === "boolean") s.ideMode = p.ideMode;

    this.clearKineticStage(true);
    if (s.matchSongTheme) {
      this.refreshCurrentTrackArtwork(true);
    } else {
      this.applyThemePreset(s.themePreset);
    }
    this.applyEditStudioState();
    this.applyLyricRevealMode();
    this.saveSettings();
    this.resizeCanvas();
    this.applyVisualStyles();
    this.syncControlsUI();
    this.showPresetFeedback(`Preset: ${p.label}`, false);
    if (showToast) {
      const keys = Object.keys(VIBE_PRESETS);
      this.showHudToast(`Vibe: ${p.label} (${keys.indexOf(presetId) + 1}/${keys.length})`);
    }
    return true;
  },

  cycleVibePreset() {
    const keys = Object.keys(VIBE_PRESETS);
    const curIdx = keys.findIndex((k) => matchesVibePreset(this.settings, VIBE_PRESETS[k]));
    const nextIdx = curIdx >= 0 ? (curIdx + 1) % keys.length : 0;
    this.applyVibePreset(keys[nextIdx], true);
    return keys[nextIdx];
  },

  cycleStageLayout() {
    const order = ENUM_VALIDATORS.stageLayout.values;
    const cur = normalizeEnum("stageLayout", this.settings.stageLayout);
    const next = order[(order.indexOf(cur) + 1) % order.length];
    this.setStageLayout(next, true);
    return next;
  },

  cycleCuratedTheme() {
    const themeKeys = Object.keys(CURATED_THEMES);
    const order = [...themeKeys, "song"];
    const cur = this.settings.matchSongTheme
      ? "song"
      : (CURATED_THEMES[this.settings.themePreset] ? this.settings.themePreset : themeKeys[0]);
    const next = order[(order.indexOf(cur) + 1) % order.length];
    if (next === "song") {
      this.settings.matchSongTheme = true;
      this.saveSettings();
      this.refreshCurrentTrackArtwork(true);
      this.syncControlsUI();
      this.showHudToast("Theme: Song-Adaptive");
    } else {
      this.settings.matchSongTheme = false;
      this._artworkReqId = (this._artworkReqId || 0) + 1;
      this.applyThemePreset(next);
      this.saveSettings();
      this.syncControlsUI();
      this.showHudToast(`Theme: ${THEME_LABELS[next] || next}`);
    }
    return next;
  },

  buildKineticChunks(activeLine, mode = this.settings.kineticMode) {
    if (!activeLine || !Array.isArray(activeLine.tokens) || !activeLine.tokens.length) return [];
    const kMode = normalizeEnum("kineticMode", mode);
    const cacheKey = `${this.currentTrackId || "sp"}:${activeLine.index}:${kMode}:${activeLine.text || ""}`;
    if (this._kineticChunkCache?.key === cacheKey) {
      return this._kineticChunkCache.chunks;
    }

    const timings = Array.isArray(activeLine.wordTimings) ? activeLine.wordTimings : [];
    const lineStart = Number(activeLine.startTime) || 0;
    const lineEnd = Math.max(lineStart + 0.2, Number(activeLine.endTime) || (lineStart + 4));
    const words = [];
    for (let i = 0; i < activeLine.tokens.length; i++) {
      const tok = activeLine.tokens[i];
      if (!tok || tok.isWord === false) continue;
      const txt = String(tok.text || "").trim();
      if (!txt) continue;
      const wt = timings[i];
      words.push({
        text: txt,
        tokenIdx: i,
        start: wt ? wt.start : lineStart,
        end: wt ? wt.end : lineEnd
      });
    }
    if (!words.length) return [];

    let chunks = [];
    if (kMode === "line") {
      const fullText = words.map((w) => w.text).join(" ");
      if (fullText.length > 44 && words.length >= 4) {
        const mid = Math.ceil(words.length / 2);
        chunks = [words.slice(0, mid), words.slice(mid)].map((grp) => {
          const text = grp.map((w) => w.text).join(" ");
          return {
            startTokIdx: grp[0].tokenIdx,
            endTokIdx: grp[grp.length - 1].tokenIdx,
            words: grp,
            charLen: text.length,
            text
          };
        });
      } else {
        chunks = [{
          startTokIdx: words[0].tokenIdx,
          endTokIdx: words[words.length - 1].tokenIdx,
          words,
          charLen: fullText.length,
          text: fullText
        }];
      }
    } else {
      let cur = { words: [], charLen: 0 };
      const flush = () => {
        if (!cur.words.length) return;
        chunks.push({
          startTokIdx: cur.words[0].tokenIdx,
          endTokIdx: cur.words[cur.words.length - 1].tokenIdx,
          words: cur.words,
          charLen: cur.charLen,
          text: cur.words.map((w) => w.text).join(" ")
        });
        cur = { words: [], charLen: 0 };
      };
      for (let i = 0; i < words.length; i++) {
        const w = words[i];
        cur.charLen += (cur.words.length > 0 ? 1 : 0) + w.text.length;
        cur.words.push(w);
        const next = words[i + 1];
        const punctBreak = CLAUSE_BREAK_RE.test(w.text);
        const gapBreak = Boolean(next && (next.start - w.end) >= 0.38);
        const countCap = cur.words.length >= 4;
        const nextLen = next ? (cur.charLen + 1 + next.text.length) : 0;
        const charCap = Boolean(next && ((nextLen > 22 && cur.words.length >= 2) || nextLen > 26));
        if (punctBreak || gapBreak || countCap || charCap) flush();
      }
      flush();

      if (chunks.length >= 2) {
        const last = chunks[chunks.length - 1];
        const prev = chunks[chunks.length - 2];
        const prevLast = prev.words[prev.words.length - 1];
        const hardPunct = HARD_PUNCT_RE.test(prevLast.text);
        const bigGap = (last.words[0].start - prevLast.end) >= 0.55;
        if (last.words.length === 1 && prev.words.length <= 3 && (prev.charLen + 1 + last.charLen) <= 24 && !hardPunct && !bigGap) {
          prev.words.push(last.words[0]);
          prev.endTokIdx = last.endTokIdx;
          prev.charLen += 1 + last.charLen;
          prev.text = prev.words.map((w) => w.text).join(" ");
          chunks.pop();
        }
      }
    }

    this._kineticChunkCache = { key: cacheKey, chunks };
    return chunks;
  },

  updateKineticWordStage(activeLine = null, activeLineIdx = this.activeLineIndex, activeTokIdx = 0) {
    if (!this.kineticStageEl || !this.kineticWordsEl) return;
    if (normalizeEnum("stageLayout", this.settings.stageLayout) !== "kinetic") {
      if (this.kineticWordsEl.childNodes.length) this.kineticWordsEl.innerHTML = "";
      this._lastKineticSignature = "";
      this._lastKineticSpawnMs = 0;
      this._lastKineticLineIdx = -1;
      this._lastKineticChunkIdx = -1;
      if (this.root) {
        this.root.style.removeProperty("--kinetic-cam-x");
        this.root.style.removeProperty("--kinetic-cam-y");
        this.root.style.removeProperty("--kinetic-cam-yaw");
        this.root.style.removeProperty("--kinetic-cam-roll");
      }
      return;
    }

    const now = new Date();
    const dateStr = `${SHORT_DAYS[now.getDay()]} ${now.getDate()} ${SHORT_MONTHS[now.getMonth()]}`;
    const timeStr = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    if (this._kineticEls?.date && this._kineticEls.date.textContent !== dateStr) {
      this._kineticEls.date.textContent = dateStr;
    }
    if (this._kineticEls?.time && this._kineticEls.time.textContent !== timeStr) {
      this._kineticEls.time.textContent = timeStr;
    }

    if (!activeLine || !Array.isArray(activeLine.tokens) || !activeLine.tokens.length) return;
    const kineticMode = normalizeEnum("kineticMode", this.settings.kineticMode);
    const kineticSpeed = normalizeEnum("kineticSpeed", this.settings.kineticSpeed);
    const chunks = this.buildKineticChunks(activeLine, kineticMode);
    if (!chunks.length) return;

    const tIdx = clamp(activeTokIdx || 0, 0, activeLine.tokens.length - 1);
    let chunkIdx = chunks.findIndex((c) => tIdx >= c.startTokIdx && tIdx <= c.endTokIdx);
    if (chunkIdx < 0) chunkIdx = tIdx > chunks[chunks.length - 1].endTokIdx ? chunks.length - 1 : 0;
    const chunk = chunks[chunkIdx];
    let localWordIdx = chunk.words.findIndex((w) => w.tokenIdx === tIdx);
    if (localWordIdx < 0) {
      localWordIdx = chunk.words.findIndex((w) => w.tokenIdx >= tIdx);
      if (localWordIdx < 0) localWordIdx = chunk.words.length - 1;
    }

    const sig = `${this.currentTrackId || "sp"}:${activeLineIdx}:${chunkIdx}:${chunk.text}`;
    const curEffectiveTime = Number(activeLine.wordTimings?.[tIdx]?.start ?? activeLine.startTime) || 0;
    if (sig === this._lastKineticSignature) {
      this._lastKineticEffectiveTime = curEffectiveTime;
      const activeEl = this.kineticWordsEl.firstElementChild;
      const tokSpans = activeEl?._tokSpans || activeEl?.querySelectorAll(".spicetify-kinetic-tok");
      if (tokSpans) {
        for (let i = 0; i < tokSpans.length; i++) {
          const sp = tokSpans[i];
          sp.classList.toggle("is-sung", i < localWordIdx);
          sp.classList.toggle("is-active", i === localWordIdx);
          sp.classList.toggle("is-upcoming", i > localWordIdx);
        }
      }
      return;
    }

    const minHoldMs = kineticSpeed === "chill" ? 360 : (kineticSpeed === "snappy" ? 70 : 180);
    const nowPerf = typeof performance !== "undefined" ? performance.now() : Date.now();
    const timeDelta = Math.abs(curEffectiveTime - (this._lastKineticEffectiveTime ?? curEffectiveTime));
    const sameLineForward = activeLineIdx === this._lastKineticLineIdx && chunkIdx > this._lastKineticChunkIdx && timeDelta < 0.35;
    if (minHoldMs > 0 && sameLineForward && (nowPerf - (this._lastKineticSpawnMs || 0)) < minHoldMs) {
      return;
    }

    this._lastKineticSignature = sig;
    this._lastKineticSpawnMs = nowPerf;
    this._lastKineticLineIdx = activeLineIdx;
    this._lastKineticChunkIdx = chunkIdx;
    this._lastKineticEffectiveTime = curEffectiveTime;
    this._kineticWordSeq = (this._kineticWordSeq || 0) + 1;

    const seq = this._kineticWordSeq;
    const side = (seq % 2 === 1) ? -1 : 1;
    const lenFactor = Math.max(0.32, 1 - Math.max(0, chunk.text.length - 8) / 28);
    const maxVw = kineticMode === "line" ? 3.0 : 8.5;
    const rawVw = (5.2 + ((seq * 2) % 3) * 1.4) * lenFactor;
    const kxVw = side * Math.min(maxVw, rawVw);
    const kx = kxVw.toFixed(2) + "vw";
    const ky = (((seq % 3) - 1) * 5) + "px";
    const krot = (side * (0.6 + (seq % 3) * 0.25)).toFixed(2) + "deg";
    const kyaw = (-side * (8.5 + (seq % 3) * 2.0) * (kineticMode === "line" ? 0.55 : 1.0)).toFixed(2) + "deg";

    const maxDepth = 4;
    const existing = Array.from(this.kineticWordsEl.children);
    for (let i = 0; i < existing.length; i++) {
      const node = existing[i];
      const nextDepth = (Number(node.getAttribute("data-depth")) || 0) + 1;
      if (nextDepth > maxDepth) node.remove();
      else node.setAttribute("data-depth", String(nextDepth));
    }

    const el = document.createElement("div");
    el.className = "spicetify-kinetic-word";
    el.setAttribute("data-depth", "0");
    el.setAttribute("data-side", side < 0 ? "left" : "right");
    if (activeLine.isRtl || this.isRtlSong) el.setAttribute("dir", "rtl");
    el.style.setProperty("--kx", kx);
    el.style.setProperty("--ky", ky);
    el.style.setProperty("--krot", krot);
    el.style.setProperty("--kyaw", kyaw);

    const tokSpans = [];
    for (let idx = 0; idx < chunk.words.length; idx++) {
      if (idx > 0) el.appendChild(document.createTextNode(" "));
      const span = document.createElement("span");
      span.className = "spicetify-kinetic-tok " + (idx < localWordIdx ? "is-sung" : (idx === localWordIdx ? "is-active" : "is-upcoming"));
      span.textContent = chunk.words[idx].text;
      el.appendChild(span);
      tokSpans.push(span);
    }
    el._tokSpans = tokSpans;

    if (this.kineticWordsEl.firstChild) {
      this.kineticWordsEl.insertBefore(el, this.kineticWordsEl.firstChild);
    } else {
      this.kineticWordsEl.appendChild(el);
    }

    this._kineticWordHistory.unshift({ key: sig, text: chunk.text, side: side < 0 ? "left" : "right" });
    if (this._kineticWordHistory.length > 5) this._kineticWordHistory.length = 5;

    if (this.root) {
      const isNarrow = typeof window !== "undefined" && window.innerWidth < 900;
      const camShift = kineticSpeed === "chill" ? 9.0 : 14.0;
      const camBob = ((seq % 3) - 1) * (kineticSpeed === "chill" ? 3.5 : 5.0);
      const camYaw = kineticSpeed === "chill" ? 1.8 : 2.6;
      const camRoll = kineticSpeed === "chill" ? 0.65 : 0.95;
      this.root.style.setProperty("--kinetic-cam-x", (-side * camShift).toFixed(1) + "px");
      this.root.style.setProperty("--kinetic-cam-y", camBob.toFixed(1) + "px");
      this.root.style.setProperty("--kinetic-cam-yaw", isNarrow ? "0deg" : (-side * camYaw).toFixed(2) + "deg");
      this.root.style.setProperty("--kinetic-cam-roll", isNarrow ? "0deg" : (side * camRoll).toFixed(2) + "deg");
    }
  },

  setCustomBackground(url, type = "image") {
    if (this._customBgObjectUrl && this._customBgObjectUrl !== url) {
      try { URL.revokeObjectURL(this._customBgObjectUrl); } catch (e) {}
      this._customBgObjectUrl = null;
    }
    this.settings.customBgUrl = String(url || "").trim();
    this.settings.customBgType = type === "video" ? "video" : "image";
    this.settings.backdropMode = "custom";
    this.saveSettings();
    this.applyEditStudioState();
    this.syncControlsUI();
  },

  clearCustomBackground() {
    if (this._customBgObjectUrl) {
      try { URL.revokeObjectURL(this._customBgObjectUrl); } catch (e) {}
      this._customBgObjectUrl = null;
    }
    this.settings.customBgUrl = "";
    this.settings.customBgType = "image";
    this.saveSettings();
    this.applyCustomBackground();
  },

  handleCustomBgFile(file) {
    if (!file) return;
    const isVideo = Boolean(file.type?.startsWith("video/")) || /\.(mp4|webm|ogg|mov)$/i.test(file.name || "");
    if (!isVideo && file.size <= 2500000 && typeof FileReader !== "undefined") {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") this.setCustomBackground(reader.result, "image");
      };
      reader.readAsDataURL(file);
    } else if (typeof URL !== "undefined" && typeof URL.createObjectURL === "function") {
      const objUrl = URL.createObjectURL(file);
      this.setCustomBackground(objUrl, isVideo ? "video" : "image");
      this._customBgObjectUrl = objUrl;
    }
  },

  applyCustomBackground() {
    if (!this.root || !this.customBgEl) return;
    const mode = normalizeEnum("backdropMode", this.settings.backdropMode);
    const stageLayout = normalizeEnum("stageLayout", this.settings.stageLayout);
    const stageNeedsArt = (stageLayout === "kinetic" || stageLayout === "immersive") && !isSolidBackdrop(mode) && mode !== "custom";
    const showcaseArt = this._scEls?.art?.getAttribute("src") || "";
    const dockArt = this._dockEls?.art?.getAttribute("src") || "";
    const artUrl = this.lastArtworkTrackUrl || showcaseArt || dockArt || "";
    const hasArt = Boolean(artUrl && !artUrl.startsWith("data:image/gif;base64,R0lGOD"));
    this.root.classList.toggle("has-artwork-bg", (mode === "artwork" || stageNeedsArt) && hasArt);

    if (mode === "artwork" || stageNeedsArt) {
      this.root.classList.toggle("has-custom-bg", hasArt);
      const artOp = clamp(Number(this.settings.artworkBgOpacity) || 0.82, 0.20, 1);
      const artBlur = clamp(Number(this.settings.artworkBgBlur) || 0, 0, 48);
      if (this.customBgVideo) {
        this.customBgVideo.style.display = "none";
        try { this.customBgVideo.pause(); } catch (e) {}
      }
      if (hasArt && this.customBgImg) {
        if (this.customBgImg.getAttribute("src") !== artUrl) this.customBgImg.src = artUrl;
        this.customBgImg.style.display = "block";
        this.customBgImg.style.opacity = String(artOp);
        const filterParts = [];
        if (artBlur > 0) filterParts.push(`blur(${artBlur}px)`);
        if (this.settings.adaptiveScrim !== false) filterParts.push("brightness(var(--art-img-brightness, 1))");
        this.customBgImg.style.filter = filterParts.length ? filterParts.join(" ") : "none";
        if (this.settings.kenBurnsMotion !== false) {
          this.customBgImg.style.transform = "";
        } else {
          this.customBgImg.style.transform = stageNeedsArt && mode !== "artwork" ? "scale(1.04)" : (artBlur > 0 ? "scale(1.08)" : "none");
        }
      } else if (this.customBgImg) {
        this.customBgImg.style.display = "none";
      }
      this.applyAdaptiveScrimVars(this._lastAvgLuminance ?? 0.35);
      return;
    }

    const url = typeof this.settings.customBgUrl === "string" ? this.settings.customBgUrl.trim() : "";
    const isVideo = this.settings.customBgType === "video";
    const active = mode === "custom" && url.length > 0;
    this.root.classList.toggle("has-custom-bg", active);
    const op = clamp(typeof this.settings.customBgOpacity === "number" ? this.settings.customBgOpacity : 0.6, 0.1, 1);
    const blurPx = clamp(typeof this.settings.customBgBlur === "number" ? this.settings.customBgBlur : 0, 0, 24);
    const filterCss = blurPx > 0 ? `blur(${blurPx}px)` : "none";
    const scaleCss = (this.settings.kenBurnsMotion !== false && !isVideo) ? "" : (blurPx > 0 ? "scale(1.05)" : "none");

    if (active && isVideo && this.customBgVideo) {
      if (this.customBgImg) this.customBgImg.style.display = "none";
      if (this.customBgVideo.getAttribute("src") !== url) this.customBgVideo.src = url;
      this.customBgVideo.style.display = "block";
      this.customBgVideo.style.opacity = String(op);
      this.customBgVideo.style.filter = filterCss;
      this.customBgVideo.style.transform = scaleCss;
      try {
        const p = this.customBgVideo.play();
        if (p && typeof p.catch === "function") p.catch(() => {});
      } catch (e) {}
    } else if (active && this.customBgImg) {
      if (this.customBgVideo) {
        this.customBgVideo.style.display = "none";
        try { this.customBgVideo.pause(); } catch (e) {}
      }
      if (this.customBgImg.getAttribute("src") !== url) this.customBgImg.src = url;
      this.customBgImg.style.display = "block";
      this.customBgImg.style.opacity = String(op);
      this.customBgImg.style.filter = filterCss;
      this.customBgImg.style.transform = scaleCss;
    } else {
      if (this.customBgImg) this.customBgImg.style.display = "none";
      if (this.customBgVideo) {
        this.customBgVideo.style.display = "none";
        try { this.customBgVideo.pause(); } catch (e) {}
      }
    }
  },

  updateCinematicVignette(bass, dt = 0.016) {
    if (!this.root) return;
    if (!this.isCinematicActive()) {
      if (this._lastCinematicBassStr !== "0") {
        this.root.style.setProperty("--cinematic-bass", "0");
        this._lastCinematicBassStr = "0";
      }
      this._songEnergy = 0;
      if (this._lastSongEnergyStr !== "0") {
        this.root.style.setProperty("--song-energy", "0");
        this._lastSongEnergyStr = "0";
      }
      if (this.vignette && this._lastVignetteOpacityStr !== "") {
        this.vignette.style.opacity = "";
        this._lastVignetteOpacityStr = "";
      }
      return;
    }

    const clamped = clamp(Number(bass) || 0, 0, 1);
    const bassStr = clamped.toFixed(2);
    if (bassStr !== this._lastCinematicBassStr) {
      this.root.style.setProperty("--cinematic-bass", bassStr);
      this._lastCinematicBassStr = bassStr;
    }

    if (this.settings.energyEmphasis !== false) {
      let lowMidSum = 0;
      const bandCount = Math.min(8, this._spectrumBands?.length || 0);
      for (let i = 0; i < bandCount; i++) lowMidSum += this._spectrumBands[i] || 0;
      const lowMidAvg = bandCount > 0 ? Math.min(1, lowMidSum / bandCount) : 0;

      let densityHint = 0;
      const curLine = this.activeLineIndex >= 0 ? this.compiledLines[this.activeLineIndex] : null;
      if (curLine && this.isCurrentlySpeaking) {
        const lineDur = Math.max(0.5, (curLine.endTime || 0) - (curLine.startTime || 0));
        const wps = (curLine.tokens?.length || 0) / lineDur;
        densityHint = clamp((wps / 2.5 - 0.6) * 0.25, 0, 0.25);
        if (/[!?]/.test(curLine.text || "")) densityHint = Math.min(0.28, densityHint + 0.06);
      }

      let arcLift = 0;
      if (this.isCurrentlySpeaking && this.duration > 0) {
        const prog = (this.currentTime || 0) / this.duration;
        if (prog >= 0.65) arcLift = Math.min(0.12, ((prog - 0.65) / 0.35) * 0.12);
      }

      const targetEnergy = this.isCurrentlySpeaking || clamped > 0.05
        ? Math.min(1, clamped * 0.55 + lowMidAvg * 0.25 + densityHint + arcLift)
        : 0;
      const safeDt = clamp(Number(dt) || 0.016, 0.001, 0.1);
      const alpha = Math.min(1, safeDt / 3.5);
      this._songEnergy = (this._songEnergy || 0) + (targetEnergy - (this._songEnergy || 0)) * alpha;
      const energyStr = clamp(this._songEnergy, 0, 1).toFixed(2);
      if (energyStr !== this._lastSongEnergyStr) {
        this.root.style.setProperty("--song-energy", energyStr);
        this._lastSongEnergyStr = energyStr;
      }
    } else if (this._lastSongEnergyStr !== "0") {
      this._songEnergy = 0;
      this.root.style.setProperty("--song-energy", "0");
      this._lastSongEnergyStr = "0";
    }

    if (this.vignette) {
      const mode = normalizeEnum("backdropMode", this.settings.backdropMode);
      const op = (mode === "vignette" ? (0.90 + clamped * 0.10) : (0.84 + clamped * 0.16)).toFixed(2);
      if (op !== this._lastVignetteOpacityStr) {
        this.vignette.style.opacity = op;
        this._lastVignetteOpacityStr = op;
      }
    }
  },

  initAmbientMotes() {
    const count = 24;
    if (Array.isArray(this._ambientMotes) && this._ambientMotes.length === count) return;
    const motes = [];
    for (let i = 0; i < count; i++) {
      motes.push({
        x: Math.random(),
        y: Math.random(),
        r: 1.2 + Math.random() * 2.4,
        vx: (Math.random() - 0.5) * 0.014,
        vy: -(0.008 + Math.random() * 0.018),
        phase: Math.random() * Math.PI * 2,
        speed: 0.7 + Math.random() * 1.1,
        alpha: 0.16 + Math.random() * 0.24,
        colorIdx: i % 3
      });
    }
    this._ambientMotes = motes;
  },

  drawAmbientMotes(ctx, w, h, dt = 0.016, bass = 0) {
    if (!ctx || !w || !h || !this.isCinematicActive()) return;
    this.initAmbientMotes();
    const colors = [
      this.palette?.keyword || "#ff4fa8",
      this.palette?.method || "#ff9933",
      "#ffffff"
    ];
    const safeDt = clamp(Number(dt) || 0.016, 0.001, 0.1);
    const b = clamp(Number(bass) || 0, 0, 1);
    const energy = clamp(Number(this._songEnergy) || 0, 0, 1);
    const driftMult = 1 + energy * 0.45;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < this._ambientMotes.length; i++) {
      const m = this._ambientMotes[i];
      m.x = (m.x + m.vx * safeDt * driftMult + 1) % 1;
      m.y += m.vy * safeDt * driftMult;
      if (m.y < -0.05) {
        m.y = 1.05;
        m.x = Math.random();
      }
      m.phase += m.speed * safeDt;
      const twinkle = 0.65 + 0.35 * Math.sin(m.phase);
      const alpha = Math.min(0.85, m.alpha * twinkle * (0.75 + b * 0.65 + energy * 0.25));
      const px = m.x * w;
      const py = m.y * h;
      const col = colors[m.colorIdx % colors.length];

      ctx.beginPath();
      ctx.globalAlpha = alpha * 0.28;
      ctx.fillStyle = col;
      ctx.arc(px, py, m.r * (3.2 + b * 1.2), 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = col;
      ctx.arc(px, py, m.r * (0.95 + b * 0.25), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  },

  drawWaves(phase, dt = 0.016) {
    const { ctx, canvas } = this;
    if (!ctx || !canvas) return;
    const w = canvas.width;
    const h = canvas.height;
    const bass = clamp(this.audioState.bassPulse || 0, 0, 1);
    this.updateCinematicVignette(bass, dt);
    if (w <= 0 || h <= 0) return;

    const mode = normalizeEnum("backdropMode", this.settings.backdropMode);
    const activeStageLayout = normalizeEnum("stageLayout", this.settings.stageLayout);
    const stageArtworkActive =
      (activeStageLayout === "kinetic" || activeStageLayout === "immersive") &&
      this.root?.classList.contains("has-artwork-bg") &&
      !isSolidBackdrop(mode) &&
      mode !== "custom";
    if (stageArtworkActive || isSolidBackdrop(mode) || mode === "simple" || mode === "custom" || mode === "artwork") return;

    ctx.clearRect(0, 0, w, h);

    const amp = this.settings.waveAmplitude || 1.15;
    const pulse = this.audioState.bassPulse * 28;
    const colors = this.palette.waves;
    const activeWaveStyle = normalizeEnum("waveStyle", this.settings.waveStyle);

    if (activeWaveStyle === "bars") {
      const bands = 32;
      const barW = Math.max(4, Math.floor((w * 0.72) / bands) - 4);
      const totalW = bands * (barW + 4);
      const startX = (w - totalW) * 0.5;
      const baseLineY = h * 0.88;
      const maxH = h * 0.28;
      const smooth = Math.min(1, dt * 12);
      for (let i = 0; i < bands; i++) {
        const target = 0.22 + bass * 0.62 * (0.5 + 0.5 * Math.sin(i * 0.45 + phase * 3.1));
        this._spectrumBands[i] += (Math.min(1.2, target * (0.65 + amp * 0.28)) - this._spectrumBands[i]) * smooth;
        const bh = Math.max(4, this._spectrumBands[i] * maxH);
        ctx.fillStyle = colors[i % colors.length];
        ctx.fillRect(startX + i * (barW + 4), baseLineY - bh, barW, bh);
      }
    } else if (activeWaveStyle === "halo") {
      const cx = w * 0.5;
      const cy = h * 0.5;
      const baseR = Math.min(w, h) * 0.24;
      const ampClamped = Math.min(2, amp);
      for (let ring = 0; ring < 3; ring++) {
        ctx.beginPath();
        ctx.strokeStyle = colors[ring % colors.length];
        ctx.lineWidth = 2.0 + ring * 0.6 + bass * 1.4;
        const pts = 64;
        for (let pt = 0; pt <= pts; pt++) {
          const ang = (pt / pts) * Math.PI * 2;
          const mod = Math.sin(ang * (3 + ring * 2) + phase * (1.8 + ring * 0.4)) * (12 + bass * 22) * ampClamped;
          const r = baseR + ring * 26 + mod;
          const x = cx + Math.cos(ang) * r;
          const y = cy + Math.sin(ang) * r;
          if (pt === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.stroke();
      }
    } else {
      for (let i = 0; i < colors.length; i++) {
        ctx.beginPath();
        const baseH = h * (0.62 + i * 0.07);
        ctx.moveTo(0, h);
        for (let x = 0; x <= w; x += 12) {
          const normX = x / w;
          const y = baseH +
            Math.sin(normX * 5.0 + phase * (1.0 + i * 0.2) + i) * (26 * amp + pulse) +
            Math.cos(normX * 8.0 - phase * 0.8) * (14 * amp);
          ctx.lineTo(x, y);
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fillStyle = colors[i];
        ctx.fill();
      }
    }

    if (this.isCinematicActive()) {
      this.drawAmbientMotes(ctx, w, h, dt, bass);
    }
  },

  resizeCanvas() {
    if (!this.canvas) return;
    const rect = this.root?.getBoundingClientRect?.();
    const w = (this.root && this.root.classList.contains("is-active") && rect?.width) ? rect.width : (window.innerWidth || 1280);
    const h = (this.root && this.root.classList.contains("is-active") && rect?.height) ? rect.height : (window.innerHeight || 720);
    const isCompact = (w > 0 && w < 560 && !this.isFullscreen);
    const showCover = Boolean(!this.settings.cleanFeed && this.showCoverShowcase && (this.isFullscreen || w >= 760));
    const solidBackdrop = isSolidBackdrop(this.settings.backdropMode);
    this._isCompact = isCompact;
    if (this.root) {
      this.root.classList.toggle("is-compact", isCompact);
      this.root.classList.toggle("has-cover-showcase", showCover);
    }
    if (this.pill) {
      this.pill.classList.toggle("is-compact", isCompact);
    }
    this.canvas.style.display = (isCompact || solidBackdrop) ? "none" : "";
    this.updateEditFrameMetrics(w, h);
    this.applyEditStudioState();
    this.canvas.width = w;
    this.canvas.height = h;
  },

  updateStageProgress(curTime, dur) {
    if (!this.progressHairlineEl) return;
    let nextPct = "0%";
    if (dur && dur > 0 && Number.isFinite(dur)) {
      const pct = clamp(((Number(curTime) || 0) / dur) * 100, 0, 100);
      nextPct = `${pct.toFixed(2)}%`;
    }
    if (this._lastProgressPct !== nextPct) {
      this._lastProgressPct = nextPct;
      this.progressHairlineEl.style.width = nextPct;
    }
  },

  clearCursorIdleState() {
    if (this._cursorIdleTimer) {
      clearTimeout(this._cursorIdleTimer);
      this._cursorIdleTimer = null;
    }
    this.root?.classList.remove("is-cursor-idle");
  },

  resetCursorIdleTimer() {
    this.clearCursorIdleState();
    if (!this.isFullscreen || !this.root?.classList.contains("is-active") || this.settingsPanelOpen || this.isLockActive) {
      return;
    }
    this._cursorIdleTimer = setTimeout(() => {
      if (this.isFullscreen && this.root?.classList.contains("is-active") && !this.settingsPanelOpen && !this.isLockActive) {
        this.root?.classList.add("is-cursor-idle");
      }
      this._cursorIdleTimer = null;
    }, 3000);
  },

  initIdleWatcher() {
    this._lastActivityTime = Date.now();
    const onUserActivity = (e) => {
      const now = Date.now();
      if (this.isLockActive) {
        if (now - (this._lockActivatedAt || 0) < 400) {
          if (e.type === "mousemove") {
            this._lockInitialMouse = { x: e.clientX ?? 0, y: e.clientY ?? 0 };
          }
          return;
        }
        if (e.type === "keydown" || e.type === "mousedown" || e.type === "pointerdown" || e.type === "touchstart") {
          this.deactivateLockOrScreensaver();
        } else if (e.type === "mousemove") {
          const curX = e.clientX ?? 0;
          const curY = e.clientY ?? 0;
          if (!this._lockInitialMouse) {
            this._lockInitialMouse = { x: curX, y: curY };
          } else if (Math.hypot(curX - this._lockInitialMouse.x, curY - this._lockInitialMouse.y) > 20) {
            this.deactivateLockOrScreensaver();
          }
        }
      } else {
        this._lastActivityTime = now;
        this.resetCursorIdleTimer();
      }
    };

    this._idleActivityHandler = onUserActivity;
    const events = ["mousemove", "mousedown", "pointerdown", "touchstart", "wheel", "keydown"];
    for (let i = 0; i < events.length; i++) {
      window.addEventListener(events[i], this._idleActivityHandler, { passive: true });
    }

    if (this._idleCheckTimer) clearInterval(this._idleCheckTimer);
    this._idleCheckTimer = setInterval(() => {
      if (this.isLockActive || !this.enabled || this.settings.cleanFeed) return;
      const mode = this.settings.idleMode;
      const timeout = Number(this.settings.idleTimeout);
      if (mode === "off" || !timeout || timeout <= 0) return;
      if (!Spicetify.Player.isPlaying()) return;
      const idleSec = (Date.now() - (this._lastActivityTime || Date.now())) / 1000;
      if (idleSec >= timeout) {
        this.activateLockOrScreensaver(false);
      }
    }, 1000);
  },

  activateLockOrScreensaver(manual = false) {
    if (this.isLockActive) return;
    const modeSetting = this.settings.idleMode;
    const timeout = Number(this.settings.idleTimeout);
    if (!manual && (modeSetting === "off" || !timeout || timeout <= 0)) return;

    const targetMode = modeSetting === "screensaver" ? "screensaver" : "lock";
    this.currentLockMode = targetMode;
    this.isLockActive = true;
    this._lockActivatedAt = Date.now();
    this._lockInitialMouse = null;
    this._preLockFullscreen = this.isFullscreen;
    this._preLockWasVisible = this.root.classList.contains("is-active");

    this.showVisualizer();

    if (targetMode === "lock") {
      this.lockOverlay.style.display = "flex";
      this.updateLockClockAndTrack();
      if (this._lockClockTimer) clearInterval(this._lockClockTimer);
      this._lockClockTimer = setInterval(() => this.updateLockClockAndTrack(), 1000);
    } else {
      this.root.classList.add("is-screensaver-active");
      this.screensaverClock.style.display = "flex";
      this.updateScreensaverClock();
      if (this._screensaverClockTimer) clearInterval(this._screensaverClockTimer);
      this._screensaverClockTimer = setInterval(() => this.updateScreensaverClock(), 1000);
    }
  },

  deactivateLockOrScreensaver() {
    if (!this.isLockActive) return;
    this.isLockActive = false;
    this._lastActivityTime = Date.now();

    if (this._lockClockTimer) {
      clearInterval(this._lockClockTimer);
      this._lockClockTimer = null;
    }
    if (this._screensaverClockTimer) {
      clearInterval(this._screensaverClockTimer);
      this._screensaverClockTimer = null;
    }

    if (this.lockOverlay) this.lockOverlay.style.display = "none";
    if (this.screensaverClock) this.screensaverClock.style.display = "none";
    if (this.root) this.root.classList.remove("is-screensaver-active");
    if (this.pill) this.pill.style.display = "flex";

    if (this._preLockWasVisible === false) {
      this.root.classList.remove("is-active");
      this.pauseRenderLoop();
    }
  },

  updateLockClockAndTrack() {
    if (!this.lockOverlay || !this._lockEls) return;
    const els = this._lockEls;
    const now = new Date();
    if (els.clock) els.clock.textContent = now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    if (els.date) els.date.textContent = now.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" });

    const { title, artist, artUrl, duration } = this.getTrackMetadata();
    const isPlaying = Boolean(Spicetify.Player?.isPlaying?.());
    if (els.statusLabel) els.statusLabel.textContent = isPlaying ? "Now Playing" : "Paused";
    if (els.pulseDot) {
      els.pulseDot.classList.toggle("is-paused", !isPlaying);
      els.pulseDot.style.animationPlayState = isPlaying ? "running" : "paused";
      els.pulseDot.style.opacity = isPlaying ? "1" : "0.35";
    }
    if (els.title) els.title.textContent = title;
    if (els.artist) els.artist.textContent = artist;
    if (els.art) {
      if (artUrl) {
        if (els.art.src !== artUrl) els.art.src = artUrl;
        els.art.style.display = "block";
        if (els.artFallback) els.artFallback.style.display = "none";
      } else {
        els.art.style.display = "none";
        if (els.artFallback) els.artFallback.style.display = "flex";
      }
    }
    if (els.progFill) {
      const pct = duration > 0 ? clamp(((this.currentTime || 0) / duration) * 100, 0, 100) : 0;
      els.progFill.style.width = `${pct.toFixed(1)}%`;
    }
  },

  updateScreensaverClock() {
    if (!this.screensaverClock) return;
    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    const dateStr = now.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });
    this.screensaverClock.textContent = `${timeStr}  •  ${dateStr}`;
  }
};
