const RTL_REGEX = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF\u0590-\u05FF]/u;

const PRESET_FORMAT = "ide-lyrics-preset";
const PRESET_VERSION = 1;
const STORAGE_SETTINGS_KEY = "spicetify_ide_lyrics_settings";
const STORAGE_ENABLED_KEY = "spicetify_ide_lyrics_enabled";
const STORAGE_KEYBINDS_KEY = "spicetify_ide_lyrics_keybinds";

const EDIT_FRAME_RATIO_MAP = { "9:16": 9 / 16, "16:9": 16 / 9, "1:1": 1.0 };

const SPICETIFY_FONT_MAP = {
  mono: '"SF Mono", "JetBrains Mono", "Fira Code", Menlo, Monaco, "Cascadia Code", Consolas, "Vazirmatn", ui-monospace, monospace',
  sans: '"Inter", "SF Pro Display", "Segoe UI", -apple-system, BlinkMacSystemFont, "Vazirmatn", sans-serif',
  serif: '"Georgia", "Times New Roman", "Cambria", "Vazirmatn", serif',
  rounded: '"Segoe UI Variable", "SF Pro Rounded", "Quicksand", "Nunito", "Vazirmatn", system-ui, sans-serif'
};

const ENUM_VALIDATORS = {
  backdropMode:     { values: ["ambient", "simple", "artwork", "custom", "vignette", "black", "green", "blue"], fallback: "ambient" },
  frameRatio:       { values: ["off", "9:16", "16:9", "1:1"], fallback: "off" },
  lyricRevealMode:  { values: ["highlight", "typewriter"], fallback: "highlight" },
  stageLayout:      { values: ["classic", "immersive", "kinetic"], fallback: "classic" },
  kineticMode:      { values: ["phrase", "line"], fallback: "phrase", aliases: { word: "phrase" } },
  kineticSpeed:     { values: ["chill", "normal", "snappy"], fallback: "normal" },
  neonBorder:       { values: ["off", "subtle", "vibrant"], fallback: "off" },
  neonBorderStyle:  { values: ["steady", "breathe", "orbit", "dual-orbit", "pulse", "sweep", "corners", "prism"], fallback: "breathe" },
  neonColorMode:    { values: ["contrast", "theme"], fallback: "contrast", aliases: { album: "contrast" } },
  waveStyle:        { values: ["waves", "bars", "halo"], fallback: "waves" },
  lyricContrast:    { values: ["standard", "crisp", "high", "pill"], fallback: "standard" },
  fontFamily:       { values: ["mono", "sans", "serif", "rounded"], fallback: "mono" },
  syntaxStyle:      { values: ["mixed", "oop", "control", "pattern", "loops", "python", "javascript", "dict", "chain", "classic"], fallback: "mixed" },
  wordTrackingMode: { values: ["stable", "live", "anticipate"], fallback: "stable" },
  idleMode:         { values: ["off", "screensaver", "lock"], fallback: "lock" },
  textDirection:    { values: ["auto", "ltr", "rtl"], fallback: "auto" },
  annotationMode:   { values: ["off", "roman", "trans", "both"], fallback: "both" },
  adlibMode:        { values: ["separate", "hide", "inline"], fallback: "separate" },
  customBgType:     { values: ["image", "video"], fallback: "image" }
};

const VALID_NEON_COLOR_MODES = ENUM_VALIDATORS.neonColorMode.values;
const VALID_KINETIC_MODES = ENUM_VALIDATORS.kineticMode.values;

const NUMERIC_RANGES = {
  rotX: [-30, 45],
  rotY: [-45, 45],
  rotZ: [-45, 45],
  fontSize: [16, 64],
  lineSpacing: [0.6, 2.2],
  tokenPadding: [0, 16],
  lineGutter: [0, 20],
  waveAmplitude: [0, 3],
  dofStrength: [0, 1.5],
  glowIntensity: [0.2, 2.5],
  wordZoomScale: [1.0, 2.0],
  bounceIntensity: [0, 3.0],
  idleTimeout: [0, 3600],
  syncOffsetMs: [-1000, 1000],
  interludeThresholdSec: [1.0, 15.0],
  artworkBgOpacity: [0.20, 1.0],
  artworkBgBlur: [0, 48],
  customBgOpacity: [0.15, 1.0],
  customBgBlur: [0, 16]
};

const BOOLEAN_SETTINGS = new Set([
  "dynamicWordZoom",
  "wordTracking",
  "beatBounce",
  "showBackgroundVocals",
  "matchSongTheme",
  "showCoverShowcase",
  "activeLineOnly",
  "showFrameGuide",
  "cinematicFx",
  "ideMode",
  "showHudToasts",
  "kenBurnsMotion",
  "adaptiveScrim",
  "energyEmphasis",
  "lowSpecMode"
]);

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function normalizeEnum(key, value) {
  const spec = ENUM_VALIDATORS[key];
  if (!spec) return value;
  if (spec.values.includes(value)) return value;
  if (spec.aliases && Object.prototype.hasOwnProperty.call(spec.aliases, value)) {
    return spec.aliases[value];
  }
  return spec.fallback;
}

function validateEnum(key, value) {
  if (typeof value !== "string") return null;
  if (key === "themePreset") return CURATED_THEMES[value] ? value : null;
  const spec = ENUM_VALIDATORS[key];
  if (!spec) return null;
  if (spec.values.includes(value)) return value;
  if (spec.aliases && Object.prototype.hasOwnProperty.call(spec.aliases, value)) {
    return spec.aliases[value];
  }
  return null;
}

function isSolidBackdrop(mode) {
  return mode === "black" || mode === "green" || mode === "blue";
}

function isChromaBackdrop(mode) {
  return mode === "green" || mode === "blue";
}

function isMacPlatform() {
  return typeof navigator !== "undefined" && (
    /Mac|iPod|iPhone|iPad/.test(navigator.platform) || /Macintosh|Mac OS X/.test(navigator.userAgent)
  );
}

const DEFAULT_SETTINGS = {
  rotX: 14,
  rotY: -12,
  rotZ: -4,
  fontSize: 40,
  lineSpacing: 1.0,
  tokenPadding: 4,
  lineGutter: 4,
  waveAmplitude: 1.15,
  dofStrength: 0.55,
  glowIntensity: 1.0,
  dynamicWordZoom: true,
  wordZoomScale: 1.25,
  wordTracking: true,
  wordTrackingMode: "stable",
  beatBounce: true,
  bounceIntensity: 1.2,
  idleMode: "lock",
  idleTimeout: 60,
  textDirection: "auto",
  annotationMode: "both",
  showBackgroundVocals: true,
  adlibMode: "separate",
  syntaxStyle: "mixed",
  matchSongTheme: true,
  themePreset: "cyberpunk",
  showCoverShowcase: true,
  activeLineOnly: false,
  lyricRevealMode: "highlight",
  syncOffsetMs: 0,
  cleanFeed: false,
  backdropMode: "ambient",
  customBgUrl: "",
  customBgType: "image",
  customBgOpacity: 0.6,
  customBgBlur: 0,
  artworkBgOpacity: 0.82,
  artworkBgBlur: 0,
  frameRatio: "off",
  showFrameGuide: true,
  cinematicFx: true,
  stageLayout: "classic",
  kineticMode: "phrase",
  kineticSpeed: "normal",
  neonBorder: "off",
  neonBorderStyle: "breathe",
  neonColorMode: "contrast",
  waveStyle: "waves",
  lyricContrast: "standard",
  ideMode: true,
  fontFamily: "mono",
  interludeThresholdSec: 3.5,
  showHudToasts: true,
  kenBurnsMotion: true,
  adaptiveScrim: true,
  energyEmphasis: true,
  lowSpecMode: false
};

const DEFAULT_PALETTE = {
  bgCore: "#09090f",
  keyword: "#ff4fa8",
  method: "#ff9933",
  string: "#2dd4bf",
  variable: "#60a5fa",
  number: "#a78bfa",
  comment: "rgba(255, 255, 255, 0.45)",
  cursorTop: "#ffbe44",
  cursorMid: "#ff6a00",
  cursorBot: "#ff3d00",
  cursorGlow: "#ff7700",
  waves: [
    "rgba(255, 79, 168, 0.28)",
    "rgba(255, 153, 51, 0.25)",
    "rgba(45, 212, 191, 0.22)",
    "rgba(96, 165, 250, 0.24)",
    "rgba(167, 139, 250, 0.26)"
  ]
};

const CURATED_THEMES = {
  cyberpunk: { ...DEFAULT_PALETTE },
  tokyoNight: {
    bgCore: "#0d0f18",
    keyword: "#bb9af7",
    method: "#7aa2f7",
    string: "#9ece6a",
    variable: "#c0caf5",
    number: "#ff9e64",
    comment: "rgba(169, 177, 214, 0.52)",
    cursorTop: "#7dcfff",
    cursorMid: "#7aa2f7",
    cursorBot: "#bb9af7",
    cursorGlow: "#7aa2f7",
    waves: [
      "rgba(187, 154, 247, 0.24)",
      "rgba(122, 162, 247, 0.24)",
      "rgba(125, 207, 255, 0.20)",
      "rgba(158, 206, 106, 0.18)",
      "rgba(255, 158, 100, 0.20)"
    ]
  },
  dracula: {
    bgCore: "#11121b",
    keyword: "#ff79c6",
    method: "#50fa7b",
    string: "#f1fa8c",
    variable: "#f8f8f2",
    number: "#bd93f9",
    comment: "rgba(98, 114, 164, 0.85)",
    cursorTop: "#ff79c6",
    cursorMid: "#bd93f9",
    cursorBot: "#8be9fd",
    cursorGlow: "#ff79c6",
    waves: [
      "rgba(255, 121, 198, 0.24)",
      "rgba(189, 147, 249, 0.24)",
      "rgba(80, 250, 123, 0.18)",
      "rgba(139, 233, 253, 0.20)",
      "rgba(255, 184, 108, 0.20)"
    ]
  },
  nord: {
    bgCore: "#0e131a",
    keyword: "#81a1c1",
    method: "#88c0d0",
    string: "#a3be8c",
    variable: "#eceff4",
    number: "#b48ead",
    comment: "rgba(216, 222, 233, 0.5)",
    cursorTop: "#88c0d0",
    cursorMid: "#81a1c1",
    cursorBot: "#5e81ac",
    cursorGlow: "#88c0d0",
    waves: [
      "rgba(136, 192, 208, 0.22)",
      "rgba(129, 161, 193, 0.24)",
      "rgba(163, 190, 140, 0.18)",
      "rgba(180, 142, 173, 0.20)",
      "rgba(94, 129, 172, 0.22)"
    ]
  },
  monokai: {
    bgCore: "#131210",
    keyword: "#f92672",
    method: "#a6e22e",
    string: "#e6db74",
    variable: "#f8f8f2",
    number: "#ae81ff",
    comment: "rgba(117, 113, 94, 0.9)",
    cursorTop: "#fd971f",
    cursorMid: "#f92672",
    cursorBot: "#ae81ff",
    cursorGlow: "#f92672",
    waves: [
      "rgba(249, 38, 114, 0.24)",
      "rgba(166, 226, 46, 0.18)",
      "rgba(253, 151, 31, 0.22)",
      "rgba(102, 217, 239, 0.20)",
      "rgba(174, 129, 255, 0.22)"
    ]
  },
  matrix: {
    bgCore: "#041008",
    keyword: "#00ff66",
    method: "#22dd55",
    string: "#88ff99",
    variable: "#d4ffe2",
    number: "#00cc44",
    comment: "rgba(136, 255, 153, 0.55)",
    cursorTop: "#00ff66",
    cursorMid: "#22dd55",
    cursorBot: "#118833",
    cursorGlow: "#00ff66",
    waves: [
      "rgba(0, 255, 102, 0.24)",
      "rgba(34, 221, 85, 0.20)",
      "rgba(136, 255, 153, 0.18)",
      "rgba(0, 204, 68, 0.20)",
      "rgba(17, 136, 51, 0.22)"
    ]
  },
  catppuccin: {
    bgCore: "#181825",
    keyword: "#cba6f7",
    method: "#f5c2e7",
    string: "#a6e3a1",
    variable: "#cdd6f4",
    number: "#fab387",
    comment: "rgba(166, 173, 200, 0.6)",
    cursorTop: "#cba6f7",
    cursorMid: "#f5c2e7",
    cursorBot: "#89dceb",
    cursorGlow: "#cba6f7",
    waves: [
      "rgba(203, 166, 247, 0.24)",
      "rgba(245, 194, 231, 0.20)",
      "rgba(137, 220, 235, 0.20)",
      "rgba(166, 227, 161, 0.18)",
      "rgba(250, 179, 135, 0.18)"
    ]
  },
  synthwave: {
    bgCore: "#170718",
    keyword: "#ff2a85",
    method: "#ff9e2c",
    string: "#fede5d",
    variable: "#fff5f9",
    number: "#36f9f6",
    comment: "rgba(255, 184, 217, 0.56)",
    cursorTop: "#ff2a85",
    cursorMid: "#ff9e2c",
    cursorBot: "#72f1b8",
    cursorGlow: "#ff2a85",
    waves: [
      "rgba(255, 42, 133, 0.26)",
      "rgba(255, 158, 44, 0.22)",
      "rgba(114, 241, 184, 0.20)",
      "rgba(54, 249, 246, 0.20)",
      "rgba(254, 222, 93, 0.18)"
    ]
  }
};

const THEME_LABELS = {
  cyberpunk: "Cyberpunk",
  tokyoNight: "Tokyo Night",
  dracula: "Dracula",
  nord: "Nord",
  monokai: "Monokai",
  matrix: "Matrix",
  catppuccin: "Catppuccin",
  synthwave: "Synthwave"
};

const VIBE_PRESETS = {
  "cyberpunk-neon": {
    label: "Cyberpunk Neon", tag: "Classic", dot: "linear-gradient(135deg,#ff4fa8,#00f0ff)",
    stageLayout: "classic", neonBorder: "off", matchSongTheme: false, themePreset: "cyberpunk",
    lyricRevealMode: "highlight", backdropMode: "ambient", waveStyle: "waves", rotX: 16, rotY: -14, cinematicFx: true
  },
  "minimal-studio": {
    label: "Minimal Studio", tag: "Flat", dot: "linear-gradient(135deg,#a6e22e,#66d9ef)",
    stageLayout: "classic", neonBorder: "off", matchSongTheme: false, themePreset: "monokai",
    lyricRevealMode: "highlight", backdropMode: "simple", waveStyle: "waves", rotX: 0, rotY: 0, cinematicFx: false
  },
  "lofi-typewriter": {
    label: "Lo-Fi Typewriter", tag: "Typewriter", dot: "linear-gradient(135deg,#ff9933,#f1fa8c)",
    stageLayout: "classic", neonBorder: "off", matchSongTheme: true, themePreset: "cyberpunk",
    lyricRevealMode: "typewriter", backdropMode: "vignette", waveStyle: "waves", rotX: 8, rotY: -6, cinematicFx: true
  },
  "cinematic-clean": {
    label: "Cinematic Clean", tag: "Vignette", dot: "linear-gradient(135deg,#ff4fa8,#a78bfa)",
    stageLayout: "classic", neonBorder: "off", matchSongTheme: true, themePreset: "cyberpunk",
    lyricRevealMode: "highlight", backdropMode: "vignette", waveStyle: "waves", rotX: 14, rotY: -12, cinematicFx: true
  },
  "kinetic-neon": {
    label: "Kinetic Neon", tag: "Kinetic", dot: "linear-gradient(135deg,#ff2a85,#36f9f6)",
    stageLayout: "kinetic", kineticMode: "phrase", kineticSpeed: "normal", neonBorder: "vibrant",
    neonBorderStyle: "orbit", neonColorMode: "contrast", matchSongTheme: false, themePreset: "synthwave",
    lyricRevealMode: "highlight", backdropMode: "artwork", waveStyle: "halo", rotX: 0, rotY: 0,
    cinematicFx: true, beatBounce: true, fontFamily: "sans", ideMode: false
  }
};

const DEFAULT_KEYBINDS = {
  toggleVisualizer: { name: "Toggle Lyrics Visualizer", label: "Ctrl + Alt + L", key: "l", code: "KeyL", ctrl: true, alt: true, shift: false, meta: false },
  toggleFullscreen: { name: "Toggle Fullscreen Mode", label: "Ctrl + Shift + L", key: "l", code: "KeyL", ctrl: true, alt: false, shift: true, meta: false },
  screensaverLock:  { name: "Lock Screen / Screensaver", label: "Ctrl + Alt + S", key: "s", code: "KeyS", ctrl: true, alt: true, shift: false, meta: false },
  commandPalette:   { name: "Command Palette", label: "Ctrl + K", key: "k", code: "KeyK", ctrl: true, alt: false, shift: false, meta: false },
  toggleSettings:   { name: "Open / Close Settings", label: "S", key: "s", code: "KeyS", ctrl: false, alt: false, shift: false, meta: false },
  toggleCleanFeed:  { name: "Toggle Clean Feed (Edit Mode)", label: "E", key: "e", code: "KeyE", ctrl: false, alt: false, shift: false, meta: false },
  toggleImmersive:  { name: "Immersive Album Mode", label: "I", key: "i", code: "KeyI", ctrl: false, alt: false, shift: false, meta: false },
  toggleKinetic:    { name: "Kinetic 3D Stage", label: "G", key: "g", code: "KeyG", ctrl: false, alt: false, shift: false, meta: false },
  cycleStage:       { name: "Cycle Stage Layout", label: "Shift + G", key: "g", code: "KeyG", ctrl: false, alt: false, shift: true, meta: false },
  cycleVibe:        { name: "Cycle Vibe Preset", label: "V", key: "v", code: "KeyV", ctrl: false, alt: false, shift: false, meta: false },
  cycleTheme:       { name: "Cycle Theme", label: "T", key: "t", code: "KeyT", ctrl: false, alt: false, shift: false, meta: false },
  playPause:        { name: "Play / Pause", label: "Space", key: " ", code: "Space", ctrl: false, alt: false, shift: false, meta: false },
  nextTrack:        { name: "Next Track", label: "→", key: "arrowright", code: "ArrowRight", ctrl: false, alt: false, shift: false, meta: false },
  prevTrack:        { name: "Previous Track", label: "←", key: "arrowleft", code: "ArrowLeft", ctrl: false, alt: false, shift: false, meta: false }
};

function rgbToHsl(r, g, b) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h *= 60;
  }
  return { h: (h + 360) % 360, s, l };
}

function hslToRgb(h, s, l) {
  const hue = ((h % 360) + 360) % 360;
  const sat = clamp(s, 0, 1);
  const lig = clamp(l, 0, 1);
  const c = (1 - Math.abs(2 * lig - 1)) * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = lig - c / 2;
  let r1 = 0;
  let g1 = 0;
  let b1 = 0;
  if (hue < 60)       { r1 = c; g1 = x; }
  else if (hue < 120) { r1 = x; g1 = c; }
  else if (hue < 180) { g1 = c; b1 = x; }
  else if (hue < 240) { g1 = x; b1 = c; }
  else if (hue < 300) { r1 = x; b1 = c; }
  else                { r1 = c; b1 = x; }
  return [
    Math.round((r1 + m) * 255),
    Math.round((g1 + m) * 255),
    Math.round((b1 + m) * 255)
  ];
}

function hslToHex(h, s, l) {
  const [r, g, b] = hslToRgb(h, s, l);
  return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
}

function hslToRgba(h, s, l, alpha) {
  const [r, g, b] = hslToRgb(h, s, l);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function matchesVibePreset(s, p) {
  return Boolean(
    p &&
    normalizeEnum("stageLayout", s.stageLayout) === p.stageLayout &&
    normalizeEnum("neonBorder", s.neonBorder) === p.neonBorder &&
    (s.themePreset || "cyberpunk") === p.themePreset &&
    normalizeEnum("backdropMode", s.backdropMode) === p.backdropMode &&
    normalizeEnum("waveStyle", s.waveStyle) === p.waveStyle &&
    normalizeEnum("lyricRevealMode", s.lyricRevealMode) === p.lyricRevealMode
  );
}
