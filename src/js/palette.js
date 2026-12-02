const paletteMethods = {
  resolveSpotifyImageUrl(rawUrl) {
    if (!rawUrl || typeof rawUrl !== "string") return "";
    const trimmed = rawUrl.trim();
    if (!trimmed) return "";
    if (trimmed.startsWith("spotify:image:")) {
      return "https://i.scdn.co/image/" + trimmed.slice("spotify:image:".length);
    }
    if (trimmed.startsWith("spotify:mosaic:")) {
      const ids = trimmed.slice("spotify:mosaic:".length).split(":").filter(Boolean);
      return ids.length ? "https://mosaic.scdn.co/640/" + ids.join("") : "";
    }
    return trimmed;
  },

  getTrackMetadata(item = Spicetify?.Player?.data?.item) {
    const meta = item?.metadata || {};
    const title = meta.title || item?.name || "Listening on Spotify";
    const artist =
      meta.artist_name ||
      (Array.isArray(item?.artists) ? item.artists.map((a) => a?.name).filter(Boolean).join(", ") : "") ||
      "Spotify Artist";
    const album = meta.album_title || item?.album?.name || "";
    const rawArt =
      meta.image_xlarge_url ||
      meta.image_large_url ||
      meta.image_url ||
      meta.image_small_url ||
      item?.album?.images?.[0]?.url ||
      "";
    const artUrl = this.resolveSpotifyImageUrl(rawArt);
    const rawDurMs = Spicetify?.Player?.getDuration?.() ?? item?.duration?.milliseconds ?? 0;
    const lastLineEnd = this.compiledLines[this.compiledLines.length - 1]?.endTime || 180;
    const duration = rawDurMs > 0 ? rawDurMs / 1000 : Math.max(1, lastLineEnd);
    return { title, artist, album, artUrl, duration };
  },

  formatTime(sec) {
    const s = Math.max(0, Math.floor(sec || 0));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
  },

  applyThemePreset(presetKey) {
    const key = CURATED_THEMES[presetKey] ? presetKey : "cyberpunk";
    this.settings.themePreset = key;
    this.palette = { ...CURATED_THEMES[key] };
    this.applyPaletteToCSS(this.palette);
  },

  rgbToHsl(r, g, b) {
    return rgbToHsl(r, g, b);
  },

  hslToRgb(h, s, l) {
    return hslToRgb(h, s, l);
  },

  hslToHex(h, s, l) {
    return hslToHex(h, s, l);
  },

  hslToRgba(h, s, l, alpha) {
    return hslToRgba(h, s, l, alpha);
  },

  computeComplementaryGlowPair(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || "").trim());
    if (!m) return { primary: "#38e8ff", secondary: "#ff4fa8" };
    const n = parseInt(m[1], 16);
    const { h } = rgbToHsl((n >> 16) & 255, (n >> 8) & 255, n & 255);
    return {
      primary: hslToHex((h + 180) % 360, 0.96, 0.64),
      secondary: hslToHex((h + 214) % 360, 0.94, 0.56)
    };
  },

  applyContrastGlowToCSS(pair) {
    const p = pair || { primary: "#38e8ff", secondary: "#ff4fa8" };
    const targets = [document.documentElement, this.root].filter(Boolean);
    for (let i = 0; i < targets.length; i++) {
      targets[i].style.setProperty("--contrast-glow", p.primary);
      targets[i].style.setProperty("--contrast-glow-alt", p.secondary);
    }
  },

  syncActiveNeonGlowVars(p = this.palette) {
    const pal = p || DEFAULT_PALETTE;
    const mode = normalizeEnum("neonColorMode", this.settings?.neonColorMode);
    const contrastPair = this._albumContrastGlow || this.computeComplementaryGlowPair(pal.keyword);
    this.applyContrastGlowToCSS(contrastPair);
    const activePair = mode === "theme"
      ? { primary: pal.keyword, secondary: pal.method || pal.keyword }
      : contrastPair;
    const targets = [document.documentElement, this.root].filter(Boolean);
    for (let i = 0; i < targets.length; i++) {
      targets[i].style.setProperty("--neon-glow", activePair.primary);
      targets[i].style.setProperty("--neon-glow-alt", activePair.secondary);
      targets[i].style.setProperty("--cursor-glow", activePair.primary);
    }
  },

  applyAdaptiveScrimVars(avgL = 0.35) {
    if (!this.root) return;
    const mode = normalizeEnum("backdropMode", this.settings?.backdropMode);
    const isArtOrCustom = mode === "artwork" || mode === "custom" || (normalizeEnum("stageLayout", this.settings?.stageLayout) === "kinetic" && !isSolidBackdrop(mode));
    if (!isArtOrCustom || isSolidBackdrop(mode) || this.settings?.adaptiveScrim === false) {
      this.root.style.setProperty("--art-scrim-center", "0.24");
      this.root.style.setProperty("--art-scrim-edge", "0.68");
      this.root.style.setProperty("--art-img-brightness", "1");
      return;
    }
    const l = clamp(Number(avgL) || 0.35, 0, 1);
    let center;
    let edge;
    let bright;
    if (l <= 0.35) {
      center = 0.18;
      edge = 0.56;
      bright = 0.95;
    } else if (l < 0.62) {
      const t = (l - 0.35) / (0.62 - 0.35);
      center = 0.18 + t * (0.32 - 0.18);
      edge = 0.56 + t * (0.68 - 0.56);
      bright = 0.95 - t * (0.95 - 0.88);
    } else {
      const t = Math.min(1, (l - 0.62) / 0.25);
      center = 0.32 + t * (0.58 - 0.32);
      edge = 0.68 + t * (0.86 - 0.68);
      bright = 0.88 - t * (0.88 - 0.78);
    }
    this.root.style.setProperty("--art-scrim-center", center.toFixed(2));
    this.root.style.setProperty("--art-scrim-edge", edge.toFixed(2));
    this.root.style.setProperty("--art-img-brightness", bright.toFixed(2));
  },

  _applyExtractedPaletteEntry(entry) {
    if (!entry) return;
    this._lastAvgLuminance = entry.avgL;
    this._albumContrastGlow = { ...entry.albumContrastGlow };
    this.applyAdaptiveScrimVars(entry.avgL);
    this.syncActiveNeonGlowVars(this.palette);
    if (this.settings.matchSongTheme && entry.palette) {
      this.palette = {
        ...entry.palette,
        waves: Array.isArray(entry.palette.waves) ? [...entry.palette.waves] : [...DEFAULT_PALETTE.waves]
      };
      this.applyPaletteToCSS(this.palette);
    }
  },

  extractAndApplyArtworkUrl(url) {
    const reqId = (this._artworkReqId = (this._artworkReqId || 0) + 1);
    const resolved = this.resolveSpotifyImageUrl(url);
    if (!resolved) {
      this._albumContrastGlow = null;
      this._lastAvgLuminance = 0.35;
      this.applyAdaptiveScrimVars(0.35);
      if (this.settings.matchSongTheme) {
        this.applyThemePreset(this.settings.themePreset);
      } else {
        this.syncActiveNeonGlowVars(this.palette);
      }
      return;
    }

    if (this._artworkPaletteCache?.has(resolved)) {
      const cached = this._artworkPaletteCache.get(resolved);
      this._artworkPaletteCache.delete(resolved);
      this._artworkPaletteCache.set(resolved, cached);
      this._applyExtractedPaletteEntry(cached);
      return;
    }

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (this._destroyed || reqId !== this._artworkReqId) return;
      try {
        const off = document.createElement("canvas");
        off.width = 64;
        off.height = 64;
        const octx = off.getContext("2d");
        if (!octx) {
          if (this.settings.matchSongTheme) this.applyThemePreset(this.settings.themePreset);
          return;
        }
        octx.drawImage(img, 0, 0, 64, 64);
        const data = octx.getImageData(0, 0, 64, 64).data;

        const buckets = [];
        let sumX = 0;
        let sumY = 0;
        let weightSum = 0;
        let totalL = 0;
        let totalS = 0;
        let pixelCount = 0;
        for (let i = 0; i < data.length; i += 16) {
          const { h, s, l } = rgbToHsl(data[i], data[i + 1], data[i + 2]);
          totalL += l;
          totalS += s;
          pixelCount++;
          if (s > 0.14 && l > 0.08 && l < 0.92) {
            buckets.push({ h, s, l, score: s * (1 - Math.abs(l - 0.5) * 0.8) });
          }
          if (s > 0.10 && l > 0.05 && l < 0.95) {
            const rad = (h * Math.PI) / 180;
            const w = (0.25 + s * 1.4) * (1 - Math.abs(l - 0.5) * 0.7);
            sumX += Math.cos(rad) * w;
            sumY += Math.sin(rad) * w;
            weightSum += w;
          }
        }

        let h1 = 28;
        let h2 = 330;
        let baseSat = 0.88;
        if (buckets.length >= 5) {
          buckets.sort((a, b) => b.score - a.score);
          h1 = buckets[Math.floor(buckets.length * 0.05)].h;
          const distinct = buckets.find((b) => {
            const diff = Math.abs(b.h - h1);
            return Math.min(diff, 360 - diff) >= 48;
          });
          h2 = distinct ? distinct.h : (h1 + 305) % 360;
        } else {
          baseSat = 0.78;
          h1 = 36;
          h2 = 205;
        }

        const avgL = pixelCount ? totalL / pixelCount : 0.35;
        const avgS = pixelCount ? totalS / pixelCount : 0;

        let contrastH1;
        let contrastH2;
        let glowL1;
        let glowL2;
        if (weightSum > 0.25 && avgS >= 0.12) {
          const domH = ((Math.atan2(sumY, sumX) * 180) / Math.PI + 360) % 360;
          contrastH1 = (domH + 180) % 360;
          contrastH2 = (contrastH1 + 34) % 360;
          glowL1 = avgL > 0.56 ? 0.56 : 0.66;
          glowL2 = avgL > 0.56 ? 0.48 : 0.56;
        } else if (avgL >= 0.48) {
          contrastH1 = 330;
          contrastH2 = 262;
          glowL1 = 0.54;
          glowL2 = 0.48;
        } else {
          contrastH1 = 190;
          contrastH2 = 318;
          glowL1 = 0.66;
          glowL2 = 0.58;
        }
        const contrastGlow = hslToHex(contrastH1, 0.98, glowL1);
        const contrastGlowAlt = hslToHex(contrastH2, 0.95, glowL2);

        const h3 = (h1 + 115) % 360;
        const hOp = (h1 + 175) % 360;
        const hArg = (h2 + 190) % 360;

        const extractedPalette = {
          bgCore: hslToHex(h1, 0.38, 0.045),
          keyword: hslToHex(h1, Math.min(0.96, baseSat + 0.08), 0.76),
          method: hslToHex(h2, Math.min(0.95, baseSat + 0.06), 0.78),
          string: hslToHex(h3, Math.min(0.90, baseSat + 0.04), 0.80),
          variable: hslToHex(hArg, Math.min(0.88, baseSat), 0.86),
          number: hslToHex(hOp, 0.92, 0.80),
          comment: "rgba(255, 255, 255, 0.48)",
          cursorTop: hslToHex(h1, 0.98, 0.76),
          cursorMid: hslToHex(h2, 0.95, 0.65),
          cursorBot: hslToHex(h3, 0.92, 0.58),
          cursorGlow: contrastGlow,
          waves: [
            hslToRgba(h1, 0.75, 0.46, 0.24),
            hslToRgba(h2, 0.72, 0.44, 0.26),
            hslToRgba(hOp, 0.68, 0.45, 0.20),
            hslToRgba(h3, 0.70, 0.42, 0.22),
            hslToRgba(hArg, 0.65, 0.46, 0.22)
          ]
        };

        const cacheEntry = {
          avgL,
          albumContrastGlow: { primary: contrastGlow, secondary: contrastGlowAlt },
          palette: extractedPalette
        };
        if (this._artworkPaletteCache) {
          if (this._artworkPaletteCache.size >= 16) {
            const oldestKey = this._artworkPaletteCache.keys().next().value;
            if (oldestKey !== undefined) this._artworkPaletteCache.delete(oldestKey);
          }
          this._artworkPaletteCache.set(resolved, cacheEntry);
        }
        this._applyExtractedPaletteEntry(cacheEntry);
      } catch (err) {
        if (this.settings.matchSongTheme) this.applyThemePreset(this.settings.themePreset);
      }
    };
    img.onerror = () => {
      if (this._destroyed || reqId !== this._artworkReqId) return;
      this._albumContrastGlow = null;
      this._lastAvgLuminance = 0.35;
      this.applyAdaptiveScrimVars(0.35);
      if (this.settings.matchSongTheme) this.applyThemePreset(this.settings.themePreset);
    };
    img.src = resolved;
  },

  applyPaletteToCSS(p) {
    if (!p) return;
    const targets = [document.documentElement, this.root].filter(Boolean);
    for (let i = 0; i < targets.length; i++) {
      const style = targets[i].style;
      style.setProperty("--bg-core", p.bgCore || "#09090f");
      style.setProperty("--tok-keyword", p.keyword);
      style.setProperty("--tok-method", p.method);
      style.setProperty("--tok-string", p.string);
      style.setProperty("--tok-variable", p.variable);
      style.setProperty("--tok-number", p.number);
      style.setProperty("--tok-comment", p.comment || "rgba(255, 255, 255, 0.45)");
      style.setProperty("--cursor-top", p.cursorTop);
      style.setProperty("--cursor-mid", p.cursorMid);
      style.setProperty("--cursor-bot", p.cursorBot);
    }
    this.syncActiveNeonGlowVars(p);
  },

  refreshCurrentTrackArtwork(force = false) {
    const { artUrl } = this.getTrackMetadata();
    if (artUrl && (force || artUrl !== this.lastArtworkTrackUrl)) {
      this.lastArtworkTrackUrl = artUrl;
      this.extractAndApplyArtworkUrl(artUrl);
    } else if (!artUrl) {
      this._albumContrastGlow = null;
      if (this.settings.matchSongTheme) this.applyThemePreset(this.settings.themePreset);
    }
  }
};
