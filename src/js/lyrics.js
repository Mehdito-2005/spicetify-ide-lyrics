const CODE_KEYWORDS = new Set([
  "const", "let", "function", "async", "await", "return",
  "import", "from", "export", "class", "if", "else", "true", "false"
]);

const INSTRUMENTAL_MARKER_RE = /^[\s\u2669\u266A\u266B\u266C\u2022\u00B7.\-\u2013\u2014\u{1F3B5}\u{1F3B6}]+$/u;

const lyricsMethods = {
  cleanIdent(str) {
    return (str || "").replace(/[^\p{L}\p{N}_\s]/gu, "").trim().replace(/\s+/g, "_") || "item";
  },

  updateTextDirection(lines = this.compiledLines) {
    const dir = this.settings.textDirection || "auto";
    if (dir === "rtl") this.isRtlSong = true;
    else if (dir === "ltr") this.isRtlSong = false;
    else this.isRtlSong = (lines || []).some((l) => l.isRtl || RTL_REGEX.test(l.text || ""));
  },

  setLyricsStatus(message = "", autoHideMs = 0) {
    if (!this.noLyricsBannerEl) return;
    if (this._noLyricsTimer) {
      clearTimeout(this._noLyricsTimer);
      this._noLyricsTimer = null;
    }
    if (!message) {
      this.noLyricsBannerEl.classList.remove("is-visible");
      this.noLyricsBannerEl.textContent = "";
      return;
    }
    this.noLyricsBannerEl.textContent = String(message);
    this.noLyricsBannerEl.classList.add("is-visible");
    if (autoHideMs > 0) {
      this._noLyricsTimer = setTimeout(() => {
        this.noLyricsBannerEl?.classList.remove("is-visible");
        this._noLyricsTimer = null;
      }, autoHideMs);
    }
  },

  recompileCurrentLyrics() {
    if (Array.isArray(this.rawLyrics) && this.rawLyrics.length > 0) {
      this.compiledLines = this.compileLyrics(this.rawLyrics);
      this.buildCodeDOM();
      this.syncWordCursor(this.currentTime || 0);
    }
  },

  async onTrackChange() {
    const item = Spicetify.Player.data?.item;
    if (!item) return;
    const trackUri = item.uri || "";
    const trackId = trackUri.replace("spotify:track:", "");
    this.syncPlaybackUI(true);
    if (this.settings.matchSongTheme) {
      this.refreshCurrentTrackArtwork(false);
    }
    if (this.currentTrackId === trackId) return;

    this.currentTrackId = trackId;
    this.activeLineIndex = -1;
    this.activeTokenIndex = -1;
    this.targetScrollRem = 0;
    this.currentScrollRem = 0;
    this.targetPanX = 0;
    this.currentPanX = 0;
    this._trackedLineIdx = -1;
    this._lineLastPanX = undefined;
    this._kineticChunkCache = { key: "", chunks: [] };
    this._lastKineticSignature = "";

    if (!this.lyricsCache.has(trackId)) {
      this.setLyricsStatus("// fetching synced lyrics...", 0);
    }
    const rawLyrics = await this.fetchLyrics(trackId, item);
    if (this._destroyed || this.currentTrackId !== trackId) return;

    if (this._usedFallbackLyrics) {
      this.setLyricsStatus("/* instrumental or no synced lyrics */", 2600);
    } else {
      this.setLyricsStatus("", 0);
    }
    this.rawLyrics = rawLyrics;
    this.compiledLines = this.compileLyrics(rawLyrics);
    this.updateTextDirection(this.compiledLines);
    this.buildCodeDOM();
    this.syncPlaybackUI(true);
  },

  async fetchLyrics(trackId, trackItem = null) {
    this._usedFallbackLyrics = false;
    if (this.lyricsCache.has(trackId)) return this.lyricsCache.get(trackId);

    try {
      const res = await Spicetify.CosmosAsync.get(
        `https://spclient.wg.spotify.com/color-lyrics/v2/track/${trackId}?format=json&vocalRemoval=false&market=from_token`
      );
      if (res?.lyrics?.lines) {
        const alts = Array.isArray(res.lyrics.alternatives) ? res.lyrics.alternatives : [];
        const lines = [];
        for (let idx = 0; idx < res.lyrics.lines.length; idx++) {
          const l = res.lyrics.lines[idx];
          const wordsText = String(l?.words || "").trim();
          const rawStartMs = parseInt(l?.startTimeMs, 10);
          const startTime = rawStartMs / 1000;
          const rawEndMs = parseInt(l?.endTimeMs, 10);
          const explicitEnd = Number.isFinite(rawEndMs) && Number.isFinite(rawStartMs) && rawEndMs > rawStartMs
            ? rawEndMs / 1000
            : undefined;

          if (!wordsText || INSTRUMENTAL_MARKER_RE.test(wordsText)) {
            if (lines.length > 0 && Number.isFinite(startTime)) {
              const prev = lines[lines.length - 1];
              if (!prev.endTime && startTime > prev.startTime) {
                prev.endTime = Math.min(startTime, prev.startTime + 6.0);
              }
            }
            continue;
          }

          if (l?.isBackground) {
            if (lines.length > 0) {
              const prev = lines[lines.length - 1];
              prev.bgText = prev.bgText ? `${prev.bgText} · ${wordsText}` : wordsText;
            }
            continue;
          }

          let roman = "";
          let trans = "";
          for (let a = 0; a < alts.length; a++) {
            const alt = alts[a];
            const altLine = alt?.lines?.[idx];
            const altText = String(altLine?.words || altLine?.text || "").trim();
            if (!altText) continue;
            const lang = String(alt?.language || "").toLowerCase();
            if (lang.includes("roman") || lang.includes("latn") || alt?.isRomanized) {
              if (!roman) roman = altText;
            } else if (!trans) {
              trans = altText;
            }
          }

          const entry = {
            startTime: Number.isFinite(startTime) ? startTime : 0,
            text: wordsText,
            roman,
            trans,
            bgText: ""
          };
          if (explicitEnd !== undefined) entry.endTime = explicitEnd;
          lines.push(entry);
        }
        if (lines.length > 0) {
          this.lyricsCache.set(trackId, lines);
          return lines;
        }
      }
    } catch (err) {
      console.warn("[Spicetify IDE Lyrics] CosmosAsync lyrics endpoint unavailable, using fallback:", err);
    }

    // Fallback is intentionally never cached so transient network failures can recover
    this._usedFallbackLyrics = true;
    const item = trackItem || Spicetify.Player.data?.item;
    const title = item?.metadata?.title || item?.name || "Track";
    const artist = item?.metadata?.artist_name || "Artist";
    return [
      { startTime: 0.0, text: `import { ${this.cleanIdent(title)} } from "${this.cleanIdent(artist)}";` },
      { startTime: 4.0, text: `const melody = await play("${title}");` },
      { startTime: 8.0, text: `if (melody.isSynced()) { return audio.flow(); }` },
      { startTime: 12.0, text: `console.log("Enjoying 3D IDE Synced Lyrics on Spotify");` }
    ];
  },

  extractInlineAdlibs(words) {
    const mainWords = [];
    const adlibParts = [];
    let depth = 0;
    for (let i = 0; i < words.length; i++) {
      const str = String(words[i] || "");
      const opens = (str.match(/[(\uFF08]/g) || []).length;
      const closes = (str.match(/[)\uFF09]/g) || []).length;
      if (depth > 0) {
        const cleaned = str.replace(/[()\uFF08\uFF09]/g, "").trim();
        if (cleaned) adlibParts.push(cleaned);
        depth = Math.max(0, depth + opens - closes);
        continue;
      }
      if (opens > 0) {
        if (/^[(\uFF08]/.test(str.trim())) {
          const cleaned = str.replace(/[()\uFF08\uFF09]/g, "").trim();
          if (cleaned) adlibParts.push(cleaned);
          depth = Math.max(0, opens - closes);
          continue;
        }
        let stripped = str;
        const inlineMatches = str.match(/[(\uFF08][^)\uFF09]*[)\uFF09]/g);
        if (inlineMatches) {
          for (let m = 0; m < inlineMatches.length; m++) {
            const inner = inlineMatches[m].replace(/[()\uFF08\uFF09]/g, "").trim();
            if (inner) adlibParts.push(inner);
          }
          stripped = str.replace(/[(\uFF08][^)\uFF09]*[)\uFF09]/g, "").trim();
        }
        const remOpens = (stripped.match(/[(\uFF08]/g) || []).length;
        const remCloses = (stripped.match(/[)\uFF09]/g) || []).length;
        if (remOpens > remCloses) {
          const idxOpen = stripped.search(/[(\uFF08]/);
          const tail = stripped.slice(idxOpen).replace(/[()\uFF08\uFF09]/g, "").trim();
          if (tail) adlibParts.push(tail);
          stripped = stripped.slice(0, idxOpen).trim();
          depth = Math.max(0, remOpens - remCloses);
        }
        if (stripped) mainWords.push(stripped);
        continue;
      }
      mainWords.push(str);
    }
    return { mainWords, adlibText: adlibParts.join(" ").trim() };
  },

  compileLyrics(rawLines) {
    if (!Array.isArray(rawLines)) return [];
    this.rawLyrics = rawLines;
    const adlibMode = normalizeEnum("adlibMode", this.settings.adlibMode);
    const styleMode = this.settings.syntaxStyle || "mixed";

    const compiled = rawLines.map((line, idx) => {
      const text = line.text || "";
      let words = text.split(/\s+/).filter(Boolean);
      let extractedAdlib = "";
      let isAdlibOnlyLine = false;
      let isHiddenAdlibLine = false;

      if (adlibMode !== "inline" && words.length > 0) {
        const splitRes = this.extractInlineAdlibs(words);
        if (splitRes.adlibText) {
          extractedAdlib = splitRes.adlibText;
          if (splitRes.mainWords.length === 0) {
            isAdlibOnlyLine = true;
            if (adlibMode === "hide") isHiddenAdlibLine = true;
          } else {
            words = splitRes.mainWords;
          }
        }
      }

      const tokens = words.map((w, wIdx) => {
        let type = "string";
        const lower = w.toLowerCase().replace(/[^a-z]/g, "");
        if (CODE_KEYWORDS.has(lower)) type = "keyword";
        else if (/^\d+$/.test(w)) type = "number";
        else if (w.includes("(") || w.includes(")")) type = "method";
        else if (styleMode === "oop") type = wIdx === 0 ? "keyword" : (wIdx === 1 ? "method" : "variable");
        else if (styleMode === "control") type = wIdx === 0 ? "keyword" : (wIdx % 2 === 1 ? "variable" : "string");
        else if (styleMode === "pattern") type = wIdx % 3 === 0 ? "keyword" : (wIdx % 3 === 1 ? "method" : "number");
        else if (styleMode === "loops" || styleMode === "python") type = wIdx === 0 ? "keyword" : (wIdx === 1 ? "method" : (wIdx % 2 === 0 ? "variable" : "string"));
        else if (styleMode === "javascript" || styleMode === "dict") type = wIdx === 0 ? "variable" : (wIdx === 1 ? "method" : (wIdx % 2 === 0 ? "string" : "number"));
        else if (styleMode === "chain") type = wIdx === 0 ? "variable" : "method";
        else if (styleMode === "classic") type = wIdx % 2 === 0 ? "string" : "variable";
        else if (wIdx === 0) type = "variable";
        return { text: w, type, isWord: true };
      });

      const startTime = line.startTime || 0;
      const nextStart = rawLines[idx + 1]?.startTime;
      let endTime;
      if (typeof line.endTime === "number" && line.endTime > startTime) {
        endTime = line.endTime;
      } else if (typeof nextStart === "number" && nextStart > startTime) {
        endTime = Math.min(nextStart, startTime + 6.0);
      } else {
        endTime = startTime + 4.5;
      }

      const rawDur = Math.max(0.2, endTime - startTime);
      let totalWeight = 0;
      const weights = new Array(tokens.length);
      for (let i = 0; i < tokens.length; i++) {
        const w = Math.max(2, (tokens[i].text || "").length);
        weights[i] = w;
        totalWeight += w;
      }
      if (!totalWeight) totalWeight = 1;

      const vocalSpan = rawDur * 0.92;
      let accWeight = 0;
      const wordTimings = tokens.map((_, tIdx) => {
        const propStart = startTime + (vocalSpan * accWeight) / totalWeight;
        accWeight += weights[tIdx];
        const propEnd = startTime + (vocalSpan * accWeight) / totalWeight;
        return { start: propStart, end: Math.max(propStart + 0.06, propEnd) };
      });

      const rawBgText = (line.bgText || "").trim();
      const adlibCombined = isAdlibOnlyLine
        ? rawBgText
        : [rawBgText, extractedAdlib].filter((v, i, arr) => v && arr.indexOf(v) === i).join(" · ").trim();

      return {
        index: idx,
        startTime,
        endTime,
        text,
        roman: (line.roman || "").trim(),
        trans: (line.trans || "").trim(),
        bgText: rawBgText,
        adlibText: adlibCombined,
        isAdlibOnlyLine,
        isHiddenAdlibLine,
        isRtl: RTL_REGEX.test(text),
        tokens,
        wordTimings
      };
    });

    this.updateTextDirection(compiled);
    return compiled;
  },

  buildCodeDOM() {
    if (!this.codePlane) return;
    this.codePlane.innerHTML = "";
    this.cachedLineNodes = [];
    this.activeLineIndex = -1;
    this.activeTokenIndex = -1;
    this._lastRevealMode = null;
    this.codePlane.classList.toggle("is-rtl", !!this.isRtlSong);
    this.codePlane.classList.toggle("is-typewriter", normalizeEnum("lyricRevealMode", this.settings.lyricRevealMode) === "typewriter");

    const annoMode = this.settings.annotationMode || "both";
    const adlibMode = normalizeEnum("adlibMode", this.settings.adlibMode);
    const showBg = this.settings.showBackgroundVocals !== false;
    const frag = document.createDocumentFragment();

    for (let idx = 0; idx < this.compiledLines.length; idx++) {
      const line = this.compiledLines[idx];
      const row = document.createElement("div");
      row.className = "spicetify-ide-line"
        + (this.isRtlSong ? " is-rtl" : "")
        + (line.isAdlibOnlyLine ? " is-adlib-only-line" : "")
        + (line.isHiddenAdlibLine ? " is-adlib-hidden" : "");
      row.dataset.lineIndex = String(line.index);

      const gutter = document.createElement("span");
      gutter.className = "spicetify-line-gutter";
      gutter.textContent = String(line.index + 1).padStart(2, "0");
      row.appendChild(gutter);

      const tokenNodes = [];
      for (let tIdx = 0; tIdx < line.tokens.length; tIdx++) {
        const tok = line.tokens[tIdx];
        const span = document.createElement("span");
        span.className = `spicetify-code-token spicetify-tok-${tok.type}`;
        span.dataset.tokenIndex = String(tIdx);
        span.textContent = tok.text + " ";
        span._chars = Math.max(1, Array.from(tok.text.trim()).length);
        row.appendChild(span);
        tokenNodes.push(span);
      }

      const commentParts = [];
      if ((annoMode === "roman" || annoMode === "both") && line.roman) commentParts.push(line.roman);
      if ((annoMode === "trans" || annoMode === "both") && line.trans) commentParts.push(line.trans);
      const mainComment = commentParts.length ? `// ${commentParts.join(" · ")}` : "";
      const bgComment = (adlibMode === "inline" && showBg && line.bgText) ? `/* bg: ${line.bgText} */` : "";
      const fullComment = [mainComment, bgComment].filter(Boolean).join("  ");
      if (fullComment) {
        const commentEl = document.createElement("div");
        commentEl.className = "spicetify-ide-line-comment code-comment";
        commentEl.textContent = fullComment;
        row.appendChild(commentEl);
      }
      if (adlibMode === "separate" && showBg && line.adlibText) {
        const adlibEl = document.createElement("div");
        adlibEl.className = "spicetify-ide-line-adlib code-comment";
        adlibEl.textContent = `// ${line.adlibText}`;
        row.appendChild(adlibEl);
      }

      row.addEventListener("click", () => {
        if (typeof line.startTime === "number") {
          Spicetify.Player.seek(line.startTime * 1000);
        }
      });

      frag.appendChild(row);
      this.cachedLineNodes.push({ row, line, tokens: tokenNodes, caretEl: null });
    }

    this.codePlane.appendChild(frag);
  },

  findActiveLineIndex(effectiveTime) {
    const lines = this.compiledLines;
    const len = lines.length;
    if (!len) return -1;

    const cur = this.activeLineIndex;
    if (cur >= 0 && cur < len) {
      const curLine = lines[cur];
      if (effectiveTime >= curLine.startTime && effectiveTime < curLine.endTime) {
        return cur;
      }
      const nextIdx = cur + 1;
      if (nextIdx < len) {
        const nextLine = lines[nextIdx];
        if (effectiveTime >= nextLine.startTime && effectiveTime < nextLine.endTime) {
          return nextIdx;
        }
        if (effectiveTime >= curLine.endTime && effectiveTime < nextLine.startTime) {
          return -1;
        }
      }
    }

    let lo = 0;
    let hi = len - 1;
    let cand = -1;
    while (lo <= hi) {
      const mid = (lo + hi) >>> 1;
      if (lines[mid].startTime <= effectiveTime) {
        cand = mid;
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
    if (cand >= 0) {
      const l = lines[cand];
      if (effectiveTime >= l.startTime && effectiveTime < l.endTime) {
        let first = cand;
        while (first > 0 && effectiveTime >= lines[first - 1].startTime && effectiveTime < lines[first - 1].endTime) {
          first--;
        }
        return first;
      }
      if (cand > 0 && effectiveTime >= lines[cand - 1].startTime && effectiveTime < lines[cand - 1].endTime) {
        return cand - 1;
      }
    }
    return -1;
  },

  findLastStartedLineIndex(effectiveTime) {
    const lines = this.compiledLines;
    let lo = 0;
    let hi = lines.length - 1;
    let ans = -1;
    while (lo <= hi) {
      const mid = (lo + hi) >>> 1;
      if (effectiveTime >= lines[mid].startTime) {
        ans = mid;
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
    return ans;
  },

  updateInterludeIndicator(effectiveTime, activeLineIdx) {
    if (!this.interludeEl || !this.interludeLabelEl || !this.interludeFillEl) return;
    const lines = this.compiledLines;
    if (!lines || !lines.length) {
      this.interludeEl.classList.remove("is-visible");
      return;
    }

    let show = false;
    let remaining = 0;
    let progress = 0;
    const firstLine = lines[0];
    const thresholdSec = clamp(Number(this.settings.interludeThresholdSec) || 3.5, 1.0, 15.0);

    if (effectiveTime < firstLine.startTime - 0.15) {
      if (firstLine.startTime >= thresholdSec) {
        show = true;
        remaining = Math.max(0, firstLine.startTime - effectiveTime);
        progress = clamp(effectiveTime / Math.max(0.1, firstLine.startTime), 0, 1);
      }
    } else {
      const prevIdx = activeLineIdx >= 0 ? activeLineIdx : this.findLastStartedLineIndex(effectiveTime);
      if (prevIdx >= 0 && prevIdx < lines.length - 1) {
        const curLine = lines[prevIdx];
        const nextLine = lines[prevIdx + 1];
        const gapDur = nextLine.startTime - curLine.endTime;
        if (gapDur >= thresholdSec && effectiveTime >= curLine.endTime + 0.15 && effectiveTime < nextLine.startTime - 0.05) {
          show = true;
          remaining = Math.max(0, nextLine.startTime - effectiveTime);
          progress = clamp((effectiveTime - curLine.endTime) / Math.max(0.1, gapDur), 0, 1);
        }
      }
    }

    this.interludeEl.classList.toggle("is-visible", show);
    if (show) {
      this.interludeLabelEl.textContent = `// await vocals(${remaining.toFixed(1)}s)`;
      this.interludeFillEl.style.width = `${(progress * 100).toFixed(1)}%`;
    }
  }
};
