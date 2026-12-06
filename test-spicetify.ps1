$ErrorActionPreference = "Stop"
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Definition

# Verify bundle matches modular src/
$BuildScript = Join-Path $ScriptDir "build.py"
$PythonCmd = Get-Command "python" -ErrorAction SilentlyContinue
if (-not $PythonCmd) {
    $PythonCmd = Get-Command "python3" -ErrorAction SilentlyContinue
}
if (-not $PythonCmd) {
    throw "Python 3 is required to verify build.py --check!"
}
& $PythonCmd.Source $BuildScript --check
if ($LASTEXITCODE -ne 0) {
    throw "spicetify-ide-lyrics/ideLyrics.js is out of sync with src/. Run 'python spicetify-ide-lyrics/build.py'."
}

$EdgePath = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
if (-not (Test-Path $EdgePath)) {
    $EdgePath = "C:\Program Files\Microsoft\Edge\Application\msedge.exe"
}
if (-not (Test-Path $EdgePath)) {
    throw "msedge.exe not found on system!"
}

$TempHtml = Join-Path ([System.IO.Path]::GetTempPath()) "spicetify_test.html"
$JsContent = Get-Content -Raw -Encoding UTF8 (Join-Path $ScriptDir "ideLyrics.js")

$Head = @'
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body>
<div id="res">PENDING</div>
<script>
window.onerror = function(msg, url, line, col, err) {
  document.getElementById("res").textContent = "ERROR: " + msg + " at line " + line + ":" + col;
};
window.Spicetify = {
  Player: {
    data: { item: { uri: "spotify:track:test123", name: "Song Title", metadata: { title: "Song Title", artist_name: "Artist" } } },
    isPlaying: function() { return true; },
    addEventListener: function() {},
    seek: function() {}
  },
  CosmosAsync: {
    get: async function() { return { lyrics: { lines: [{ startTimeMs: "1000", words: "Test word" }] } }; }
  },
  Topbar: {
    Button: class { constructor(name, icon, onClick) { this.name = name; } }
  }
};
</script>
<script>
'@

$Tail = @'
</script>
<script>
(async function runVerification() {
  const resEl = document.getElementById("res");
  if (resEl.textContent.startsWith("ERROR")) return;

  const results = [];
  function assert(name, condition, msg) {
    results.push({ name, pass: !!condition, msg: condition ? "OK" : msg });
  }

  function extractCssBlock(css, header) {
    const start = css.indexOf(header);
    if (start < 0) return "";
    const open = css.indexOf("{", start);
    if (open < 0) return "";
    let depth = 0;
    for (let i = open; i < css.length; i++) {
      if (css[i] === "{") depth++;
      else if (css[i] === "}") {
        depth--;
        if (depth === 0) return css.slice(start, i + 1);
      }
    }
    return "";
  }

  try {
    const ext = window.__SPICETIFY_IDE_LYRICS_ACTIVE__;
    assert("ExtensionMounted", !!ext, "Extension instance must exist");
    assert("EngineVersionValid", /^\d+\.\d+\.\d+$/.test(ext.version), "Spicetify engine version must be semver, got=" + ext.version);
    assert("RootCreated", !!document.getElementById("spicetify-ide-visualizer-root"), "Root DOM must exist");
    assert("CanvasCreated", !!document.getElementById("spicetify-ide-canvas"), "Canvas element must exist");
    assert("PillCreated", !!document.getElementById("spicetify-ide-floating-pill"), "Floating pill must exist");
    assert("SettingsPanelCreated", !!document.getElementById("spicetify-ide-settings-panel"), "Settings panel must exist");
    assert("LockOverlayCreated", !!document.getElementById("spicetify-ide-lock-overlay"), "Lock overlay must exist");
    assert("ScreensaverClockCreated", !!document.getElementById("spicetify-ide-screensaver-clock"), "Screensaver clock must exist");

    // Visualizer visibility, lyrics compilation, and active line tracking
    ext.showVisualizer();
    assert("VisualizerVisible", ext.root.classList.contains("is-active"), "Visualizer must have is-active class");

    ext.compiledLines = ext.compileLyrics([
      { startTime: 0, text: "const melody = await play();" },
      { startTime: 4, text: "return audio.flow();" }
    ]);
    ext.buildCodeDOM();
    assert("LinesRendered", ext.cachedLineNodes.length === 2, "Compiled lines must be rendered in DOM");
    assert("TokenCharCountCached", ext.cachedLineNodes[0].tokens[0]._chars === 5, "buildCodeDOM must pre-cache _chars length on tokens");

    ext.syncWordCursor(1.0);
    assert("ActiveLineSelected", ext.activeLineIndex === 0, "Active line 0 must be selected");
    assert("BinarySearchActiveLineJump", ext.findActiveLineIndex(5.0) === 1 && ext.findActiveLineIndex(50.0) === -1 && ext.findActiveLineIndex(0.5) === 0, "findActiveLineIndex must locate lines accurately on seeks and gaps");

    // Ambient lock screen & clean screensaver modes
    const pillLockBtn = ext.pill.querySelector('button[data-act="toggle-lock"]');
    assert("PillLockBtnExists", !!pillLockBtn, "Pill must have a Lock button");

    window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyS", key: "s", ctrlKey: true, altKey: true, bubbles: true }));
    assert("LockScreenActivatedViaCtrlAltS", ext.isLockActive === true && ext.currentLockMode === "lock", "Ctrl+Alt+S failed: isLockActive=" + ext.isLockActive + " currentLockMode=" + ext.currentLockMode);
    assert("LockOverlayVisible", ext.lockOverlay.style.display === "flex", "Lock overlay must be visible, got=" + ext.lockOverlay.style.display);
    assert("LockPulseDotPresent", !!ext.lockOverlay.querySelector(".spicetify-lock-pulse-dot"), "Lock screen pulse dot must exist");
    assert("LockStatusLabelPlaying", ext.lockOverlay.querySelector(".spicetify-lock-status-label")?.textContent === "Now Playing", "Lock status label must say Now Playing when active");

    Spicetify.Player.isPlaying = function() { return false; };
    ext.updateLockClockAndTrack();
    assert("LockStatusLabelPaused", ext.lockOverlay.querySelector(".spicetify-lock-status-label")?.textContent === "Paused", "Lock status label must say Paused when track is paused");
    assert("LockPulseDotPaused", ext.lockOverlay.querySelector(".spicetify-lock-pulse-dot")?.classList.contains("is-paused"), "Pulse dot must have is-paused class when paused");
    Spicetify.Player.isPlaying = function() { return true; };

    window.dispatchEvent(new KeyboardEvent("keydown", { code: "Escape", key: "Escape", bubbles: true }));
    assert("EscapeDismissesLock", ext.isLockActive === false && ext.lockOverlay.style.display === "none", "Escape must dismiss lock screen");

    ext.settings.idleMode = "screensaver";
    ext.activateLockOrScreensaver(true);
    assert("ScreensaverModeActive", ext.isLockActive === true && ext.currentLockMode === "screensaver", "Screensaver mode must be active");
    assert("ScreensaverClockVisible", ext.screensaverClock.style.display === "flex", "Screensaver minimal clock must be visible");
    assert("RootHasScreensaverClass", ext.root.classList.contains("is-screensaver-active"), "Visualizer root must have is-screensaver-active class");

    ext.deactivateLockOrScreensaver();
    assert("ScreensaverDeactivated", ext.isLockActive === false && ext.screensaverClock.style.display === "none", "Screensaver must deactivate cleanly");

    ext.hideVisualizer();
    assert("VisualizerHiddenInitially", !ext.root.classList.contains("is-active"), "Visualizer must be hidden initially");
    ext.settings.idleMode = "lock";
    ext.activateLockOrScreensaver(true);
    assert("LockActivatedWhenPreviouslyHidden", ext.isLockActive === true, "Lock should activate");
    ext.deactivateLockOrScreensaver();
    assert("PreLockVisibilityRestored", !ext.root.classList.contains("is-active"), "Visualizer must return to hidden state if it was hidden prior to lock");

    // Idle activity tracking and macOS Cmd shortcuts
    ext._lastActivityTime = 1000;
    window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyX", key: "x", bubbles: true }));
    assert("KeydownUpdatesIdleActivity", ext._lastActivityTime > 1000, "Keydown must update _lastActivityTime so idle timer does not trigger during typing");

    ext.deactivateLockOrScreensaver();
    window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyS", key: "s", metaKey: true, altKey: true, bubbles: true }));
    assert("MacCmdAltSActivatesLock", ext.isLockActive === true, "Cmd+Option+S on macOS must activate lock/screensaver");
    ext.deactivateLockOrScreensaver();

    ext.hideVisualizer();
    window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyL", key: "l", metaKey: true, altKey: true, bubbles: true }));
    assert("MacCmdAltLTogglesVisualizer", ext.root.classList.contains("is-active"), "Cmd+Option+L on macOS must toggle visualizer");

    // Cross-platform font stacks and Unicode identifier cleanup
    const styleTag = document.getElementById("spicetify-ide-lyrics-styles");
    assert("MacLinuxFontsPresent", styleTag && styleTag.textContent.includes("SF Mono") && styleTag.textContent.includes("Ubuntu Mono") && styleTag.textContent.includes("DejaVu Sans Mono"), "Cross-platform font stack must include SF Mono, Ubuntu Mono, and DejaVu Sans Mono");

    assert("CleanIdentPersian", ext.cleanIdent("سلام دنیا!") === "سلام_دنیا", "cleanIdent must preserve Persian/Arabic chars, got=" + ext.cleanIdent("سلام دنیا!"));
    assert("CleanIdentCJK", ext.cleanIdent("日本語 テスト") === "日本語_テスト", "cleanIdent must preserve CJK chars");
    assert("CleanIdentCyrillic", ext.cleanIdent("Привет мир") === "Привет_мир", "cleanIdent must preserve Cyrillic chars");

    // Auto RTL detection and textDirection toggles
    ext.settings.textDirection = "auto";
    ext.compiledLines = ext.compileLyrics([
      { startTime: 0, text: "سلام دنیا" },
      { startTime: 4, text: "شب بخیر" }
    ]);
    ext.buildCodeDOM();
    assert("AutoRtlDetected", ext.isRtlSong === true, "compileLyrics must auto-detect isRtlSong for RTL lyrics");
    assert("CodePlaneRtlClass", ext.codePlane.classList.contains("is-rtl"), "codePlane must have is-rtl class");
    assert("LineRowRtlClass", ext.cachedLineNodes[0]?.row?.classList?.contains("is-rtl"), "cachedLineNodes[0].row must have is-rtl class");

    const ltrBtn = ext.settingsPanel.querySelector('[data-group="textDirection"] button[data-val="ltr"]');
    const rtlBtn = ext.settingsPanel.querySelector('[data-group="textDirection"] button[data-val="rtl"]');
    const autoBtn = ext.settingsPanel.querySelector('[data-group="textDirection"] button[data-val="auto"]');
    ltrBtn.click();
    assert("TextDirToggleLtr", ext.isRtlSong === false && !ext.cachedLineNodes[0].row.classList.contains("is-rtl"), "Toggling textDirection to LTR must update isRtlSong and row class without crashing");
    rtlBtn.click();
    assert("TextDirToggleRtl", ext.isRtlSong === true && ext.cachedLineNodes[0].row.classList.contains("is-rtl"), "Toggling textDirection to RTL must update isRtlSong and row class");
    autoBtn.click();
    assert("TextDirToggleAuto", ext.isRtlSong === true, "Toggling textDirection back to Auto must detect RTL from compiledLines");

    // Settings hotkey, custom keybind recording, and matching
    ext.showVisualizer();
    if (ext.settingsPanelOpen) ext.toggleSettingsPanel();
    window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyS", key: "s", bubbles: true }));
    assert("ToggleSettingsViaKeyS", ext.settingsPanelOpen === true, "Pressing S when visualizer is active must open settings");
    window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyS", key: "s", bubbles: true }));
    assert("ToggleSettingsClosedViaKeyS", ext.settingsPanelOpen === false, "Pressing S again must close settings");

    const settingsKbBadge = ext.settingsPanel.querySelector('.spicetify-keybind-badge[data-act-key="toggleSettings"]');
    assert("SettingsKeybindBadgeExists", !!settingsKbBadge, "toggleSettings keybind badge must exist");
    settingsKbBadge.click();
    assert("KeybindRecordingStarted", ext.recordingKeybindAction === "toggleSettings", "Clicking keybind badge must start recording");
    window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyG", key: "g", bubbles: true }));
    assert("KeybindRecorded", ext.recordingKeybindAction === null && ext.keybinds.toggleSettings.code === "KeyG", "Pressing G during recording must bind KeyG to toggleSettings");
    assert("MatchesKeybindWorks", ext.matchesKeybind({ code: "KeyG", key: "g", ctrlKey: false, altKey: false, shiftKey: false, metaKey: false }, ext.keybinds.toggleSettings) === true, "matchesKeybind must match newly recorded keybind");
    window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyG", key: "g", bubbles: true }));
    assert("CustomKeybindTriggersAction", ext.settingsPanelOpen === true, "Custom keybind KeyG must toggle settings");
    if (ext.settingsPanelOpen) ext.toggleSettingsPanel();
    ext.settingsPanel.querySelector('button[data-act="reset-keybinds"]').click();

    // Sync offset slider, persistence, and effective timing shift
    assert("SyncOffsetDefaultZero", ext.settings.syncOffsetMs === 0, "syncOffsetMs must default to 0");
    const syncSlider = ext.settingsPanel.querySelector('input[data-cfg="syncOffsetMs"]');
    const syncBadge = ext.settingsPanel.querySelector('[data-val="syncOffsetMs"]');
    assert("SyncOffsetUIExists", !!syncSlider && !!syncBadge && syncSlider.min === "-1000" && syncSlider.max === "1000" && syncSlider.step === "25", "syncOffsetMs slider (-1000..1000, step 25) and badge must exist");
    syncSlider.value = "500";
    syncSlider.dispatchEvent(new Event("input", { bubbles: true }));
    assert("SyncOffsetUpdated", ext.settings.syncOffsetMs === 500 && syncBadge.textContent === "+500ms", "Slider input must update syncOffsetMs and badge");
    const savedSettingsStr = localStorage.getItem("spicetify_ide_lyrics_settings") || "";
    assert("SyncOffsetPersisted", savedSettingsStr.includes('"syncOffsetMs":500'), "syncOffsetMs must persist to localStorage");

    ext.settings.textDirection = "ltr";
    ext.compiledLines = ext.compileLyrics([
      { startTime: 0, text: "line zero" },
      { startTime: 2, text: "line one" }
    ]);
    ext.buildCodeDOM();
    ext.settings.syncOffsetMs = 0;
    ext.syncWordCursor(1.6);
    assert("SyncWithoutOffset", ext.activeLineIndex === 0, "At t=1.6 with 0ms offset, line 0 must be active");
    ext.settings.syncOffsetMs = 500;
    ext.syncWordCursor(1.6);
    assert("SyncWithPositiveOffset", ext.activeLineIndex === 1, "At t=1.6 with +500ms offset (effective 2.1s), line 1 must be active");

    // All 5 data-key range sliders update settings, badges, localStorage, and live DOM styles
    const testSliderInput = (key, nextVal, expectedBadge) => {
      const sl = ext.settingsPanel.querySelector(`input[data-key="${key}"]`);
      const lbl = ext.settingsPanel.querySelector(`[data-val="${key}"]`);
      if (!sl || !lbl) return false;
      sl.value = String(nextVal);
      sl.dispatchEvent(new Event("input", { bubbles: true }));
      const stored = JSON.parse(localStorage.getItem("spicetify_ide_lyrics_settings") || "{}");
      return Math.abs(ext.settings[key] - nextVal) < 0.001 &&
        lbl.textContent === expectedBadge &&
        Math.abs(stored[key] - nextVal) < 0.001;
    };
    ext.settings.backdropMode = "artwork";
    ext.lastArtworkTrackUrl = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
    ext.applyEditStudioState();
    const artOpOk = testSliderInput("artworkBgOpacity", 0.55, "55%") && ext.customBgImg.style.opacity === "0.55";
    const artBlurOk = testSliderInput("artworkBgBlur", 14, "14px") && ext.customBgImg.style.filter.includes("blur(14px)");
    assert("ArtworkBgDataKeySlidersLiveUpdate", artOpOk && artBlurOk, "artworkBgOpacity and artworkBgBlur data-key sliders must update settings, labels, storage, and customBgImg styles");

    ext.settings.backdropMode = "custom";
    ext.settings.customBgUrl = "https://example.com/bg.jpg";
    ext.settings.customBgType = "image";
    ext.applyEditStudioState();
    const custOpOk = testSliderInput("customBgOpacity", 0.45, "45%") && ext.customBgImg.style.opacity === "0.45";
    const custBlurOk = testSliderInput("customBgBlur", 9, "9px") && ext.customBgImg.style.filter.includes("blur(9px)");
    assert("CustomBgDataKeySlidersLiveUpdate", custOpOk && custBlurOk, "customBgOpacity and customBgBlur data-key sliders must update settings, labels, storage, and customBgImg styles");

    const interludeSliderOk = testSliderInput("interludeThresholdSec", 7.5, "7.5s");
    assert("InterludeThresholdDataKeySliderLiveUpdate", interludeSliderOk, "interludeThresholdSec data-key slider must update settings, label, and storage");
    ext.settings.backdropMode = "ambient";
    ext.settings.customBgUrl = "";
    ext.settings.artworkBgOpacity = 0.82;
    ext.settings.artworkBgBlur = 0;
    ext.settings.customBgOpacity = 0.6;
    ext.settings.customBgBlur = 0;
    ext.settings.interludeThresholdSec = 3.5;
    ext.saveSettings();
    ext.applyEditStudioState();

    // Zoom, transform order, and single-word typed-edge tracking
    assert("PlaneNoCssTransition", !styleTag.textContent.includes("transition: transform 0.12s"), ".spicetify-ide-plane must not have CSS transition: transform fighting rAF");
    assert("PlaneTransformOriginCenter", styleTag.textContent.includes("transform-origin: center center"), ".spicetify-ide-plane must set transform-origin: center center");
    ext.applyVisualStyles();
    const tf = ext.codePlane.style.transform || "";
    const tIdx = tf.indexOf("translate3d(");
    const sIdx = tf.indexOf("scale(");
    assert("TransformTranslateBeforeScale", tIdx >= 0 && sIdx > tIdx, "translate3d must precede scale in codePlane.style.transform, got=" + tf);

    ext.showVisualizer();
    ext.settings.syncOffsetMs = 0;
    ext.settings.textDirection = "ltr";
    ext.settings.dynamicWordZoom = true;
    ext.settings.wordTracking = true;
    ext.compiledLines = ext.compileLyrics([
      { startTime: 0, text: "supercalifragilisticexpialidocious tomorrow" },
      { startTime: 4, text: "another line here" }
    ]);
    ext.buildCodeDOM();

    ext.settings.wordTrackingMode = "stable";
    ext.syncWordCursor(0.5);
    assert("StableModeTargetPanZero", ext.targetPanX === 0, "stable mode must keep targetPanX === 0, got=" + ext.targetPanX);

    ext.settings.wordTrackingMode = "live";
    ext.syncWordCursor(0.2);
    const livePanEarly = ext.targetPanX;
    ext.syncWordCursor(1.6);
    const livePanLate = ext.targetPanX;
    assert("LiveTypedEdgeUpdatesWithinWord", livePanLate < livePanEarly, "live mode must update targetPanX within a single word as wordProgress advances: early=" + livePanEarly + ", late=" + livePanLate);

    ext.settings.wordTrackingMode = "anticipate";
    ext.syncWordCursor(0.4);
    const antEarly = ext.targetPanX;
    ext.syncWordCursor(1.5);
    const antLate = ext.targetPanX;
    assert("AnticipateBlendsTowardNextWord", antLate < antEarly && antLate !== 0, "anticipate mode must blend toward next word without snapping to 0: early=" + antEarly + ", late=" + antLate);

    // Visibility-gated rAF lifecycle and zero-query syncPlaybackUI
    ext.showVisualizer();
    assert("RafIdStoredWhenActive", !!ext.rafId, "rafId must be active when visualizer is shown");

    let qsCallsDuringPlaybackSync = 0;
    const origCoverQs = ext.coverShowcase.querySelector;
    const origDockQs = ext.playerDock.querySelector;
    const origPillQs = ext.pill.querySelector;
    const origSettingsQs = ext.settingsPanel.querySelector;
    ext.coverShowcase.querySelector = function() { qsCallsDuringPlaybackSync++; return origCoverQs.apply(this, arguments); };
    ext.playerDock.querySelector = function() { qsCallsDuringPlaybackSync++; return origDockQs.apply(this, arguments); };
    ext.pill.querySelector = function() { qsCallsDuringPlaybackSync++; return origPillQs.apply(this, arguments); };
    ext.settingsPanel.querySelector = function() { qsCallsDuringPlaybackSync++; return origSettingsQs.apply(this, arguments); };
    const prevCurrentTime = ext.currentTime;
    ext.currentTime = 42;
    ext.syncPlaybackUI();
    ext.coverShowcase.querySelector = origCoverQs;
    ext.playerDock.querySelector = origDockQs;
    ext.pill.querySelector = origPillQs;
    ext.settingsPanel.querySelector = origSettingsQs;
    const syncedTimeLabel = ext.coverShowcase.querySelector('[data-showcase="time-cur"]')?.textContent;
    ext.currentTime = prevCurrentTime;
    assert("SyncPlaybackUIZeroDomQueries", qsCallsDuringPlaybackSync === 0 && syncedTimeLabel === "00:42", "syncPlaybackUI must update cached playback DOM refs with zero querySelector calls, got=" + qsCallsDuringPlaybackSync);

    Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
    document.dispatchEvent(new Event("visibilitychange"));
    assert("RafPausedWhenDocumentHidden", ext.rafId === null, "rafId must pause when document.hidden is true");
    Object.defineProperty(document, "hidden", { configurable: true, get: () => false });
    document.dispatchEvent(new Event("visibilitychange"));
    assert("RafResumedWhenDocumentVisible", !!ext.rafId, "rafId must resume when document becomes visible");
    ext.hideVisualizer();
    assert("RafPausedWhenVisualizerHidden", ext.rafId === null, "rafId must pause when visualizer is hidden");

    // Spotify image URI resolution, Cover Showcase, and Player Dock
    assert("ResolveSpotifyImageUri", ext.resolveSpotifyImageUrl("spotify:image:ab67616d0000b273123456") === "https://i.scdn.co/image/ab67616d0000b273123456", "resolveSpotifyImageUrl must convert spotify:image: URIs to https://i.scdn.co/image/");
    assert("ResolveHttpsImageUrl", ext.resolveSpotifyImageUrl("https://i.scdn.co/image/xyz") === "https://i.scdn.co/image/xyz", "resolveSpotifyImageUrl must preserve https URLs");

    ext.showVisualizer();
    Spicetify.Player.data.item = {
      uri: "spotify:track:albumtest1",
      name: "Midnight Rain",
      metadata: {
        title: "Midnight Rain",
        artist_name: "Taylor Swift",
        album_title: "Midnights",
        image_xlarge_url: "spotify:image:ab67616d0000b273abcdef"
      }
    };
    await ext.onTrackChange();
    const scEl = document.getElementById("spicetify-ide-cover-showcase");
    const dockEl = document.getElementById("spicetify-ide-player-dock");
    assert("CoverShowcaseCreated", !!scEl && !!dockEl, "Cover Showcase and Player Dock must exist");
    assert("CoverShowcaseAlbumRendered", scEl?.querySelector('[data-showcase="album"]')?.textContent === "Midnights", "Cover Showcase must display album name, got=" + scEl?.querySelector('[data-showcase="album"]')?.textContent);
    assert("CoverShowcaseTitleArtist", scEl?.querySelector('[data-showcase="title"]')?.textContent === "Midnight Rain" && scEl?.querySelector('[data-showcase="artist"]')?.textContent === "Taylor Swift", "Cover Showcase must display track title and artist");
    assert("CoverShowcaseArtworkSrc", scEl?.querySelector('[data-showcase="art"]')?.getAttribute("src") === "https://i.scdn.co/image/ab67616d0000b273abcdef", "Cover Showcase artwork src must resolve spotify:image: URI");
    assert("CoverShowcaseActiveClass", ext.root.classList.contains("has-cover-showcase"), "Root must have has-cover-showcase on >=760px viewport");

    const pillCoverBtn = ext.pill.querySelector('button[data-act="toggle-cover"]');
    const dockCoverBtn = ext.playerDock.querySelector('button[data-act="toggle-cover"]');
    assert("PillCoverBtnExists", !!pillCoverBtn && pillCoverBtn.classList.contains("is-on"), "Pill must have toggle-cover button with is-on");
    pillCoverBtn.click();
    assert("ToggleCoverHidesShowcase", ext.showCoverShowcase === false && !ext.root.classList.contains("has-cover-showcase") && !pillCoverBtn.classList.contains("is-on") && !dockCoverBtn.classList.contains("is-active"), "Clicking toggle-cover must hide Cover Showcase and sync pill/dock");
    pillCoverBtn.click();
    assert("ToggleCoverRestoresShowcase", ext.showCoverShowcase === true && ext.root.classList.contains("has-cover-showcase") && pillCoverBtn.classList.contains("is-on"), "Clicking toggle-cover again must restore Cover Showcase");

    // Song-adaptive theme, curated themes, and artwork extraction
    ext.applyThemePreset("tokyoNight");
    assert("CuratedThemeApplied", document.documentElement.style.getPropertyValue("--tok-keyword").trim() === "#bb9af7" && ext.palette.bgCore === "#0d0f18", "applyThemePreset('tokyoNight') must apply Tokyo Night CSS vars");

    const pillThemeBtn = ext.pill.querySelector('button[data-act="toggle-theme"]');
    const dockThemeBtn = ext.playerDock.querySelector('button[data-act="toggle-theme"]');
    const initialThemeState = ext.settings.matchSongTheme;
    pillThemeBtn.click();
    assert("ToggleThemeSyncsPillAndDock", ext.settings.matchSongTheme === !initialThemeState && pillThemeBtn.classList.contains("is-on") === ext.settings.matchSongTheme && dockThemeBtn.classList.contains("is-active") === ext.settings.matchSongTheme, "toggle-theme must sync pill and dock");
    if (!ext.settings.matchSongTheme) pillThemeBtn.click();

    const sampleCanvas = document.createElement("canvas");
    sampleCanvas.width = 4;
    sampleCanvas.height = 4;
    const sctx = sampleCanvas.getContext("2d");
    sctx.fillStyle = "#00ff88";
    sctx.fillRect(0, 0, 4, 4);
    const sampleDataUrl = sampleCanvas.toDataURL("image/png");
    const prevKw = ext.palette.keyword;
    ext.extractAndApplyArtworkUrl(sampleDataUrl);
    await new Promise((r) => setTimeout(r, 80));
    const spGlowGreen = document.documentElement.style.getPropertyValue("--contrast-glow").trim();
    const gM = /^#?([0-9a-f]{6})$/i.exec(spGlowGreen);
    const gR = gM ? parseInt(gM[1].slice(0, 2), 16) : 0;
    const gG = gM ? parseInt(gM[1].slice(2, 4), 16) : 255;
    assert("ExtractArtworkUpdatesPalette", ext.palette.keyword !== prevKw && document.documentElement.style.getPropertyValue("--bg-core").trim() !== "" && Boolean(gM) && gR > gG, "extractAndApplyArtworkUrl must dynamically tint palette, --bg-core, and complementary --contrast-glow from artwork (got " + spGlowGreen + ")");

    // Style cycling, focus mode, and Cover Showcase layout invariants
    const pillStyleBtn = ext.pill.querySelector('button[data-act="cycle-style"]');
    const dockStyleBtn = ext.playerDock.querySelector('button[data-act="cycle-style"]');
    const styleBefore = ext.settings.syntaxStyle;
    pillStyleBtn.click();
    assert("CycleStyleUpdatesAndSyncs", ext.settings.syntaxStyle !== styleBefore && pillStyleBtn.textContent.includes(ext.settings.syntaxStyle) && dockStyleBtn.textContent.includes(ext.settings.syntaxStyle), "cycle-style must update syntaxStyle and sync pill/dock");

    const pillFocusBtn = ext.pill.querySelector('button[data-act="toggle-focus"]');
    const dockFocusBtn = ext.playerDock.querySelector('button[data-act="toggle-focus"]');
    const focusBefore = ext.settings.dynamicWordZoom;
    pillFocusBtn.click();
    assert("ToggleFocusSyncsPillAndDock", ext.settings.dynamicWordZoom === !focusBefore && pillFocusBtn.classList.contains("is-on") === ext.settings.dynamicWordZoom && dockFocusBtn.classList.contains("is-active") === ext.settings.dynamicWordZoom, "toggle-focus must sync pill and dock");

    assert("HideOthersAbsentFromUI", !ext.pill.querySelector('button[data-act="toggle-hide-others"]') && !ext.coverShowcase.querySelector('button[data-act="toggle-hide-others"]') && !ext.playerDock.querySelector('button[data-act="toggle-hide-others"]'), "Show/Hide Others button must not exist in UI");
    const spSubBtns = Array.from(ext.coverShowcase.querySelectorAll(".spicetify-cover-sub-transport .spicetify-cover-sub-btn")).map(b => b.dataset.act);
    assert("SubTransportRepeatThenShuffle", spSubBtns.length === 2 && spSubBtns[0] === "repeat" && spSubBtns[1] === "shuffle", "Sub-transport must place repeat then shuffle");
    assert("PillHiddenUntilHover", window.getComputedStyle(ext.pill).opacity === "0", "Top pill must be hidden (opacity: 0) until hovered");
    pillCoverBtn.click();

    // Active Line Only
    const activeOnlyTrueBtn = ext.settingsPanel.querySelector('[data-group="activeLineOnly"] button[data-val="true"]');
    const activeOnlyFalseBtn = ext.settingsPanel.querySelector('[data-group="activeLineOnly"] button[data-val="false"]');
    assert("ActiveLineOnlyButtonsExist", !!activeOnlyTrueBtn && !!activeOnlyFalseBtn, "activeLineOnly buttons must exist in settings panel");
    if (activeOnlyTrueBtn && activeOnlyFalseBtn) {
      activeOnlyTrueBtn.click();
      assert("ActiveLineOnlyEnabled", ext.settings.activeLineOnly === true && ext.root.classList.contains("is-active-line-only"), "activeLineOnly ON must add .is-active-line-only to root");
      activeOnlyFalseBtn.click();
      assert("ActiveLineOnlyDisabled", ext.settings.activeLineOnly === false && !ext.root.classList.contains("is-active-line-only"), "activeLineOnly OFF must remove .is-active-line-only from root");
    }

    // Quick Sync Nudge ([ / ] / \)
    ext.settings.syncOffsetMs = 0;
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "]", code: "BracketRight", bubbles: true }));
    assert("QuickSyncNudgeUp", ext.settings.syncOffsetMs === 25 && ext.syncHudEl?.classList.contains("is-visible"), "] must nudge syncOffsetMs +25ms and show HUD");
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "[", code: "BracketLeft", bubbles: true }));
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "[", code: "BracketLeft", bubbles: true }));
    assert("QuickSyncNudgeDown", ext.settings.syncOffsetMs === -25, "[ twice from +25ms must nudge syncOffsetMs to -25ms");
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "\\", code: "Backslash", bubbles: true }));
    assert("QuickSyncNudgeReset", ext.settings.syncOffsetMs === 0, "\\ must reset syncOffsetMs to 0ms");

    // Stage progress hairline
    ext.updateStageProgress(30, 120);
    assert("StageProgressHairlineWidth", parseFloat(ext.progressHairlineEl?.style.width) === 25, "Progress hairline width must reflect currentTime/duration, got " + ext.progressHairlineEl?.style.width);
    ext.updateStageProgress(10, 0);
    assert("StageProgressHairlineZeroDuration", parseFloat(ext.progressHairlineEl?.style.width) === 0, "Progress hairline width must be 0% when duration is 0");

    // Fullscreen idle cursor
    ext.isFullscreen = true;
    ext.root.classList.add("is-fullscreen");
    ext.settingsPanelOpen = false;
    ext.resetCursorIdleTimer();
    assert("CursorIdleTimerArmedInFullscreen", !!ext._cursorIdleTimer, "resetCursorIdleTimer must arm timer in fullscreen");
    ext.root.classList.add("is-cursor-idle");
    window.dispatchEvent(new MouseEvent("mousemove", { clientX: 40, clientY: 40, bubbles: true }));
    assert("CursorIdleClearedOnMouseMove", !ext.root.classList.contains("is-cursor-idle"), "mousemove must clear .is-cursor-idle");
    ext.isFullscreen = false;
    ext.root.classList.remove("is-fullscreen");
    ext.clearCursorIdleState();

    // Interlude countdown, instrumental markers, background vocal dedup, and stale-fetch race guards
    ext.showVisualizer();
    ext.settings.syncOffsetMs = 0;
    ext.compiledLines = ext.compileLyrics([
      { startTime: 0, text: "opening vocal phrase" },
      { startTime: 16, text: "vocal after long instrumental" }
    ]);
    ext.buildCodeDOM();
    assert("LongGapCappedForInterlude", ext.compiledLines[0].endTime <= 6.0 && (ext.compiledLines[1].startTime - ext.compiledLines[0].endTime) >= 3.5, "compileLyrics must cap inferred endTime so mid-song interlude gap >= 3.5s, got endTime=" + ext.compiledLines[0].endTime);
    ext.syncWordCursor(9.0);
    assert("MidSongInterludeVisible", ext.interludeEl?.classList.contains("is-visible"), "Mid-song instrumental interlude countdown must become visible during gap");

    const origCosmosGet = Spicetify.CosmosAsync.get;
    Spicetify.CosmosAsync.get = async () => ({
      lyrics: {
        lines: [
          { startTimeMs: "1000", words: "Main lyric line" },
          { startTimeMs: "2000", words: "echo vocal", isBackground: true },
          { startTimeMs: "4000", words: "\u266A" },
          { startTimeMs: "12000", words: "Next main line" }
        ]
      }
    });
    const fetchedLines = await ext.fetchLyrics("track_bg_marker_test");
    assert("FetchSkipsInstrumentalMarkerAndDedupesBg", fetchedLines.length === 2 && fetchedLines[0].text === "Main lyric line" && fetchedLines[0].bgText === "echo vocal" && fetchedLines[0].endTime === 4.0, "fetchLyrics must attach isBackground to prev bgText without duplicating and use music note marker as end boundary, got=" + JSON.stringify(fetchedLines));

    Spicetify.CosmosAsync.get = async () => { throw new Error("network down"); };
    await ext.fetchLyrics("track_err_nocache");
    assert("ErrorFallbackNotCached", !ext.lyricsCache.has("track_err_nocache"), "Failed fetchLyrics fallback must not be permanently cached in lyricsCache");

    let resolveSlowA;
    Spicetify.CosmosAsync.get = (url) => {
      if (url.includes("trackSlowA")) {
        return new Promise((resolve) => { resolveSlowA = resolve; });
      }
      return Promise.resolve({ lyrics: { lines: [{ startTimeMs: "1000", words: "Fast Track B" }] } });
    };
    Spicetify.Player.data.item = { uri: "spotify:track:trackSlowA", name: "Slow A", metadata: { title: "Slow A", artist_name: "A" } };
    const pSlowA = ext.onTrackChange();
    Spicetify.Player.data.item = { uri: "spotify:track:trackFastB", name: "Fast B", metadata: { title: "Fast B", artist_name: "B" } };
    await ext.onTrackChange();
    resolveSlowA({ lyrics: { lines: [{ startTimeMs: "1000", words: "Stale Track A" }] } });
    await pSlowA;
    assert("StaleTrackChangeIgnored", ext.currentTrackId === "trackFastB" && ext.compiledLines[0]?.text === "Fast Track B", "Slow track A lyrics resolving after switching to track B must not overwrite track B");
    Spicetify.CosmosAsync.get = origCosmosGet;

    // Active word cleanup across line changes and gaps
    ext.compiledLines = ext.compileLyrics([
      { startTime: 0, text: "alpha" },
      { startTime: 3, text: "beta" }
    ]);
    ext.buildCodeDOM();
    ext.syncWordCursor(0.5);
    assert("Line0Token0Active", !!ext.cachedLineNodes[0].row.querySelector(".spicetify-code-token.active-word"), "Line 0 token 0 must be active");
    ext.syncWordCursor(3.5);
    assert("LineChangeClearsOldAndHighlightsNewToken0", !ext.cachedLineNodes[0].row.querySelector(".spicetify-code-token.active-word") && !!ext.cachedLineNodes[1].row.querySelector(".spicetify-code-token.active-word"), "Switching from line 0 tok 0 to line 1 tok 0 must clear old .active-word and highlight new token 0");
    ext.syncWordCursor(50.0);
    assert("NoActiveLineClearsActiveWord", !ext.cachedLineNodes[1].row.querySelector(".spicetify-code-token.active-word"), "When activeLineIdx === -1, old .active-word must be cleared");

    // Disable toggle pauses rAF and re-enable restores render loop
    const pEnableBtn = ext.pill.querySelector('button[data-act="toggle-enable"]');
    pEnableBtn.click();
    assert("PillDisableAppliesClassAndPausesRaf", ext.enabled === false && ext.root.classList.contains("is-disabled") && !ext.isRenderActive() && ext.rafId === null, "Clicking toggle-enable OFF must add .is-disabled and pause render loop");
    pEnableBtn.click();
    assert("PillReenableRestoresState", ext.enabled === true && !ext.root.classList.contains("is-disabled") && ext.isRenderActive() && !!ext.rafId, "Clicking toggle-enable ON must remove .is-disabled and resume render loop");

    // Fullscreen toggle handles null fullscreenElement cleanly
    ext.isFullscreen = true;
    ext.toggleFullscreen();
    assert("ToggleFullscreenNoCrashWhenNotNativeFs", ext.isFullscreen === false, "Exiting fullscreen when document.fullscreenElement is null must not throw");

    // Settings reset restores defaults and syncs controls
    ext.settings.rotX = 35;
    ext.settings.wordTrackingMode = "anticipate";
    ext.settings.idleMode = "screensaver";
    ext.settings.syntaxStyle = "pattern";
    ext.syncControlsUI();
    ext.settingsPanel.querySelector('button[data-act="reset-settings"]').click();
    const rotXSlider = ext.settingsPanel.querySelector('input[data-cfg="rotX"]');
    const stableModeActive = ext.settingsPanel.querySelector('[data-group="wordTrackingMode"] button[data-val="stable"]')?.classList.contains("is-active");
    const lockModeActive = ext.settingsPanel.querySelector('[data-group="idleMode"] button[data-val="lock"]')?.classList.contains("is-active");
    assert("ResetSettingsSyncsAllControls", rotXSlider?.value === "14" && stableModeActive && lockModeActive && ext.settings.syntaxStyle === "mixed", "Reset settings must sync rotX slider, wordTrackingMode, idleMode, and syntaxStyle");

    // CSS invariants: valid vars, color-mix, keyframes, RTL direction, unused selector removal, dock hiding
    const stText = document.getElementById("spicetify-ide-lyrics-styles")?.textContent || "";
    assert("CssInvariantsClean", stText.includes("@keyframes keybindPulse") && stText.includes("color-mix(in srgb, var(--tok-keyword) 27%, transparent)") && !stText.includes("var(--tok-keyword)44") && !stText.includes("var(--ide-comment") && !stText.includes("var(--ide-accent") && !stText.includes("var(--ide-font-stack") && !stText.includes("flex-direction: row-reverse") && !stText.includes("spicetify-cover-btn-icon"), "CSS must pass all variable, color-mix, keyframe, RTL, and dead-rule invariants");
    assert("DockHiddenWithShowcase", stText.includes("#spicetify-ide-visualizer-root.has-cover-showcase #spicetify-ide-player-dock"), "Player dock must stay hidden when cover showcase is active");

    // Focus toggle reset, zero-width canvas guard, scrubber cancel, key-repeat guard
    ext.audioState.bassPulse = 0;
    ext.settings.dynamicWordZoom = true;
    ext.currentCameraZoom = 1.3;
    ext.currentPanX = -60;
    ext.toggleFocusMode();
    assert("FocusOffResetsZoomAndPanImmediately", ext.currentCameraZoom === 1.0 && ext.currentPanX === 0 && /scale\(1(\.0+)?\)/.test(ext.codePlane.style.transform), "toggleFocusMode OFF must immediately reset zoom/pan and update transform, got=" + ext.codePlane.style.transform);
    ext.canvas.width = 0;
    let drawZeroThrew = false;
    try { ext.drawWaves(0); } catch (e) { drawZeroThrew = true; }
    assert("DrawWavesGuardsZeroWidth", !drawZeroThrew, "drawWaves must guard against canvas width === 0");
    ext.resizeCanvas();

    const spDockScrub = ext.playerDock.querySelector('[data-dock="scrubber"]');
    ext.isScrubbing = true;
    spDockScrub.dispatchEvent(new Event("pointercancel", { bubbles: true }));
    assert("ScrubberPointerCancelClears", ext.isScrubbing === false, "pointercancel on scrubber must clear isScrubbing");
    ext.activateLockOrScreensaver(true);
    window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyS", key: "s", ctrlKey: true, altKey: true, repeat: true, bubbles: true }));
    assert("KeyRepeatDoesNotUnlock", ext.isLockActive === true, "Key repeat must not unlock lock screen");
    ext.deactivateLockOrScreensaver();

    let spRemovedCount = 0;
    Spicetify.Player.removeEventListener = () => { spRemovedCount++; };

    // Edit Studio & Immersion
    const spVignette = document.getElementById("spicetify-ide-vignette");
    const spGuide = document.getElementById("spicetify-ide-frame-guide");
    const spCleanPillBtn = ext.pill.querySelector('button[data-act="toggle-clean-feed"]');
    assert("EditStudioDomExists", !!(spVignette && spGuide && spCleanPillBtn), "Vignette, frame guide, and Clean pill button must exist");
    assert("EditStudioCinematicDefaultOn", ext.settings.cinematicFx === true && ext.root.classList.contains("is-cinematic-fx"), "cinematicFx must default true and set .is-cinematic-fx on desktop ambient");

    const spChildrenBefore = ext.root.childElementCount;
    ext.audioState.bassPulse = 0.7;
    ext.drawWaves(0.5, 0.016);
    assert("EditStudioMotesZeroExtraDom", Array.isArray(ext._ambientMotes) && ext._ambientMotes.length > 0 && ext.root.childElementCount === spChildrenBefore, "Ambient motes must initialize and draw on canvas with zero extra DOM nodes");

    // Clean Feed: E key, Esc priority over Fullscreen, chrome hiding, non-persistence
    ext.isFullscreen = true;
    ext.root.classList.add("is-fullscreen");
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "e", code: "KeyE", bubbles: true }));
    assert("EditStudioCleanFeedHotkeyEOn", ext.settings.cleanFeed === true && ext.root.classList.contains("is-clean-feed"), "Pressing E must enable cleanFeed on root");
    assert("EditStudioCleanFeedHidesChrome", window.getComputedStyle(ext.pill).display === "none" && window.getComputedStyle(ext.coverShowcase).display === "none" && window.getComputedStyle(ext.playerDock).display === "none" && window.getComputedStyle(ext.progressHairlineEl).display === "none" && window.getComputedStyle(ext.interludeEl).display === "none" && window.getComputedStyle(ext.syncHudEl).display === "none", "Clean Feed must hide pill, cover showcase, dock, hairline, interlude, and sync HUD");
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", bubbles: true }));
    assert("EditStudioEscExitsCleanFeedBeforeFullscreen", ext.settings.cleanFeed === false && !ext.root.classList.contains("is-clean-feed") && ext.isFullscreen === true, "First Escape must exit Clean Feed while keeping Fullscreen active");
    ext.isFullscreen = false;
    ext.root.classList.remove("is-fullscreen");

    spCleanPillBtn.click();
    assert("EditStudioCleanPillClickOn", ext.settings.cleanFeed === true && ext.root.classList.contains("is-clean-feed"), "Clicking Clean pill button must enable cleanFeed");
    const savedSpSettings = JSON.parse(localStorage.getItem("spicetify_ide_lyrics_settings") || "{}");
    localStorage.setItem("spicetify_ide_lyrics_settings", JSON.stringify({ ...savedSpSettings, cleanFeed: true }));
    const freshSpEngine = new ext.constructor();
    assert("EditStudioCleanFeedNotPersisted", freshSpEngine.settings.cleanFeed === false && savedSpSettings.cleanFeed === undefined, "cleanFeed must be session-only and forced false on fresh launch");
    localStorage.setItem("spicetify_ide_lyrics_settings", JSON.stringify(savedSpSettings));
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "e", code: "KeyE", bubbles: true }));
    assert("EditStudioCleanFeedHotkeyEOff", ext.settings.cleanFeed === false && window.getComputedStyle(ext.pill).display !== "none", "Pressing E again must disable cleanFeed and restore pill");

    // Backdrop & Chroma Key presets
    const clickSpBackdrop = (m) => ext.settingsPanel.querySelector(`[data-group="backdropMode"] button[data-val="${m}"]`)?.click();
    clickSpBackdrop("vignette");
    assert("EditStudioBackdropVignette", ext.root.getAttribute("data-backdrop") === "vignette" && !ext.root.classList.contains("is-solid-backdrop") && ext.root.classList.contains("is-cinematic-fx"), "Vignette backdrop must keep cinematic FX active");
    clickSpBackdrop("black");
    assert("EditStudioBackdropBlack", ext.root.getAttribute("data-backdrop") === "black" && ext.root.classList.contains("is-solid-backdrop") && window.getComputedStyle(ext.root).backgroundColor === "rgb(0, 0, 0)" && window.getComputedStyle(ext.canvas).display === "none" && window.getComputedStyle(spVignette).display === "none" && !ext.root.classList.contains("is-cinematic-fx"), "Black backdrop must set #000000, hide canvas & vignette, and disable cinematic FX");
    clickSpBackdrop("green");
    assert("EditStudioBackdropGreen", ext.root.getAttribute("data-backdrop") === "green" && window.getComputedStyle(ext.root).backgroundColor === "rgb(0, 255, 0)", "Green backdrop must set #00ff00");
    clickSpBackdrop("blue");
    const spStoredBlue = JSON.parse(localStorage.getItem("spicetify_ide_lyrics_settings") || "{}");
    assert("EditStudioBackdropBluePersisted", ext.root.getAttribute("data-backdrop") === "blue" && window.getComputedStyle(ext.root).backgroundColor === "rgb(0, 0, 255)" && spStoredBlue.backdropMode === "blue", "Blue backdrop must set #0000ff and persist");
    clickSpBackdrop("ambient");
    assert("EditStudioBackdropAmbientRestored", ext.root.getAttribute("data-backdrop") === "ambient" && !ext.root.classList.contains("is-solid-backdrop") && ext.root.classList.contains("is-cinematic-fx"), "Ambient backdrop must restore cinematic FX");

    // Frame Ratio & safe frame guide
    const spDefaultPlaneW = ext.codePlane.getBoundingClientRect().width;
    const clickSpRatio = (r) => ext.settingsPanel.querySelector(`[data-group="frameRatio"] button[data-val="${r}"]`)?.click();
    clickSpRatio("9:16");
    const sp916PlaneW = ext.codePlane.getBoundingClientRect().width;
    assert("EditStudioFrame916ClampsAndShowsGuide", ext.root.classList.contains("has-frame-ratio") && ext.root.getAttribute("data-frame-ratio") === "9:16" && sp916PlaneW < spDefaultPlaneW && window.getComputedStyle(spGuide).display === "block" && spGuide.textContent.includes("9:16 SAFE FRAME"), "9:16 must clamp codePlane narrower (" + sp916PlaneW.toFixed(0) + " vs " + spDefaultPlaneW.toFixed(0) + ") and show safe frame guide");
    ext.settingsPanel.querySelector('[data-group="showFrameGuide"] button[data-val="false"]')?.click();
    assert("EditStudioShowFrameGuideOff", ext.settings.showFrameGuide === false && window.getComputedStyle(spGuide).display === "none" && ext.codePlane.getBoundingClientRect().width < spDefaultPlaneW, "showFrameGuide OFF must hide guide while keeping 9:16 clamping");
    ext.settingsPanel.querySelector('[data-group="showFrameGuide"] button[data-val="true"]')?.click();
    ext.setCleanFeed(true);
    assert("EditStudioCleanFeedHidesGuideKeepsClamp", window.getComputedStyle(spGuide).display === "none" && ext.codePlane.getBoundingClientRect().width < spDefaultPlaneW, "Clean Feed must hide guide while keeping 9:16 clamping");
    ext.setCleanFeed(false);
    ext.settingsPanel.querySelector('[data-group="textDirection"] button[data-val="rtl"]')?.click();
    ext.settingsPanel.querySelector('[data-group="activeLineOnly"] button[data-val="true"]')?.click();
    assert("EditStudioFrameRtlAndActiveLineCompat", ext.isRtlSong === true && ext.codePlane.classList.contains("is-rtl") && ext.root.classList.contains("is-active-line-only") && ext.root.classList.contains("has-frame-ratio"), "9:16 framing must remain compatible with RTL and activeLineOnly");
    ext.settingsPanel.querySelector('[data-group="activeLineOnly"] button[data-val="false"]')?.click();
    ext.settingsPanel.querySelector('[data-group="textDirection"] button[data-val="auto"]')?.click();
    clickSpRatio("16:9");
    assert("EditStudioFrame169", ext.root.getAttribute("data-frame-ratio") === "16:9", "16:9 ratio must apply");
    clickSpRatio("1:1");
    assert("EditStudioFrame11", ext.root.getAttribute("data-frame-ratio") === "1:1", "1:1 ratio must apply");
    clickSpRatio("off");
    assert("EditStudioFrameOff", !ext.root.classList.contains("has-frame-ratio") && window.getComputedStyle(spGuide).display === "none", "Off ratio must remove .has-frame-ratio and hide guide");

    // Cinematic FX toggle
    ext.settingsPanel.querySelector('[data-group="cinematicFx"] button[data-val="false"]')?.click();
    assert("EditStudioCinematicToggleOff", ext.settings.cinematicFx === false && !ext.root.classList.contains("is-cinematic-fx"), "cinematicFx OFF must remove .is-cinematic-fx");
    ext.settingsPanel.querySelector('[data-group="cinematicFx"] button[data-val="true"]')?.click();
    assert("EditStudioCinematicToggleOn", ext.settings.cinematicFx === true && ext.root.classList.contains("is-cinematic-fx"), "cinematicFx ON must restore .is-cinematic-fx");

    // Depth-of-Field cascade, Live Typewriter, Showcase Glow, and Presets
    ext.showVisualizer();
    ext.settings.syncOffsetMs = 0;
    ext.settings.textDirection = "ltr";
    ext.settings.activeLineOnly = false;
    ext.settings.backdropMode = "ambient";
    ext.applyEditStudioState();
    ext.syncControlsUI();

    ext.compiledLines = ext.compileLyrics([
      { startTime: 0, text: "line zero alpha beta" },
      { startTime: 4, text: "line one gamma delta" },
      { startTime: 8, text: "first middle last" },
      { startTime: 12, text: "line three epsilon" },
      { startTime: 16, text: "line four zeta" },
      { startTime: 20, text: "line five eta" }
    ]);
    ext.buildCodeDOM();
    ext.syncWordCursor(9.5);
    const dofRows = ext.cachedLineNodes.map((n) => n.row);
    assert("DofActiveLineIndex", ext.activeLineIndex === 2 && dofRows[2].classList.contains("is-active-line") && !dofRows[2].classList.contains("is-near-1") && !dofRows[2].classList.contains("is-near-2"), "Line 2 must be active without near classes");
    assert("DofNear1Classes", dofRows[1].classList.contains("is-near-1") && dofRows[3].classList.contains("is-near-1") && !dofRows[1].classList.contains("is-near-2"), "Lines at distance 1 must receive .is-near-1");
    assert("DofNear2Classes", dofRows[0].classList.contains("is-near-2") && dofRows[4].classList.contains("is-near-2") && !dofRows[0].classList.contains("is-near-1"), "Lines at distance 2 must receive .is-near-2");
    assert("DofFarLineNoNearClasses", !dofRows[5].classList.contains("is-near-1") && !dofRows[5].classList.contains("is-near-2"), "Lines at distance >= 3 must not receive near classes");
    const l2Tokens = dofRows[2].querySelectorAll(".spicetify-code-token");
    assert("HighlightSungVsUpcomingContrast", l2Tokens[0].classList.contains("is-sung") && l2Tokens[1].classList.contains("active-word") && l2Tokens[2].classList.contains("is-upcoming"), "Highlight mode must mark past words .is-sung, current .active-word, and future .is-upcoming");

    ext.settingsPanel.querySelector('[data-group="activeLineOnly"] button[data-val="true"]')?.click();
    assert("DofRespectsActiveLineOnly", window.getComputedStyle(dofRows[1]).visibility === "hidden" && window.getComputedStyle(dofRows[1]).opacity === "0", "Active Line Only must hide .is-near-1 neighboring lines");
    ext.settingsPanel.querySelector('[data-group="activeLineOnly"] button[data-val="false"]')?.click();
    clickSpBackdrop("green");
    assert("DofRespectsChromaBackdrop", window.getComputedStyle(dofRows[1]).filter === "none", "Green chroma backdrop must keep .is-near-1 blur disabled (filter: none)");
    clickSpBackdrop("ambient");

    // Live Typewriter Mode
    assert("TypewriterDefaultHighlight", ext.settings.lyricRevealMode === "highlight" && !ext.codePlane.classList.contains("is-typewriter"), "lyricRevealMode must default to highlight");
    const revealHlBtn = ext.settingsPanel.querySelector('[data-group="lyricRevealMode"] button[data-val="highlight"]');
    const revealTwBtn = ext.settingsPanel.querySelector('[data-group="lyricRevealMode"] button[data-val="typewriter"]');
    assert("TypewriterToggleButtonsExist", !!revealHlBtn && !!revealTwBtn, "Highlight | Typewriter toggle buttons must exist in Settings");
    revealTwBtn.click();
    const savedTwJson = localStorage.getItem("spicetify_ide_lyrics_settings") || "";
    const freshTwEngine = new ext.constructor();
    assert("TypewriterEnabledAndPersisted", ext.settings.lyricRevealMode === "typewriter" && ext.codePlane.classList.contains("is-typewriter") && savedTwJson.includes('"lyricRevealMode":"typewriter"') && freshTwEngine.settings.lyricRevealMode === "typewriter", "Clicking Typewriter must enable .is-typewriter and persist to localStorage");

    ext.compiledLines = ext.compileLyrics([
      { startTime: 0, text: "previous line done" },
      { startTime: 4, text: "supercalifragilistic nextword" },
      { startTime: 8, text: "upcoming future line" }
    ]);
    ext.buildCodeDOM();
    Spicetify.Player.isPlaying = function() { return true; };
    ext.syncWordCursor(4.35);
    const twRow0 = ext.cachedLineNodes[0].row;
    const twRow1 = ext.cachedLineNodes[1].row;
    const twRow2 = ext.cachedLineNodes[2].row;
    const twTok0 = twRow1.querySelectorAll(".spicetify-code-token")[0];
    const twTok1 = twRow1.querySelectorAll(".spicetify-code-token")[1];
    const twCaret = twRow1.querySelector(".spicetify-tw-caret");
    const earlyPct = parseFloat(twTok0.style.getPropertyValue("--type-pct")) || 0;
    const earlyCaretTf = twCaret?.style.transform || "";
    const earlyCaretX = parseFloat((earlyCaretTf.match(/translate3d\(([-\d.]+)px/) || [])[1] || "0");
    assert("TypewriterLtrTypingAndHiding", !twRow0.classList.contains("is-future-line") && twRow2.classList.contains("is-future-line") && twTok0.classList.contains("is-typing") && earlyPct > 0 && earlyPct < 100 && twTok1.classList.contains("is-untyped") && window.getComputedStyle(twTok0).clipPath.includes("inset("), "Typewriter LTR must clip active word via inset(), hide untyped words & future lines, got pct=" + earlyPct + " clip=" + window.getComputedStyle(twTok0).clipPath);
    assert("TypewriterCaretSolidWhileSinging", !!twCaret && twCaret.classList.contains("is-visible") && twCaret.classList.contains("is-typing-solid"), "Typewriter caret must be visible and solid while actively singing");

    ext.syncWordCursor(5.5);
    const latePct = parseFloat(twTok0.style.getPropertyValue("--type-pct")) || 0;
    const lateCaretX = parseFloat(((twCaret?.style.transform || "").match(/translate3d\(([-\d.]+)px/) || [])[1] || "0");
    assert("TypewriterLtrProgressesAndCaretGlides", latePct > earlyPct && lateCaretX > earlyCaretX, "Typewriter --type-pct and caret X must advance LTR: pct " + earlyPct + "->" + latePct + ", x " + earlyCaretX + "->" + lateCaretX);

    Spicetify.Player.isPlaying = function() { return false; };
    ext.syncWordCursor(5.5);
    assert("TypewriterCaretBlinksOnPause", twCaret.classList.contains("is-visible") && !twCaret.classList.contains("is-typing-solid"), "Typewriter caret must stay visible and blink when paused");
    Spicetify.Player.isPlaying = function() { return true; };

    // RTL Typewriter clip-path and leftward caret glide
    ext.settings.textDirection = "rtl";
    ext.compiledLines = ext.compileLyrics([
      { startTime: 0, text: "سلام دنیا امروز" },
      { startTime: 4, text: "شب بخیر" }
    ]);
    ext.buildCodeDOM();
    ext.syncWordCursor(0.25);
    const rtlRow0 = ext.cachedLineNodes[0].row;
    const rtlTok0 = rtlRow0.querySelectorAll(".spicetify-code-token")[0];
    const rtlCaret = rtlRow0.querySelector(".spicetify-tw-caret");
    const rtlEarlyX = parseFloat(((rtlCaret?.style.transform || "").match(/translate3d\(([-\d.]+)px/) || [])[1] || "0");
    ext.syncWordCursor(0.95);
    const rtlLateX = parseFloat(((rtlCaret?.style.transform || "").match(/translate3d\(([-\d.]+)px/) || [])[1] || "0");
    assert("TypewriterRtlClipAndCaretGlide", rtlRow0.classList.contains("is-rtl") && rtlTok0.classList.contains("is-typing") && stText.includes(".is-rtl .spicetify-code-token.is-typing") && stText.includes("clip-path: inset(0 0 0 calc(100% - var(--type-pct, 100%)))") && rtlLateX <= rtlEarlyX, "RTL Typewriter must use left-inset clip-path and glide caret right-to-left: " + rtlEarlyX + " -> " + rtlLateX);

    ext.settings.textDirection = "ltr";
    revealHlBtn.click();
    assert("TypewriterBackToHighlightCleansState", ext.settings.lyricRevealMode === "highlight" && !ext.codePlane.classList.contains("is-typewriter") && !rtlCaret.classList.contains("is-visible") && !rtlTok0.classList.contains("is-typing") && !!rtlRow0.querySelector(".spicetify-code-token.active-word"), "Switching back to Highlight must hide caret, clear typing classes, and restore .active-word");

    // Album Cover Showcase theme-reactive ambient glow
    if (!ext.showCoverShowcase) ext.toggleCoverShowcase();
    ext.resizeCanvas();
    const scGlowShadow = window.getComputedStyle(ext.coverShowcase).boxShadow || "";
    assert("CoverShowcaseAmbientGlowThemeReactive", stText.includes("#spicetify-ide-cover-showcase::before") && !stText.includes("0 0 42px rgba(255, 79, 168, 0.22)") && scGlowShadow !== "none" && scGlowShadow.length > 0, "Cover Showcase must render a theme-reactive ambient glow without hardcoded pink shadow, got=" + scGlowShadow);
    clickSpBackdrop("black");
    assert("CoverShowcaseGlowDisabledOnSolidBackdrop", window.getComputedStyle(ext.coverShowcase).boxShadow === "none", "Solid backdrop must disable Cover Showcase outer glow");
    clickSpBackdrop("ambient");

    // Settings Preset export/import, validation, and clamping
    const copyPresetBtn = ext.settingsPanel.querySelector('button[data-act="copy-preset"]');
    const importPresetBtn = ext.settingsPanel.querySelector('button[data-act="import-preset"]');
    const presetImportBox = ext.settingsPanel.querySelector('[data-preset-import-box]');
    const presetInput = ext.settingsPanel.querySelector('[data-preset-input]');
    const applyPresetBtn = ext.settingsPanel.querySelector('button[data-act="apply-preset-import"]');
    const presetFeedback = ext.settingsPanel.querySelector('[data-preset-feedback]');
    assert("PresetButtonsExist", !!(copyPresetBtn && importPresetBtn && presetImportBox && presetInput && applyPresetBtn && presetFeedback), "Copy Preset, Import Preset, textarea, apply button, and feedback element must exist");

    const exportedStr = ext.exportSettingsPreset();
    const exportedObj = JSON.parse(exportedStr);
    assert("PresetExportValidSchema", exportedObj.format === "ide-lyrics-preset" && exportedObj.version === 1 && typeof exportedObj.settings === "object" && exportedObj.settings.cleanFeed === undefined && exportedObj.settings.lyricRevealMode === "highlight", "exportSettingsPreset must emit schema v1 JSON without session-only cleanFeed");

    copyPresetBtn.click();
    await new Promise((r) => setTimeout(r, 40));
    assert("PresetCopyButtonFeedback", (presetFeedback.textContent || "").length > 0 && presetFeedback.classList.contains("is-ok") && !presetFeedback.classList.contains("is-err"), "Clicking Copy Preset must show non-error feedback, got=" + presetFeedback.textContent);

    presetImportBox.classList.remove("is-open");
    importPresetBtn.click();
    assert("PresetImportBoxOpens", presetImportBox.classList.contains("is-open"), "Clicking Import Preset must open the JSON import box");
    presetInput.value = JSON.stringify({
      format: "ide-lyrics-preset",
      version: 1,
      settings: {
        themePreset: "dracula",
        lyricRevealMode: "typewriter",
        fontSize: 48,
        rotX: 22,
        backdropMode: "vignette",
        cleanFeed: true,
        customBgUrl: "javascript:alert(1)"
      }
    });
    applyPresetBtn.click();
    const storedAfterImport = JSON.parse(localStorage.getItem("spicetify_ide_lyrics_settings") || "{}");
    assert("PresetImportValidAppliesAndPersists", ext.settings.themePreset === "dracula" && ext.settings.matchSongTheme === false && ext.settings.lyricRevealMode === "typewriter" && ext.settings.fontSize === 48 && ext.settings.rotX === 22 && ext.settings.backdropMode === "vignette" && ext.settings.cleanFeed === false && ext.settings.customBgUrl !== "javascript:alert(1)" && storedAfterImport.themePreset === "dracula" && storedAfterImport.lyricRevealMode === "typewriter" && presetFeedback.classList.contains("is-ok") && !presetImportBox.classList.contains("is-open"), "Applying a valid preset must update settings, reject unsafe fields, persist, show .is-ok feedback, and close box");

    const badJsonRes = ext.importSettingsPreset("{invalid json");
    assert("PresetRejectsMalformedJson", badJsonRes.ok === false && presetFeedback.classList.contains("is-err") && ext.settings.themePreset === "dracula", "Malformed JSON must be rejected without mutating existing settings");
    const badArrayRes = ext.importSettingsPreset("[1,2,3]");
    assert("PresetRejectsNonObject", badArrayRes.ok === false && ext.settings.fontSize === 48, "Array JSON must be rejected cleanly");
    const badEmptyRes = ext.importSettingsPreset('{"unknownField":"nope"}');
    assert("PresetRejectsNoValidKeys", badEmptyRes.ok === false && ext.settings.fontSize === 48, "JSON with zero recognized valid settings must be rejected");
    const clampRes = ext.importSettingsPreset('{"fontSize":999,"rotX":-999,"lyricRevealMode":"highlight"}');
    assert("PresetClampsOutOfRangeValues", clampRes.ok === true && ext.settings.fontSize === 64 && ext.settings.rotX === -30 && ext.settings.lyricRevealMode === "highlight", "Import must clamp numeric settings to valid bounds");

    // Contrast glow, monochrome fallback, and legacy album glow migration
    const spGrayCanvas = document.createElement("canvas");
    spGrayCanvas.width = 8;
    spGrayCanvas.height = 8;
    const spGrayCtx = spGrayCanvas.getContext("2d");
    spGrayCtx.fillStyle = "#808080";
    spGrayCtx.fillRect(0, 0, 8, 8);
    ext.settings.neonColorMode = "contrast";
    ext.extractAndApplyArtworkUrl(spGrayCanvas.toDataURL("image/png"));
    await new Promise((r) => setTimeout(r, 80));
    const spContrastHex = document.documentElement.style.getPropertyValue("--neon-glow").trim();
    const spCM = /^#?([0-9a-f]{6})$/i.exec(spContrastHex);
    const spCR = spCM ? parseInt(spCM[1].slice(0, 2), 16) : 0;
    const spCG = spCM ? parseInt(spCM[1].slice(2, 4), 16) : 0;
    const spCB = spCM ? parseInt(spCM[1].slice(4, 6), 16) : 0;
    ext.settings.neonBorder = "vibrant";
    ext.settings.neonBorderStyle = "orbit";
    ext.applyEditStudioState();
    const albumMigrationRes = ext.importSettingsPreset(JSON.stringify({ neonColorMode: "album" }));
    assert("ContrastGlowAndLegacyAlbumMigration", Boolean(spCM) && (Math.max(spCR, spCG, spCB) - Math.min(spCR, spCG, spCB)) > 40 && albumMigrationRes.ok === true && ext.settings.neonColorMode === "contrast" && ext.root.getAttribute("data-neon-style") === "orbit", "Contrast glow must stay vibrant (not gray) and migrate legacy 'album' -> 'contrast', got=" + spContrastHex);

    // Kinetic 3D phrase chunking, token highlights, speed/mode, and keyframe blur guard
    ext.compiledLines = ext.compileLyrics([
      { startTime: 0, text: "now I wanna feel that kinetic pole" },
      { startTime: 15, text: "long interlude waiting line" }
    ]);
    ext.buildCodeDOM();
    ext.lastArtworkTrackUrl = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
    ext.setStageLayout("kinetic");
    ext.syncWordCursor(0.5);
    const kineticChunk0Text = ext.root.querySelector('.spicetify-kinetic-word[data-depth="0"]')?.textContent || "";
    const kineticToks0 = Array.from(ext.root.querySelectorAll('.spicetify-kinetic-word[data-depth="0"] .spicetify-kinetic-tok'));
    ext.syncWordCursor(3.0);
    const spKineticWords = Array.from(ext.root.querySelectorAll(".spicetify-kinetic-word"));
    const spKineticSides = spKineticWords.map((el) => el.getAttribute("data-side"));
    const kineticChunk1Text = spKineticWords[0]?.textContent || "";
    assert("Kinetic3DWordFlyAlternatesSides", ext.root.classList.contains("is-kinetic-mode") && ext.root.classList.contains("has-artwork-bg") && spKineticWords.length >= 2 && spKineticWords[0].getAttribute("data-depth") === "0" && spKineticSides.includes("left") && spKineticSides.includes("right"), "Kinetic 3D must alternate left/right data-side and auto-activate has-artwork-bg");
    assert("KineticPhraseChunksAndInnerTokens", kineticChunk0Text === "now I wanna feel" && kineticChunk1Text === "that kinetic pole" && kineticToks0.length === 4 && kineticToks0.some((el) => el.classList.contains("is-active")), "Kinetic phrase chunking must produce 'now I wanna feel' + 'that kinetic pole' with inner .spicetify-kinetic-tok highlights, got='" + kineticChunk0Text + "' / '" + kineticChunk1Text + "'");

    ext.settingsPanel.querySelector('[data-group="kineticMode"] button[data-val="line"]')?.click();
    const lineChunks = ext.buildKineticChunks(ext.compiledLines[0], "line");
    const wordMigrationRes = ext.importSettingsPreset(JSON.stringify({ kineticMode: "word" }));
    ext.settingsPanel.querySelector('[data-group="kineticMode"] button[data-val="phrase"]')?.click();
    ext.settingsPanel.querySelector('[data-group="kineticSpeed"] button[data-val="chill"]')?.click();
    const punchInBlock = extractCssBlock(stText, "@keyframes spicetifyKineticPunchIn");
    const cornersBlock = extractCssBlock(stText, "@keyframes spicetifyNeonCorners");
    assert("KineticModeSpeedAndNoBlurAnim", lineChunks.length === 1 && wordMigrationRes.ok === true && ext.settings.kineticMode === "phrase" && ext.root.getAttribute("data-kinetic-speed") === "chill" && punchInBlock.length > 0 && !punchInBlock.includes("blur(") && cornersBlock.length > 0 && !cornersBlock.includes("blur("), "Kinetic mode/speed must support Phrase/Line, migrate legacy 'word'->'phrase', and avoid animated filter:blur");
    ext.settingsPanel.querySelector('[data-group="kineticSpeed"] button[data-val="normal"]')?.click();

    ext.setStageLayout("immersive");
    assert("ImmersiveLayoutClearsKineticNodes", ext.root.classList.contains("is-immersive-mode") && !ext.root.classList.contains("is-kinetic-mode") && ext.root.querySelectorAll(".spicetify-kinetic-word").length === 0, "Immersive layout must set .is-immersive-mode and clear stale kinetic nodes");
    ext.setStageLayout("classic");

    // Stage, vibe, theme, and playback hotkeys
    window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyI", key: "i", bubbles: true }));
    assert("HotkeyITogglesImmersive", ext.settings.stageLayout === "immersive", "KeyI must toggle Immersive Album mode");
    window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyG", key: "g", bubbles: true }));
    assert("HotkeyGTogglesKinetic", ext.settings.stageLayout === "kinetic", "KeyG must toggle Kinetic 3D stage");
    ext.setStageLayout("classic");

    window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyG", key: "G", shiftKey: true, bubbles: true }));
    assert("ShiftGCyclesClassicToImmersive", ext.settings.stageLayout === "immersive", "Shift+G must cycle stage classic -> immersive");
    window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyG", key: "G", shiftKey: true, bubbles: true }));
    assert("ShiftGCyclesImmersiveToKinetic", ext.settings.stageLayout === "kinetic", "Shift+G must cycle stage immersive -> kinetic");
    ext.setStageLayout("classic");

    window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyV", key: "v", bubbles: true }));
    assert("HotkeyVCyclesVibeAndShowsHud", ext.settings.themePreset === "cyberpunk" && ext.syncHudEl.classList.contains("is-visible") && (ext.syncHudEl.textContent || "").includes("Vibe:"), "V must cycle Vibe preset and show HUD toast");
    const themeBeforeT = ext.settings.themePreset;
    window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyT", key: "t", bubbles: true }));
    assert("HotkeyTCyclesThemeAndShowsHud", ext.settings.themePreset !== themeBeforeT && (ext.syncHudEl.textContent || "").includes("Theme:"), "T must cycle curated theme and show HUD toast");

    let spPlayToggled = 0;
    const origSpTogglePlay = Spicetify.Player.togglePlay;
    Spicetify.Player.togglePlay = () => { spPlayToggled++; };
    window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyK", key: "k", bubbles: true }));
    assert("KeyKRemainsPlayPause", spPlayToggled === 1, "Plain KeyK must remain Play/Pause");
    Spicetify.Player.togglePlay = origSpTogglePlay;

    // Command Palette (Ctrl+K) and unified HUD toast
    assert("CommandPaletteCreatedInInit", !!ext.commandPaletteEl && ext.root.contains(ext.commandPaletteEl), "Command Palette must be created in init()");
    window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyK", key: "k", ctrlKey: true, bubbles: true }));
    assert("CtrlKOpensCommandPalette", ext.commandPaletteOpen === true && ext.commandPaletteEl.classList.contains("is-open"), "Ctrl+K must open Command Palette");
    const cpInput = ext.commandPaletteEl.querySelector("[data-cp-input]");
    cpInput.value = "Tokyo";
    cpInput.dispatchEvent(new Event("input", { bubbles: true }));
    assert("CommandPaletteFiltersCommands", ext.commandPaletteEl.querySelectorAll(".spicetify-cp-item").length >= 1 && (ext.commandPaletteEl.querySelector(".spicetify-cp-label")?.textContent || "").includes("Tokyo"), "Command Palette search must filter commands");
    window.dispatchEvent(new KeyboardEvent("keydown", { code: "Escape", key: "Escape", bubbles: true }));
    assert("EscClosesCommandPalette", ext.commandPaletteOpen === false && !ext.commandPaletteEl.classList.contains("is-open"), "Escape must close Command Palette");
    ext.showHudToast("Unified Toast OK", 800);
    assert("ShowHudToastDisplaysMessage", ext.syncHudEl.classList.contains("is-visible") && ext.syncHudEl.textContent === "Unified Toast OK", "showHudToast must display message on syncHudEl");

    // Settings search, glow subcontrol collapse, swatches/glyphs, lockscreen enhancements, lyrics status
    const spSearch = ext.settingsPanel.querySelector("[data-settings-search]");
    const spCats = ext.settingsPanel.querySelectorAll(".spicetify-cat-pill");
    assert("SettingsSearchAndPillsExist", !!spSearch && spCats.length >= 5, "Settings search input and category pills must exist");
    spSearch.value = "Sync Offset";
    spSearch.dispatchEvent(new Event("input", { bubbles: true }));
    const visibleSecs = Array.from(ext.settingsPanel.querySelectorAll(".spicetify-settings-section")).filter((s) => s.style.display !== "none");
    assert("SettingsSearchFiltersSections", visibleSecs.length === 1, "Settings search must narrow visible sections to matching Sync section, got=" + visibleSecs.length);
    spSearch.value = "";
    spSearch.dispatchEvent(new Event("input", { bubbles: true }));

    ext.settingsPanel.querySelector('[data-group="neonBorder"] button[data-val="off"]')?.click();
    assert("GlowSubcontrolsCollapseWhenOff", ext.settingsPanel.querySelector('[data-row-setting="neonBorderStyle"]')?.classList.contains("is-collapsed") && ext.settingsPanel.querySelector('[data-row-setting="neonColorMode"]')?.classList.contains("is-collapsed"), "Glow Style and Glow Color rows must collapse when neonBorder === off");
    assert("GlowGlyphsAndSwatchesExist", ext.settingsPanel.querySelectorAll(".spicetify-neon-style-glyph").length === 8 && ext.settingsPanel.querySelectorAll(".spicetify-neon-color-swatch").length === 2, "8 glow style glyphs and 2 glow color swatches (Contrast/Theme) must exist");
    assert("ObsoleteControlsRemovedFromUI", !ext.settingsPanel.querySelector('[data-group="neonColorMode"] [data-val="album"]') && !ext.settingsPanel.querySelector('[data-group="kineticMode"] [data-val="word"]') && !ext.settingsPanel.querySelector('[data-group="showHudToasts"]') && !ext.settingsPanel.querySelector('[data-group="adaptiveScrim"]') && !ext.settingsPanel.querySelector('[data-group="energyEmphasis"]'), "Obsolete Album glow, Word kinetic, and redundant toggle rows must be removed from Settings UI");
    assert("LockscreenEnhancementsExist", !!ext.lockOverlay.querySelector("#spicetify-lock-art-fallback") && !!ext.lockOverlay.querySelector("#spicetify-lock-progress-fill") && ext.lockOverlay.querySelectorAll(".spicetify-kbd").length >= 3, "Lockscreen must include SVG fallback, progress bar, and keycap hints");
    ext.setLyricsStatus("// fetching synced lyrics...", 0);
    assert("LyricsStatusIndicatorTogglesVisible", !!ext.noLyricsBannerEl && ext.noLyricsBannerEl.classList.contains("is-visible") && ext.noLyricsBannerEl.textContent.includes("fetching"), "Lyrics status indicator must toggle visible");
    ext.setLyricsStatus("", 0);

    // 16-entry LRU artwork palette cache hit without extra Image decode
    const lruUrl = spGrayCanvas.toDataURL("image/png");
    let imgCreateCount = 0;
    const OrigImage = window.Image;
    window.Image = function() { imgCreateCount++; return new OrigImage(); };
    ext._artworkPaletteCache.clear();
    ext.extractAndApplyArtworkUrl(lruUrl);
    await new Promise((r) => setTimeout(r, 80));
    ext.settings.neonColorMode = "contrast";
    ext.extractAndApplyArtworkUrl(lruUrl);
    window.Image = OrigImage;
    assert("LruArtworkCacheHitAvoidsRedecode", imgCreateCount === 1 && ext._artworkPaletteCache.has(lruUrl), "Second extractAndApplyArtworkUrl for same URL must hit LRU cache with zero extra Image decodes, imgCreateCount=" + imgCreateCount);

    // Zero DOM additions in drawWaves() across backdrops & low-spec blur guard
    const domCountBeforeWaves = ext.root.childElementCount;
    ["ambient", "simple", "artwork", "black"].forEach((bd) => {
      ext.settings.backdropMode = bd;
      ext.drawWaves(0.5, 0.016);
    });
    assert("DrawWavesZeroDomAdditions", ext.root.childElementCount === domCountBeforeWaves, "drawWaves must add zero DOM children across all backdrops");
    ext.settings.backdropMode = "ambient";
    ext.settings.lowSpecMode = true;
    ext.applyEditStudioState();
    assert("LowSpecBlurGuardApplies", ext.root.classList.contains("is-low-spec") && stText.includes("#spicetify-ide-visualizer-root.is-low-spec"), "lowSpecMode must add .is-low-spec and apply CSS blur guard");
    ext.settings.lowSpecMode = false;
    ext.applyEditStudioState();

    // Vibe preset "kinetic-neon", preset round-trip, wave styles, and interlude thresholds
    assert("KineticNeonVibePresetApplies", ext.applyVibePreset("kinetic-neon") === true && ext.settings.stageLayout === "kinetic" && ext.settings.neonBorder === "vibrant" && ext.settings.themePreset === "synthwave" && ext.settings.waveStyle === "halo" && ext.settings.backdropMode === "artwork" && ext.root.getAttribute("data-neon-border") === "vibrant", "kinetic-neon preset must apply Kinetic 3D, vibrant neon border, synthwave, halo waves & artwork backdrop");
    const exportedSnapshot = ext.exportSettingsPreset();
    ext.importSettingsPreset(JSON.stringify({ stageLayout: "classic", kineticMode: "line", kineticSpeed: "snappy", neonBorder: "off", ideMode: false, fontFamily: "rounded", lyricContrast: "high", waveStyle: "bars", backdropMode: "ambient", interludeThresholdSec: 5.5, showHudToasts: false, kenBurnsMotion: false, adaptiveScrim: false, energyEmphasis: false }));
    assert("PresetImportAppliesStudioFields", ext.settings.stageLayout === "classic" && ext.settings.kineticMode === "line" && ext.settings.kineticSpeed === "snappy" && ext.settings.neonBorder === "off" && ext.root.classList.contains("is-plain-lyrics") && ext.root.getAttribute("data-font") === "rounded" && ext.root.getAttribute("data-lyric-contrast") === "high" && ext.root.getAttribute("data-wave-style") === "bars" && ext.settings.showHudToasts === false && ext.settings.kenBurnsMotion === false && ext.settings.adaptiveScrim === false && ext.settings.energyEmphasis === false, "Preset import must apply all studio fields");
    ext.drawWaves(0.25, 0.016);
    ext.settings.waveStyle = "halo";
    ext.drawWaves(0.5, 0.016);
    ext.updateInterludeIndicator(7.0, 0);
    assert("InterludeThresholdShowsLongGap", ext.interludeEl.classList.contains("is-visible"), "Interlude indicator must show when 9s gap >= 5.5s threshold");
    ext.settings.interludeThresholdSec = 12.0;
    ext.updateInterludeIndicator(7.0, 0);
    assert("InterludeThresholdHidesShortGap", !ext.interludeEl.classList.contains("is-visible"), "Interlude indicator must hide when 9s gap < 12s threshold");
    ext.importSettingsPreset(exportedSnapshot);

    // Teardown lifecycle cleanup
    const spCanvasRef = ext.canvas;
    ext.destroy();
    assert("DestroyCleansUpLifecycle", ext._destroyed === true && ext.rafId === null && ext._idleCheckTimer === null && spCanvasRef.width === 0 && spCanvasRef.height === 0 && !document.getElementById("spicetify-ide-visualizer-root") && !window.__SPICETIFY_IDE_LYRICS_ACTIVE__, "destroy() must clear rafId, timers, zero canvas 0x0, DOM, and global reference");
    assert("DestroyRemovesSpicetifyPlayerListeners", spRemovedCount === 3, "destroy() must remove all 3 Spicetify.Player listeners, got=" + spRemovedCount);

    const failed = results.filter(r => !r.pass);
    if (failed.length === 0) {
      resEl.textContent = "ALL_PASS: " + results.length + " tests passed!";
    } else {
      resEl.textContent = "FAIL: " + failed.map(f => f.name + ": " + f.msg).join("; ");
    }
  } catch (e) {
    resEl.textContent = "EXCEPTION: " + e.message + " " + e.stack;
  }
})();
</script>
</body>
</html>
'@

Set-Content -Path $TempHtml -Value ($Head + "`n" + $JsContent + "`n" + $Tail) -Encoding UTF8
$OutFile = Join-Path ([System.IO.Path]::GetTempPath()) "spicetify_out.txt"

$exitCode = 0
try {
    $proc = Start-Process -FilePath $EdgePath -ArgumentList @("--headless", "--disable-gpu", "--window-size=1280,800", "--virtual-time-budget=1500", "--dump-dom", $TempHtml) -RedirectStandardOutput $OutFile -PassThru -Wait
    $dom = Get-Content -Raw $OutFile
    if ($dom -match '<div id="res">(.*?)</div>') {
        $resText = $matches[1]
        if ($resText -match '^ALL_PASS:') {
            Write-Host ("Edge Test Result: " + $resText) -ForegroundColor Green
        } else {
            Write-Host ("Edge Test Result: " + $resText) -ForegroundColor Red
            $exitCode = 1
        }
    } else {
        Write-Host "No result tag found" -ForegroundColor Red
        $exitCode = 1
    }
} finally {
    Remove-Item -Path $TempHtml -Force -ErrorAction SilentlyContinue
    Remove-Item -Path $OutFile -Force -ErrorAction SilentlyContinue
}
exit $exitCode
