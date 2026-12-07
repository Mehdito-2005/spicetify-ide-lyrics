/**
 * Spicetify IDE Lyrics v1.3.1
 * Synchronized lyric visualizer styled as code syntax with 3D perspective and screensaver mode for Spotify.
 *
 * Generated from spicetify-ide-lyrics/src/ via spicetify-ide-lyrics/build.py.
 */

(function initSpicetifyIDELyrics() {
  "use strict";

  if (!window.Spicetify || !Spicetify.Player || !Spicetify.CosmosAsync) {
    setTimeout(initSpicetifyIDELyrics, 250);
    return;
  }

  if (window.__SPICETIFY_IDE_LYRICS_ACTIVE__) {
    console.log("[Spicetify IDE Lyrics] Instance already active.");
    return;
  }

  const EXTENSION_CSS = `
    :root {
      --sp-ide-font: "SF Mono", "JetBrains Mono", "Fira Code", Menlo, Monaco, "Cascadia Code", Consolas, "Ubuntu Mono", "DejaVu Sans Mono", "Vazirmatn", "Segoe UI", "Noto Sans Arabic", "PingFang SC", "Microsoft YaHei", "Meiryo", ui-monospace, monospace;
      --bg-core: #09090f;
      --tok-keyword: #ff4fa8;
      --tok-method: #ff9933;
      --tok-string: #2dd4bf;
      --tok-variable: #60a5fa;
      --tok-number: #a78bfa;
      --tok-comment: rgba(255, 255, 255, 0.45);
      --cursor-top: #ffbe44;
      --cursor-mid: #ff6a00;
      --cursor-bot: #ff3d00;
      --cursor-glow: #ff7700;
      --neon-glow: #38e8ff;
      --neon-glow-alt: #ff4fa8;
      --contrast-glow: #38e8ff;
      --contrast-glow-alt: #ff4fa8;
      --ide-line-height: 1.48;
      --ide-line-margin: 0.2em;
      --ide-token-padding: 1.4px 4px;
      --ide-plane-padding-left: 4%;
      --ide-glow-mult: 1.00;
    }

    #spicetify-ide-visualizer-root {
      position: fixed;
      top: 0;
      left: 0;
      width: 100vw;
      height: 100vh;
      z-index: 9990;
      overflow: hidden;
      background: var(--bg-core, #09090f);
      transition: background 0.6s ease;
      font-family: var(--sp-ide-font);
      color: #f8fafc;
      display: none;
      flex-direction: column;
      user-select: none;
    }

    #spicetify-ide-visualizer-root.is-active {
      display: flex;
    }

    #spicetify-ide-visualizer-root.is-disabled {
      background: transparent !important;
      pointer-events: none !important;
    }

    #spicetify-ide-visualizer-root.is-disabled #spicetify-ide-canvas,
    #spicetify-ide-visualizer-root.is-disabled .spicetify-ide-stage,
    #spicetify-ide-visualizer-root.is-disabled #spicetify-ide-cover-showcase,
    #spicetify-ide-visualizer-root.is-disabled #spicetify-ide-player-dock,
    #spicetify-ide-visualizer-root.is-disabled #spicetify-ide-settings-panel {
      display: none !important;
    }

    #spicetify-ide-visualizer-root.is-disabled #spicetify-ide-floating-pill,
    #spicetify-ide-visualizer-root.is-disabled #spicetify-ide-lock-overlay {
      pointer-events: auto !important;
    }

    #spicetify-ide-visualizer-root.is-disabled #spicetify-ide-floating-pill button:not([data-act="toggle-enable"]):not([data-act="close-visualizer"]) {
      display: none !important;
    }

    #spicetify-ide-canvas {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      z-index: 1;
      pointer-events: none;
    }

    .spicetify-ide-stage {
      position: relative;
      width: 100%;
      height: 100%;
      z-index: 2;
      display: flex;
      align-items: center;
      justify-content: center;
      perspective: 900px;
      overflow: hidden;
    }

    .spicetify-ide-plane {
      position: relative;
      width: 90%;
      max-width: 1300px;
      transform-style: preserve-3d;
      transform-origin: center center;
      padding-left: var(--ide-plane-padding-left);
      box-sizing: border-box;
      will-change: transform;
    }

    .spicetify-ide-interlude {
      position: absolute;
      left: 50%;
      bottom: 96px;
      transform: translateX(-50%) translateY(8px);
      z-index: 6;
      pointer-events: none;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0;
      padding: 8px 14px;
      border-radius: 999px;
      background: rgba(9, 6, 20, 0.78);
      border: 1px solid rgba(125, 207, 255, 0.25);
      box-shadow: 0 6px 24px rgba(0, 0, 0, 0.45);
      backdrop-filter: blur(8px);
      opacity: 0;
      transition: opacity 0.28s ease, transform 0.28s ease;
    }

    .spicetify-ide-interlude.is-visible {
      opacity: 1;
      transform: translateX(-50%) translateY(0);
    }

    .spicetify-ide-interlude-label {
      display: none;
    }

    .spicetify-ide-interlude-track {
      width: min(460px, 68vw);
      height: 4px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.14);
      overflow: hidden;
    }

    .spicetify-ide-interlude-fill {
      width: 0%;
      height: 100%;
      border-radius: 999px;
      background: var(--tok-keyword, #7dcfff);
      transition: width 0.08s linear;
    }

    .spicetify-ide-line {
      position: relative;
      display: flex;
      align-items: baseline;
      flex-wrap: wrap;
      gap: 6px;
      width: fit-content;
      font-size: var(--ide-font-size, 38px);
      line-height: var(--ide-line-height);
      margin-bottom: var(--ide-line-margin);
      padding: 6px 14px;
      margin-left: -14px;
      border-left: 4px solid transparent;
      border-radius: 8px;
      transition: opacity 0.25s ease, filter 0.25s ease, transform 0.25s ease, background 0.2s ease, border-color 0.2s ease;
      opacity: 0.14;
      filter: blur(2.5px);
      cursor: pointer;
    }

    .spicetify-ide-line.is-near-1 {
      opacity: 0.50;
      filter: blur(0.6px);
    }

    .spicetify-ide-line.is-near-2 {
      opacity: 0.28;
      filter: blur(1.5px);
    }

    .spicetify-ide-line.is-active-line {
      opacity: 1 !important;
      filter: blur(0px) !important;
      transform: translateZ(28px) scale(1.04);
      background: linear-gradient(90deg, rgba(255, 255, 255, 0.12) 0%, rgba(255, 255, 255, 0.03) 75%, transparent 100%) !important;
      border-left-color: var(--tok-keyword) !important;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.6), inset 0 0 16px rgba(255, 255, 255, 0.04);
    }

    .spicetify-ide-line.is-active-line .spicetify-line-gutter {
      color: #ffffff !important;
      text-shadow: 0 0 10px var(--tok-keyword);
      font-weight: 800;
    }

    .spicetify-ide-line.is-active-line .spicetify-code-token {
      font-weight: 650;
      filter: brightness(1.3) drop-shadow(0 0 6px color-mix(in srgb, var(--tok-keyword) 27%, transparent));
    }

    .spicetify-ide-plane:not(.is-typewriter) .spicetify-ide-line.is-active-line .spicetify-code-token.is-sung {
      opacity: 0.96;
    }

    .spicetify-ide-plane:not(.is-typewriter) .spicetify-ide-line.is-active-line .spicetify-code-token.is-upcoming {
      opacity: 0.56;
    }

    .spicetify-ide-line:hover {
      opacity: 0.72;
      filter: blur(0px);
    }

    .spicetify-ide-line-comment,
    .code-comment {
      flex: 1 0 100%;
      width: 100%;
      padding-left: calc(2.5em + 20px);
      font-size: 0.62em;
      line-height: 1.35;
      color: var(--tok-comment, rgba(255, 255, 255, 0.45));
      font-style: italic;
      opacity: 0.78;
      margin-top: 2px;
      white-space: normal;
      word-break: break-word;
      pointer-events: none;
    }

    .spicetify-ide-line.is-active-line .spicetify-ide-line-comment,
    .spicetify-ide-line.is-active-line .code-comment {
      opacity: 0.92;
    }

    .spicetify-ide-line.is-rtl {
      direction: rtl;
      flex-direction: row;
      text-align: right;
      border-left: none;
      border-right: 4px solid transparent;
    }

    .spicetify-ide-line.is-rtl.is-active-line {
      border-right-color: var(--tok-keyword) !important;
    }

    .spicetify-ide-line.is-rtl .spicetify-line-gutter {
      margin-right: 0;
      margin-left: 14px;
      text-align: left;
    }

    .spicetify-ide-line.is-rtl .spicetify-ide-line-comment,
    .spicetify-ide-line.is-rtl .code-comment {
      padding-left: 0;
      padding-right: calc(2.5em + 20px);
      direction: rtl;
      text-align: right;
    }

    .spicetify-ide-line-adlib {
      flex: 1 0 100%;
      width: 100%;
      padding-left: calc(2.5em + 28px);
      font-size: 0.58em;
      line-height: 1.3;
      color: var(--tok-comment, #8c7db0);
      font-style: italic;
      opacity: 0.68;
      margin-top: 0.14em;
      letter-spacing: 0.02em;
      white-space: normal;
      word-break: break-word;
      pointer-events: none;
      user-select: none;
    }

    .spicetify-ide-line.is-active-line .spicetify-ide-line-adlib {
      opacity: 0.86;
      color: color-mix(in srgb, var(--tok-keyword, #7dcfff) 55%, var(--tok-comment, #8c7db0));
    }

    .spicetify-ide-line.is-rtl .spicetify-ide-line-adlib {
      padding-left: 0;
      padding-right: calc(2.5em + 28px);
      direction: rtl;
      text-align: right;
    }

    .spicetify-ide-line.is-adlib-only-line {
      font-style: italic;
      opacity: 0.78;
      color: var(--tok-comment, #8c7db0);
    }

    .spicetify-ide-line.is-adlib-only-line .spicetify-line-gutter::after {
      content: " //";
      color: var(--tok-comment, #8c7db0);
    }

    .spicetify-ide-line.is-adlib-hidden {
      opacity: 0 !important;
      visibility: hidden !important;
      pointer-events: none !important;
    }

    .spicetify-line-gutter {
      color: rgba(255, 255, 255, 0.35);
      font-size: 0.65em;
      min-width: 2.5em;
      text-align: right;
      margin-right: 14px;
      user-select: none;
      font-weight: 300;
    }

    .spicetify-code-token {
      padding: var(--ide-token-padding);
      border-radius: 4px;
      display: inline-block;
      transition: all 0.14s ease;
    }

    .spicetify-tok-keyword { color: var(--tok-keyword); font-weight: 700; }
    .spicetify-tok-method { color: var(--tok-method); font-weight: 600; }
    .spicetify-tok-string { color: var(--tok-string); }
    .spicetify-tok-variable { color: var(--tok-variable); }
    .spicetify-tok-number { color: var(--tok-number); }
    .spicetify-tok-comment { color: var(--tok-comment); font-style: italic; }
    .spicetify-tok-operator { color: #f43f5e; font-weight: 600; }

    .spicetify-code-token.active-word {
      color: #ffffff !important;
      opacity: 1 !important;
      text-shadow: 0 0 calc(12px * var(--ide-glow-mult)) var(--tok-keyword), 0 0 calc(24px * var(--ide-glow-mult)) var(--tok-method);
      transform: scale(1.18);
      font-weight: 800;
    }

    .spicetify-code-token.is-word-bounce {
      animation: spicetifyTokenBounce 0.24s cubic-bezier(0.18, 0.89, 0.32, 1.28);
    }

    @keyframes spicetifyTokenBounce {
      0% { transform: scale(1); }
      50% { transform: scale(1.24) translateY(-2px); }
      100% { transform: scale(1.18); }
    }

    .spicetify-ide-plane.is-typewriter .spicetify-ide-line.is-future-line {
      opacity: 0 !important;
      visibility: hidden !important;
      pointer-events: none !important;
    }

    .spicetify-ide-plane.is-typewriter .spicetify-code-token {
      transition: color 0.14s ease, text-shadow 0.14s ease;
    }

    .spicetify-ide-plane.is-typewriter .spicetify-code-token.is-untyped {
      opacity: 0 !important;
      visibility: hidden !important;
    }

    .spicetify-ide-plane.is-typewriter .spicetify-code-token.is-typing {
      clip-path: inset(0 calc(100% - var(--type-pct, 100%)) 0 0);
      color: #ffffff;
      text-shadow: 0 0 calc(10px * var(--ide-glow-mult, 1)) #ffffff, 0 0 calc(20px * var(--ide-glow-mult, 1)) var(--tok-keyword);
    }

    .spicetify-ide-plane.is-typewriter .spicetify-ide-line.is-rtl .spicetify-code-token.is-typing {
      clip-path: inset(0 0 0 calc(100% - var(--type-pct, 100%)));
    }

    .spicetify-tw-caret {
      position: absolute;
      top: 0;
      left: 0;
      width: 3px;
      height: 1.12em;
      border-radius: 2px;
      background: var(--tok-keyword, #ff4fa8);
      box-shadow: 0 0 calc(10px * var(--ide-glow-mult, 1)) var(--tok-keyword, #ff4fa8), 0 0 16px rgba(255, 255, 255, 0.85);
      pointer-events: none;
      z-index: 4;
      display: none;
      will-change: transform;
      transition: transform 55ms linear;
      animation: spicetifyTwCaretBlink 0.85s steps(2, start) infinite;
    }

    .spicetify-tw-caret.is-typing-solid {
      animation: none;
      opacity: 1;
    }

    .spicetify-ide-plane.is-typewriter .spicetify-ide-line.is-active-line .spicetify-tw-caret.is-visible {
      display: block;
    }

    @keyframes spicetifyTwCaretBlink {
      0%, 49% { opacity: 1; }
      50%, 100% { opacity: 0.22; }
    }

    #spicetify-ide-floating-pill {
      position: fixed;
      top: 20px;
      right: 24px;
      z-index: 9995;
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 6px 14px;
      border-radius: 999px;
      background: rgba(15, 12, 28, 0.85);
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
      border: 1px solid rgba(255, 255, 255, 0.15);
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.6);
      opacity: 0;
      transition: opacity 0.22s ease;
    }

    #spicetify-ide-floating-pill:hover,
    #spicetify-ide-floating-pill:focus-within,
    #spicetify-ide-visualizer-root.is-disabled #spicetify-ide-floating-pill {
      opacity: 1;
    }

    #spicetify-ide-floating-pill button {
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(255, 255, 255, 0.14);
      color: rgba(255, 255, 255, 0.88);
      padding: 4px 10px;
      border-radius: 999px;
      cursor: pointer;
      font-size: 11.5px;
      font-family: inherit;
      transition: all 0.18s ease;
    }

    #spicetify-ide-floating-pill button:hover {
      background: rgba(255, 79, 168, 0.35);
      color: #ffffff;
    }

    #spicetify-ide-floating-pill button.is-on {
      background: linear-gradient(135deg, var(--tok-keyword) 0%, var(--tok-method) 100%);
      color: #ffffff;
      font-weight: 700;
    }

    #spicetify-ide-lock-overlay {
      position: fixed;
      inset: 0;
      width: 100vw;
      height: 100vh;
      z-index: 10000;
      display: none;
      flex-direction: column;
      justify-content: space-between;
      align-items: center;
      padding: clamp(24px, 5vh, 60px) 24px;
      box-sizing: border-box;
      background: radial-gradient(circle at 50% 30%, rgba(15, 10, 25, 0.6) 0%, rgba(5, 5, 10, 0.88) 100%);
      backdrop-filter: blur(28px) saturate(180%);
      -webkit-backdrop-filter: blur(28px) saturate(180%);
      color: #ffffff;
      font-family: system-ui, -apple-system, sans-serif;
      user-select: none;
      cursor: pointer;
    }

    .spicetify-lock-header {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      margin-top: 20px;
    }

    .spicetify-lock-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 5px 14px;
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(255, 255, 255, 0.16);
      border-radius: 999px;
      font-size: 11.5px;
      font-weight: 600;
      text-transform: uppercase;
      color: rgba(255, 255, 255, 0.85);
    }

    .spicetify-lock-clock {
      font-size: clamp(3.8rem, 9vw, 6.8rem);
      font-weight: 200;
      line-height: 1.05;
      letter-spacing: -2px;
      color: #ffffff;
      text-shadow: 0 4px 28px rgba(0, 0, 0, 0.6);
      font-variant-numeric: tabular-nums;
    }

    .spicetify-lock-date {
      font-size: clamp(1.1rem, 2.2vw, 1.45rem);
      font-weight: 400;
      color: rgba(255, 255, 255, 0.78);
    }

    .spicetify-lock-track-card {
      position: relative;
      overflow: hidden;
      display: flex;
      align-items: center;
      gap: 16px;
      padding: 12px 20px 14px;
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(255, 255, 255, 0.14);
      border-radius: 20px;
      box-shadow: 0 12px 36px rgba(0, 0, 0, 0.45);
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
      max-width: 460px;
      width: 90%;
    }

    .spicetify-lock-art-wrap {
      position: relative;
      width: 64px;
      height: 64px;
      border-radius: 12px;
      overflow: hidden;
      flex-shrink: 0;
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(255, 255, 255, 0.14);
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.5);
    }

    .spicetify-lock-art {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: none;
    }

    .spicetify-lock-art-fallback {
      color: rgba(255, 255, 255, 0.55);
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .spicetify-lock-progress {
      position: absolute;
      left: 0;
      right: 0;
      bottom: 0;
      height: 2px;
      background: rgba(255, 255, 255, 0.12);
    }

    .spicetify-lock-progress-fill {
      width: 0%;
      height: 100%;
      background: linear-gradient(90deg, var(--tok-keyword), var(--tok-method));
      transition: width 0.25s linear;
    }

    .spicetify-lock-track-title {
      font-size: 16px;
      font-weight: 700;
      color: #fff;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .spicetify-lock-track-artist {
      font-size: 13px;
      color: rgba(255, 255, 255, 0.7);
      margin-top: 2px;
    }

    .spicetify-lock-hint {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
      justify-content: center;
      font-size: 12px;
      color: rgba(255, 255, 255, 0.62);
      margin-bottom: 20px;
    }

    .spicetify-kbd {
      display: inline-flex;
      align-items: center;
      padding: 2px 7px;
      border-radius: 6px;
      background: rgba(255, 255, 255, 0.10);
      border: 1px solid rgba(255, 255, 255, 0.20);
      color: rgba(255, 255, 255, 0.92);
      font-family: var(--sp-ide-font);
      font-size: 10.5px;
      font-weight: 700;
    }

    .spicetify-lock-track-status {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.8px;
      color: var(--tok-keyword);
      margin-bottom: 2px;
    }

    .spicetify-lock-pulse-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: var(--tok-keyword);
      box-shadow: 0 0 8px var(--tok-keyword);
      animation: spicetifyPulseDot 1.4s ease-in-out infinite alternate;
    }

    .spicetify-lock-pulse-dot.is-paused {
      animation: none !important;
      opacity: 0.35 !important;
    }

    @keyframes spicetifyPulseDot {
      0% { transform: scale(0.85); opacity: 0.6; }
      100% { transform: scale(1.3); opacity: 1; }
    }

    #spicetify-ide-screensaver-clock {
      position: fixed;
      bottom: 24px;
      left: 28px;
      z-index: 9999;
      font-size: 14px;
      color: rgba(255, 255, 255, 0.45);
      background: rgba(0, 0, 0, 0.35);
      border: 1px solid rgba(255, 255, 255, 0.08);
      padding: 6px 14px;
      border-radius: 999px;
      display: none;
      pointer-events: none;
    }

    #spicetify-ide-visualizer-root.is-screensaver-active #spicetify-ide-floating-pill,
    #spicetify-ide-visualizer-root.is-screensaver-active #spicetify-ide-cover-showcase,
    #spicetify-ide-visualizer-root.is-screensaver-active #spicetify-ide-player-dock {
      display: none !important;
    }

    #spicetify-ide-cover-showcase {
      position: absolute;
      left: clamp(28px, 4.8vw, 76px);
      top: 50%;
      transform: translateY(-50%);
      z-index: 18;
      width: clamp(248px, 24vw, 368px);
      max-height: 92vh;
      box-sizing: border-box;
      padding: 16px;
      border-radius: 26px;
      background: linear-gradient(
        160deg,
        color-mix(in srgb, var(--tok-keyword) 10%, rgba(14, 12, 24, 0.54)) 0%,
        rgba(10, 9, 18, 0.42) 100%
      );
      border: 1px solid color-mix(in srgb, var(--tok-keyword) 22%, rgba(255, 255, 255, 0.12));
      box-shadow:
        0 18px 48px rgba(0, 0, 0, 0.56),
        0 0 calc(46px * var(--ide-glow-mult, 1)) color-mix(in srgb, var(--tok-keyword) 24%, transparent),
        0 0 calc(84px * var(--ide-glow-mult, 1)) color-mix(in srgb, var(--tok-method) 14%, transparent);
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
      display: none;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 12px;
      pointer-events: auto;
      overflow-y: auto;
      scrollbar-width: none;
      transition: box-shadow 0.45s ease, border-color 0.45s ease, background 0.45s ease;
    }

    #spicetify-ide-cover-showcase::before {
      content: "";
      position: absolute;
      inset: 0;
      border-radius: inherit;
      pointer-events: none;
      z-index: 0;
      background: radial-gradient(
        circle at 50% 24%,
        color-mix(in srgb, var(--tok-keyword) 22%, transparent) 0%,
        color-mix(in srgb, var(--tok-method) 11%, transparent) 44%,
        transparent 74%
      );
      opacity: 0.85;
      transition: opacity 0.4s ease;
    }

    #spicetify-ide-cover-showcase > * {
      position: relative;
      z-index: 1;
    }

    #spicetify-ide-cover-showcase::-webkit-scrollbar { display: none; }
    #spicetify-ide-visualizer-root.has-cover-showcase #spicetify-ide-cover-showcase { display: flex; }

    #spicetify-ide-visualizer-root.has-cover-showcase .spicetify-ide-stage {
      padding-left: clamp(280px, 28vw, 420px);
    }

    #spicetify-ide-visualizer-root.is-cinematic-fx #spicetify-ide-cover-showcase {
      box-shadow:
        0 18px 48px rgba(0, 0, 0, 0.56),
        0 0 calc((46px + 18px * var(--cinematic-bass, 0)) * var(--ide-glow-mult, 1)) color-mix(in srgb, var(--tok-keyword) 28%, transparent),
        0 0 calc((84px + 26px * var(--cinematic-bass, 0)) * var(--ide-glow-mult, 1)) color-mix(in srgb, var(--tok-method) 16%, transparent);
    }

    #spicetify-ide-visualizer-root.is-solid-backdrop #spicetify-ide-cover-showcase {
      box-shadow: none !important;
      background: rgba(12, 10, 20, 0.86);
      transition: none !important;
    }

    #spicetify-ide-visualizer-root.is-solid-backdrop #spicetify-ide-cover-showcase::before {
      display: none;
    }

    #spicetify-ide-visualizer-root.is-compact #spicetify-ide-cover-showcase { display: none !important; }

    #spicetify-ide-visualizer-root.is-compact #spicetify-ide-floating-pill button[data-act="toggle-focus"],
    #spicetify-ide-visualizer-root.is-compact #spicetify-ide-floating-pill button[data-act="toggle-cover"] {
      display: none !important;
    }

    .spicetify-cover-art-frame {
      position: relative;
      width: 100%;
      aspect-ratio: 1 / 1;
      border-radius: 20px;
      overflow: hidden;
      border: 1.5px solid color-mix(in srgb, var(--tok-keyword) 30%, rgba(255, 255, 255, 0.2));
      background: rgba(15, 8, 28, 0.75);
      box-shadow:
        0 20px 52px rgba(0, 0, 0, 0.78),
        0 0 calc(36px * var(--ide-glow-mult, 1)) color-mix(in srgb, var(--tok-keyword) 28%, transparent),
        0 0 calc(62px * var(--ide-glow-mult, 1)) color-mix(in srgb, var(--tok-method) 15%, transparent);
      cursor: pointer;
      transition: transform 0.28s ease, box-shadow 0.35s ease, border-color 0.28s ease;
    }

    .spicetify-cover-art-frame:hover {
      transform: translateY(-4px) scale(1.02);
      border-color: var(--tok-keyword);
      box-shadow:
        0 24px 58px rgba(0, 0, 0, 0.82),
        0 0 calc(46px * var(--ide-glow-mult, 1)) color-mix(in srgb, var(--tok-keyword) 38%, transparent),
        0 0 calc(78px * var(--ide-glow-mult, 1)) color-mix(in srgb, var(--tok-method) 20%, transparent);
    }

    .spicetify-cover-art-img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }

    .spicetify-cover-art-overlay {
      position: absolute;
      inset: 0;
      background: radial-gradient(circle, rgba(0, 0, 0, 0.45) 0%, rgba(0, 0, 0, 0.15) 100%);
      display: flex;
      align-items: center;
      justify-content: center;
      opacity: 0;
      transition: opacity 0.2s ease;
      font-size: 13px;
      font-weight: 700;
      color: #fff;
    }

    .spicetify-cover-art-frame:hover .spicetify-cover-art-overlay { opacity: 1; }

    .spicetify-cover-showcase-meta {
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 0 4px;
    }

    .spicetify-cover-meta-left {
      flex: 1;
      min-width: 0;
      text-align: left;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .spicetify-cover-showcase-title {
      font-size: clamp(15px, 1.3vw, 20px);
      font-weight: 800;
      color: #ffffff;
      line-height: 1.25;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .spicetify-cover-showcase-artist {
      font-size: clamp(12px, 1.05vw, 15px);
      font-weight: 600;
      color: rgba(255, 255, 255, 0.85);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .spicetify-cover-showcase-album {
      font-size: 11px;
      color: rgba(255, 255, 255, 0.65);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .spicetify-cover-controls {
      width: 100%;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .spicetify-cover-scrubber-wrap {
      width: 100%;
      display: flex;
      flex-direction: column;
      gap: 5px;
    }

    .spicetify-cover-scrubber {
      -webkit-appearance: none;
      appearance: none;
      width: 100%;
      height: 5px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.2);
      outline: none;
      cursor: pointer;
    }

    .spicetify-cover-times {
      display: flex;
      align-items: center;
      justify-content: space-between;
      width: 100%;
      font-size: 11px;
      color: rgba(255, 255, 255, 0.65);
      font-variant-numeric: tabular-nums;
    }

    .spicetify-cover-badge {
      font-size: 9px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      padding: 1px 6px;
      background: rgba(255, 255, 255, 0.12);
      border-radius: 4px;
      color: rgba(255, 255, 255, 0.88);
    }

    .spicetify-cover-main-transport {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 24px;
      width: 100%;
    }

    .spicetify-cover-trans-btn {
      background: transparent;
      border: none;
      color: #fff;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 6px;
      border-radius: 50%;
      transition: transform 0.15s ease, color 0.15s ease;
    }

    .spicetify-cover-trans-btn:hover {
      color: var(--tok-keyword);
      transform: scale(1.12);
    }

    .spicetify-cover-trans-btn.is-play-main {
      width: 48px;
      height: 48px;
      background: rgba(255, 255, 255, 0.16);
      border: 1px solid rgba(255, 255, 255, 0.25);
    }

    .spicetify-cover-sub-transport {
      display: flex;
      align-items: center;
      justify-content: space-around;
      width: 100%;
      padding-top: 6px;
      border-top: 1px solid rgba(255, 255, 255, 0.08);
    }

    .spicetify-cover-sub-btn {
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(255, 255, 255, 0.14);
      color: rgba(255, 255, 255, 0.85);
      border-radius: 10px;
      padding: 5px 10px;
      font-size: 11px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 5px;
    }

    .spicetify-cover-sub-btn.is-active {
      background: linear-gradient(
        135deg,
        color-mix(in srgb, var(--tok-keyword) 50%, transparent) 0%,
        color-mix(in srgb, var(--tok-method) 40%, transparent) 100%
      );
      border-color: color-mix(in srgb, var(--tok-keyword) 65%, rgba(255, 255, 255, 0.55));
      color: #fff;
    }

    #spicetify-ide-player-dock {
      position: fixed;
      bottom: 18px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 9995;
      width: min(92vw, 860px);
      background: rgba(10, 10, 18, 0.82);
      backdrop-filter: blur(18px);
      border: 1px solid rgba(255, 255, 255, 0.16);
      border-radius: 16px;
      padding: 8px 14px;
      display: flex;
      flex-direction: column;
      gap: 6px;
      box-shadow: 0 12px 36px rgba(0, 0, 0, 0.55);
    }

    #spicetify-ide-visualizer-root.has-cover-showcase #spicetify-ide-player-dock {
      display: none !important;
    }

    .spicetify-dock-scrubber-row {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 11px;
      color: rgba(255, 255, 255, 0.7);
      font-variant-numeric: tabular-nums;
    }

    .spicetify-dock-slider {
      flex: 1;
      height: 4px;
      border-radius: 999px;
      cursor: pointer;
    }

    .spicetify-dock-main-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
    }

    .spicetify-dock-track {
      display: flex;
      align-items: center;
      gap: 10px;
      min-width: 0;
      flex: 1;
    }

    .spicetify-dock-art {
      width: 36px;
      height: 36px;
      border-radius: 8px;
      object-fit: cover;
      background: rgba(255, 255, 255, 0.08);
      flex-shrink: 0;
    }

    .spicetify-dock-meta {
      min-width: 0;
      display: flex;
      flex-direction: column;
    }

    .spicetify-dock-title {
      font-size: 12px;
      font-weight: 700;
      color: #fff;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .spicetify-dock-artist {
      font-size: 11px;
      color: rgba(255, 255, 255, 0.68);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .spicetify-dock-transport,
    .spicetify-dock-extra-controls {
      display: flex;
      align-items: center;
      gap: 5px;
    }

    .spicetify-dock-btn {
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(255, 255, 255, 0.14);
      color: #e2e8f0;
      border-radius: 999px;
      padding: 4px 9px;
      font-size: 11px;
      font-family: inherit;
      cursor: pointer;
    }

    .spicetify-dock-btn:hover {
      background: rgba(255, 255, 255, 0.18);
      color: #fff;
    }

    .spicetify-dock-btn.is-active {
      background: linear-gradient(135deg, var(--tok-keyword), var(--tok-method));
      color: #fff;
      border-color: rgba(255, 255, 255, 0.45);
    }

    #spicetify-ide-player-dock.is-minimized .spicetify-dock-scrubber-row,
    #spicetify-ide-player-dock.is-minimized .spicetify-dock-track {
      display: none;
    }

    #spicetify-ide-visualizer-root.is-active-line-only .spicetify-ide-line:not(.is-active-line),
    #spicetify-ide-visualizer-root.is-active-line-only .spicetify-ide-line:not(.is-active-line):hover {
      opacity: 0 !important;
      visibility: hidden !important;
      pointer-events: none !important;
      transition: none !important;
    }

    #spicetify-ide-visualizer-root.is-fullscreen.is-cursor-idle,
    #spicetify-ide-visualizer-root.is-fullscreen.is-cursor-idle * {
      cursor: none !important;
    }

    #spicetify-ide-visualizer-root.is-fullscreen #spicetify-ide-floating-pill {
      transition: opacity 0.25s ease;
    }

    #spicetify-ide-visualizer-root.is-fullscreen.is-cursor-idle #spicetify-ide-floating-pill {
      opacity: 0 !important;
      pointer-events: none !important;
    }

    .spicetify-ide-sync-hud {
      position: absolute;
      top: 22px;
      left: 50%;
      transform: translateX(-50%) translateY(-6px);
      z-index: 9996;
      pointer-events: none;
      padding: 5px 12px;
      border-radius: 999px;
      background: rgba(12, 8, 24, 0.85);
      border: 1px solid rgba(125, 207, 255, 0.35);
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.45);
      backdrop-filter: blur(8px);
      font-family: var(--sp-ide-font, monospace);
      font-size: 12px;
      font-weight: 600;
      letter-spacing: 0.03em;
      color: var(--tok-keyword, #7dcfff);
      opacity: 0;
      transition: opacity 0.2s ease, transform 0.2s ease;
      white-space: nowrap;
    }

    .spicetify-ide-sync-hud.is-visible {
      opacity: 1;
      transform: translateX(-50%) translateY(0);
    }

    .spicetify-ide-progress-hairline {
      position: absolute;
      left: 0;
      bottom: 0;
      height: calc(2px + 1px * var(--song-energy, 0));
      width: 0%;
      z-index: 8;
      pointer-events: none;
      background: linear-gradient(90deg, var(--tok-keyword, #ff4fa8), var(--tok-method, #ff9933));
      opacity: calc(0.65 + 0.30 * var(--song-energy, 0));
      box-shadow: 0 0 calc(8px * var(--song-energy, 0)) var(--tok-keyword, #ff4fa8);
      transition: width 0.12s linear;
    }

    .spicetify-ide-lyrics-status {
      position: absolute;
      left: 50%;
      top: 50%;
      transform: translate(-50%, -50%);
      z-index: 5;
      pointer-events: none;
      padding: 7px 14px;
      border-radius: 999px;
      background: rgba(10, 8, 22, 0.78);
      border: 1px solid rgba(255, 255, 255, 0.14);
      color: rgba(255, 255, 255, 0.72);
      font-family: var(--sp-ide-font);
      font-size: 12px;
      opacity: 0;
      transition: opacity 0.25s ease;
      white-space: nowrap;
    }

    .spicetify-ide-lyrics-status.is-visible {
      opacity: 1;
    }

    #spicetify-ide-settings-panel,
    .spicetify-ide-command-palette {
      --m3-font: "Segoe UI Variable Text", "Roboto", "Inter", system-ui, -apple-system, sans-serif;
      --m3-primary: color-mix(in srgb, var(--tok-keyword, #d0bcff) 64%, #eaddff);
      --m3-on-primary: #1c1028;
      --m3-primary-container: color-mix(in srgb, var(--tok-keyword, #d0bcff) 28%, #2e283a);
      --m3-on-primary-container: color-mix(in srgb, var(--tok-keyword, #d0bcff) 28%, #f4eeff);
      --m3-secondary-container: color-mix(in srgb, var(--tok-keyword, #d0bcff) 24%, #353042);
      --m3-on-secondary-container: #f3edff;
      --m3-surface: color-mix(in srgb, var(--tok-keyword, #d0bcff) 4%, #141218);
      --m3-surface-low: color-mix(in srgb, var(--tok-keyword, #d0bcff) 6%, #1b1921);
      --m3-surface-container: color-mix(in srgb, var(--tok-keyword, #d0bcff) 8%, #211f29);
      --m3-surface-high: color-mix(in srgb, var(--tok-keyword, #d0bcff) 11%, #2b2934);
      --m3-surface-highest: color-mix(in srgb, var(--tok-keyword, #d0bcff) 14%, #363340);
      --m3-on-surface: #e6e1e9;
      --m3-on-surface-variant: #cac4d0;
      --m3-outline: rgba(147, 143, 153, 0.45);
      --m3-outline-variant: rgba(202, 196, 208, 0.14);
      --m3-error-container: rgba(140, 29, 24, 0.72);
      --m3-on-error-container: #f9dedc;
      --m3-ease: cubic-bezier(0.2, 0, 0, 1);
    }

    #spicetify-ide-settings-panel {
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      width: 500px;
      max-width: 92vw;
      max-height: 85vh;
      background: var(--m3-surface);
      border: 1px solid var(--m3-outline-variant);
      border-radius: 28px;
      box-shadow: 0 14px 40px rgba(0, 0, 0, 0.56), 0 28px 72px rgba(0, 0, 0, 0.46);
      z-index: 10001;
      display: none;
      flex-direction: column;
      overflow: hidden;
      font-family: var(--m3-font);
      color: var(--m3-on-surface);
    }

    .spicetify-settings-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 16px 20px 12px 22px;
      background: var(--m3-surface);
    }

    .spicetify-settings-title {
      font-size: 18px;
      font-weight: 600;
      letter-spacing: -0.015em;
      color: var(--m3-on-surface);
      margin: 0;
    }

    .spicetify-settings-close-btn {
      width: 34px;
      height: 34px;
      border-radius: 999px;
      border: none;
      background: var(--m3-surface-high);
      color: var(--m3-on-surface-variant);
      font-size: 14px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: background 0.16s var(--m3-ease), color 0.16s var(--m3-ease);
    }

    .spicetify-settings-close-btn:hover {
      background: var(--m3-surface-highest);
      color: var(--m3-on-surface);
    }

    .spicetify-settings-toolbar {
      display: flex;
      flex-direction: column;
      gap: 10px;
      padding: 4px 20px 12px;
      border-bottom: 1px solid var(--m3-outline-variant);
      background: var(--m3-surface);
      flex-shrink: 0;
    }

    .spicetify-settings-search-wrap {
      position: relative;
      display: flex;
      align-items: center;
    }

    .spicetify-settings-search {
      width: 100%;
      box-sizing: border-box;
      background: var(--m3-surface-high);
      border: 1.5px solid transparent;
      border-radius: 999px;
      padding: 9px 36px 9px 15px;
      color: var(--m3-on-surface);
      font-family: var(--m3-font);
      font-size: 12.5px;
      outline: none;
      transition: border-color 0.16s var(--m3-ease), background 0.16s var(--m3-ease);
    }

    .spicetify-settings-search::placeholder {
      color: rgba(202, 196, 208, 0.56);
    }

    .spicetify-settings-search:focus {
      border-color: var(--m3-primary);
      background: var(--m3-surface-highest);
    }

    .spicetify-settings-search-clear {
      position: absolute;
      right: 8px;
      width: 24px;
      height: 24px;
      border-radius: 999px;
      background: rgba(230, 225, 233, 0.12);
      border: none;
      color: var(--m3-on-surface-variant);
      cursor: pointer;
      font-size: 11px;
      padding: 0;
      display: none;
      align-items: center;
      justify-content: center;
    }

    .spicetify-settings-search-clear.is-visible { display: inline-flex; }

    .spicetify-settings-cat-pills {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }

    .spicetify-cat-pill {
      background: var(--m3-surface-container);
      border: none;
      color: var(--m3-on-surface-variant);
      font-family: var(--m3-font);
      font-size: 11px;
      font-weight: 600;
      padding: 5px 12px;
      border-radius: 999px;
      cursor: pointer;
      transition: background 0.16s var(--m3-ease), color 0.16s var(--m3-ease);
    }

    .spicetify-cat-pill:hover {
      background: var(--m3-surface-high);
      color: var(--m3-on-surface);
    }

    .spicetify-cat-pill.is-active {
      background: var(--m3-secondary-container);
      color: var(--m3-on-secondary-container);
    }

    .spicetify-settings-empty {
      display: none;
      text-align: center;
      padding: 20px 14px;
      font-size: 12px;
      color: var(--m3-on-surface-variant);
      border: 1px dashed var(--m3-outline);
      border-radius: 16px;
      background: var(--m3-surface-low);
    }

    .spicetify-settings-empty.is-visible { display: block; }

    .spicetify-settings-body {
      padding: 14px 18px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 12px;
      scrollbar-width: thin;
      scrollbar-color: rgba(202, 196, 208, 0.24) transparent;
    }

    .spicetify-settings-section {
      background: var(--m3-surface-container);
      border: none;
      border-radius: 20px;
      padding: 13px 14px;
    }

    .spicetify-settings-section-title {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-size: 12px;
      font-weight: 600;
      color: var(--m3-primary);
      letter-spacing: 0.02em;
      margin-bottom: 10px;
      cursor: pointer;
      user-select: none;
    }

    .spicetify-settings-section.is-collapsed .spicetify-settings-section-title {
      margin-bottom: 0;
    }

    .spicetify-settings-section.is-collapsed .spicetify-settings-section-body {
      display: none;
    }

    .spicetify-section-title-right {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 10px;
      color: var(--m3-on-surface-variant);
      font-weight: 600;
    }

    .spicetify-section-badge {
      background: var(--m3-surface-high);
      padding: 2px 9px;
      border-radius: 999px;
      max-width: 150px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .spicetify-section-chevron {
      transition: transform 0.2s var(--m3-ease);
      font-size: 11px;
    }

    .spicetify-settings-section.is-collapsed .spicetify-section-chevron {
      transform: rotate(-90deg);
    }

    .spicetify-settings-row {
      margin-bottom: 10px;
      background: var(--m3-surface-low);
      padding: 10px 12px;
      border-radius: 14px;
      transition: max-height 0.22s var(--m3-ease), opacity 0.18s ease, margin 0.18s ease;
    }

    .spicetify-settings-row.is-collapsed {
      max-height: 0 !important;
      opacity: 0 !important;
      overflow: hidden !important;
      pointer-events: none !important;
      margin-bottom: 0 !important;
      padding-top: 0 !important;
      padding-bottom: 0 !important;
    }

    .spicetify-settings-row:last-child {
      margin-bottom: 0;
    }

    .spicetify-neon-status-pill {
      display: inline-block;
      font-size: 10px;
      font-weight: 600;
      padding: 2px 8px;
      border-radius: 999px;
      margin-left: 6px;
      background: var(--m3-surface-high);
      color: var(--m3-on-surface-variant);
    }

    .spicetify-neon-status-pill.is-active {
      background: var(--m3-secondary-container);
      color: var(--m3-on-secondary-container);
    }

    .spicetify-neon-style-glyph {
      display: inline-block;
      width: 10px;
      height: 10px;
      border-radius: 50%;
      flex-shrink: 0;
      margin-right: 5px;
      vertical-align: -1px;
      box-sizing: border-box;
    }

    .spicetify-neon-style-glyph[data-glyph="steady"] {
      border: 2px solid var(--neon-glow, var(--tok-keyword));
    }

    .spicetify-neon-style-glyph[data-glyph="breathe"] {
      background: radial-gradient(circle, #fff 0%, var(--neon-glow, var(--tok-keyword)) 55%, transparent 100%);
    }

    .spicetify-neon-style-glyph[data-glyph="orbit"] {
      background: conic-gradient(from 0deg, transparent 55%, var(--neon-glow, var(--tok-keyword)) 85%, #fff 100%);
      border: 1px solid rgba(255, 255, 255, 0.25);
    }

    .spicetify-neon-style-glyph[data-glyph="dual-orbit"] {
      background: conic-gradient(from 0deg, var(--neon-glow, var(--tok-keyword)) 0deg 65deg, transparent 70deg 180deg, var(--neon-glow-alt, var(--tok-method)) 180deg 245deg, transparent 250deg 360deg);
    }

    .spicetify-neon-style-glyph[data-glyph="pulse"] {
      border: 2px solid var(--neon-glow, var(--tok-keyword));
      box-shadow: inset 0 0 0 2px rgba(255, 255, 255, 0.5);
    }

    .spicetify-neon-style-glyph[data-glyph="sweep"] {
      border-radius: 3px;
      height: 6px;
      background: linear-gradient(90deg, transparent, var(--neon-glow, var(--tok-keyword)), #fff, var(--neon-glow-alt, var(--tok-method)), transparent);
    }

    .spicetify-neon-style-glyph[data-glyph="corners"] {
      border-radius: 2px;
      background:
        radial-gradient(circle at 2px 2px, var(--neon-glow, var(--tok-keyword)) 1.6px, transparent 2px),
        radial-gradient(circle at 8px 2px, var(--neon-glow-alt, var(--tok-method)) 1.6px, transparent 2px),
        radial-gradient(circle at 8px 8px, var(--neon-glow, var(--tok-keyword)) 1.6px, transparent 2px),
        radial-gradient(circle at 2px 8px, var(--neon-glow-alt, var(--tok-method)) 1.6px, transparent 2px);
    }

    .spicetify-neon-style-glyph[data-glyph="prism"] {
      background: conic-gradient(#ff4fa8, #fede5d, #38e8ff, #8b5cf6, #ff4fa8);
    }

    .spicetify-neon-color-swatch {
      display: inline-block;
      width: 14px;
      height: 10px;
      border-radius: 999px;
      margin-right: 5px;
      vertical-align: -1px;
      border: 1px solid rgba(255, 255, 255, 0.28);
      flex-shrink: 0;
    }

    .spicetify-neon-color-swatch[data-swatch="contrast"] {
      background: linear-gradient(135deg, var(--contrast-glow, #38e8ff) 0% 50%, var(--contrast-glow-alt, #ff4fa8) 50% 100%);
    }

    .spicetify-neon-color-swatch[data-swatch="theme"] {
      background: linear-gradient(135deg, var(--tok-keyword, #ff4fa8) 0% 50%, var(--tok-method, #ff9933) 50% 100%);
    }

    .spicetify-reset-danger-btn {
      background: rgba(140, 29, 24, 0.28);
      border: none;
      color: var(--m3-on-error-container);
      font-family: var(--m3-font);
      font-size: 12px;
      font-weight: 600;
      padding: 8px 16px;
      border-radius: 999px;
      cursor: pointer;
      transition: background 0.16s var(--m3-ease), color 0.16s var(--m3-ease);
    }

    .spicetify-reset-danger-btn:hover {
      background: var(--m3-error-container);
      color: #ffffff;
    }

    .spicetify-settings-done-btn {
      background: var(--m3-primary);
      border: none;
      color: var(--m3-on-primary);
      font-family: var(--m3-font);
      font-size: 12px;
      font-weight: 600;
      padding: 8px 20px;
      border-radius: 999px;
      cursor: pointer;
      transition: background 0.16s var(--m3-ease);
    }

    .spicetify-settings-done-btn:hover {
      background: color-mix(in srgb, #ffffff 10%, var(--m3-primary));
    }

    .spicetify-settings-label-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      font-size: 12.5px;
      font-weight: 500;
      color: var(--m3-on-surface);
      margin-bottom: 7px;
    }

    .spicetify-settings-btn-group {
      display: flex;
      flex-wrap: wrap;
      gap: 5px;
      background: var(--m3-surface-container);
      padding: 4px;
      border-radius: 16px;
      border: 1px solid var(--m3-outline-variant);
    }

    .spicetify-group-btn {
      background: transparent;
      border: none;
      color: var(--m3-on-surface-variant);
      font-family: var(--m3-font);
      font-size: 11.5px;
      font-weight: 500;
      padding: 6px 11px;
      border-radius: 999px;
      cursor: pointer;
      transition: background 0.16s var(--m3-ease), color 0.16s var(--m3-ease);
    }

    .spicetify-group-btn:hover {
      background: rgba(230, 225, 233, 0.08);
      color: var(--m3-on-surface);
    }

    .spicetify-group-btn.is-active {
      background: var(--m3-secondary-container);
      color: var(--m3-on-secondary-container);
      font-weight: 600;
    }

    .spicetify-settings-slider {
      -webkit-appearance: none;
      appearance: none;
      width: 100%;
      height: 6px;
      border-radius: 999px;
      background: var(--m3-surface-highest);
      outline: none;
      accent-color: var(--m3-primary);
      cursor: pointer;
      margin: 4px 0;
    }

    .spicetify-settings-slider::-webkit-slider-thumb {
      -webkit-appearance: none;
      appearance: none;
      width: 18px;
      height: 18px;
      border-radius: 999px;
      background: var(--m3-primary);
      border: 2px solid var(--m3-surface-low);
      box-shadow: 0 1px 4px rgba(0, 0, 0, 0.4);
      cursor: pointer;
      transition: transform 0.14s var(--m3-ease), box-shadow 0.14s var(--m3-ease);
    }

    .spicetify-settings-slider::-webkit-slider-thumb:hover {
      transform: scale(1.1);
      box-shadow: 0 0 0 6px color-mix(in srgb, var(--m3-primary) 20%, transparent);
    }

    .spicetify-keybinds-list {
      display: flex;
      flex-direction: column;
      gap: 6px;
      margin-top: 4px;
    }

    .spicetify-keybind-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 8px 12px;
      background: var(--m3-surface-container);
      border-radius: 14px;
      font-size: 12px;
    }

    .spicetify-keybind-action {
      color: var(--m3-on-surface);
      font-weight: 500;
    }

    .spicetify-keybind-badge {
      background: var(--m3-surface-highest);
      border: 1px solid var(--m3-outline-variant);
      color: var(--m3-primary);
      font-family: var(--sp-ide-font);
      font-size: 11px;
      font-weight: 700;
      padding: 5px 12px;
      border-radius: 999px;
      cursor: pointer;
      min-width: 68px;
      text-align: center;
      transition: background 0.16s var(--m3-ease), color 0.16s var(--m3-ease);
    }

    .spicetify-keybind-badge:hover {
      background: var(--m3-secondary-container);
      color: var(--m3-on-secondary-container);
    }

    .spicetify-keybind-badge.is-recording {
      background: var(--m3-primary) !important;
      color: var(--m3-on-primary) !important;
      border-color: transparent !important;
      animation: keybindPulse 0.8s infinite alternate;
      font-weight: 700;
    }

    @keyframes keybindPulse {
      0% { box-shadow: 0 0 0 2px color-mix(in srgb, var(--m3-primary) 35%, transparent); }
      100% { box-shadow: 0 0 0 6px color-mix(in srgb, var(--m3-primary) 45%, transparent); }
    }

    .spicetify-settings-footer {
      padding: 12px 20px 16px;
      border-top: 1px solid var(--m3-outline-variant);
      background: var(--m3-surface);
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .spicetify-preset-actions {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }

    .spicetify-preset-btn {
      flex: 1;
      min-width: 110px;
      background: var(--m3-surface-high);
      border: none;
      color: var(--m3-on-surface);
      font-family: var(--m3-font);
      font-size: 12px;
      font-weight: 600;
      padding: 8px 14px;
      border-radius: 999px;
      cursor: pointer;
      transition: background 0.16s var(--m3-ease), color 0.16s var(--m3-ease);
    }

    .spicetify-preset-btn:hover {
      background: var(--m3-secondary-container);
      color: var(--m3-on-secondary-container);
    }

    .spicetify-preset-btn.is-primary {
      background: var(--m3-primary);
      color: var(--m3-on-primary);
    }

    .spicetify-preset-import-box {
      display: none;
      flex-direction: column;
      gap: 8px;
      margin-top: 10px;
    }

    .spicetify-preset-import-box.is-open { display: flex; }

    .spicetify-preset-textarea {
      width: 100%;
      box-sizing: border-box;
      resize: vertical;
      min-height: 76px;
      background: var(--m3-surface-container);
      border: 1px solid var(--m3-outline-variant);
      border-radius: 14px;
      padding: 8px 11px;
      color: var(--m3-on-surface);
      font-family: var(--sp-ide-font);
      font-size: 11px;
      line-height: 1.4;
      outline: none;
    }

    .spicetify-preset-textarea:focus {
      border-color: var(--m3-primary);
    }

    .spicetify-preset-feedback {
      min-height: 16px;
      margin-top: 8px;
      font-size: 11px;
      color: var(--m3-on-surface-variant);
      transition: opacity 0.2s ease, color 0.2s ease;
    }

    .spicetify-preset-feedback.is-ok { color: #b7f3d0; }
    .spicetify-preset-feedback.is-err { color: #f9dedc; }

    .spicetify-custom-bg-controls {
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin-top: 4px;
    }

    .spicetify-custom-bg-url-row {
      display: flex;
      gap: 6px;
      align-items: center;
    }

    .spicetify-custom-bg-url-input {
      flex: 1;
      min-width: 0;
      background: var(--m3-surface-high);
      border: 1px solid var(--m3-outline-variant);
      color: var(--m3-on-surface);
      border-radius: 12px;
      padding: 8px 11px;
      font-size: 11.5px;
      outline: none;
    }

    .spicetify-custom-bg-actions {
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
    }

    .spicetify-custom-bg-btn {
      background: var(--m3-surface-high);
      border: none;
      color: var(--m3-on-surface);
      font-size: 11.5px;
      font-weight: 500;
      padding: 6px 12px;
      border-radius: 999px;
      cursor: pointer;
    }

    .spicetify-custom-bg-btn:hover {
      background: var(--m3-secondary-container);
      color: var(--m3-on-secondary-container);
    }

    .spicetify-vibe-preset-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 7px;
      width: 100%;
    }

    .spicetify-vibe-btn {
      display: flex;
      align-items: center;
      gap: 7px;
      padding: 8px 10px;
      border-radius: 14px;
      border: 1px solid transparent;
      background: var(--m3-surface-high);
      color: var(--m3-on-surface);
      font-family: var(--m3-font);
      font-size: 11.5px;
      font-weight: 500;
      cursor: pointer;
      text-align: left;
      transition: background 0.16s var(--m3-ease), border-color 0.16s var(--m3-ease);
    }

    .spicetify-vibe-btn:hover {
      background: var(--m3-surface-highest);
    }

    .spicetify-vibe-btn.is-active {
      border-color: color-mix(in srgb, var(--m3-primary) 42%, transparent);
      background: var(--m3-secondary-container);
      color: var(--m3-on-secondary-container);
      font-weight: 600;
    }

    .spicetify-vibe-dot {
      width: 16px;
      height: 16px;
      border-radius: 999px;
      flex-shrink: 0;
      border: 1px solid rgba(255, 255, 255, 0.25);
    }

    .spicetify-vibe-name {
      flex: 1;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .spicetify-vibe-tag {
      font-size: 9.5px;
      font-weight: 600;
      padding: 2px 7px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.08);
      color: var(--m3-on-surface-variant);
      flex-shrink: 0;
    }

    .spicetify-ide-command-palette {
      position: fixed;
      inset: 0;
      z-index: 10005;
      display: none;
      align-items: flex-start;
      justify-content: center;
      padding-top: min(14vh, 110px);
      background: rgba(8, 7, 12, 0.62);
    }

    .spicetify-ide-command-palette.is-open { display: flex; }

    .spicetify-ide-command-palette-card {
      width: min(480px, calc(100% - 24px));
      max-height: min(68vh, 520px);
      display: flex;
      flex-direction: column;
      background: var(--m3-surface);
      border: 1px solid var(--m3-outline-variant);
      border-radius: 28px;
      box-shadow: 0 14px 40px rgba(0, 0, 0, 0.56), 0 28px 72px rgba(0, 0, 0, 0.48);
      overflow: hidden;
      font-family: var(--m3-font);
    }

    .spicetify-cp-input-wrap {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 14px 18px;
      border-bottom: 1px solid var(--m3-outline-variant);
      background: var(--m3-surface-low);
    }

    .spicetify-cp-input {
      flex: 1;
      background: transparent;
      border: none;
      outline: none;
      color: var(--m3-on-surface);
      font-size: 13.5px;
      font-weight: 500;
    }

    .spicetify-cp-esc {
      font-size: 10px;
      font-weight: 600;
      padding: 3px 8px;
      border-radius: 999px;
      background: var(--m3-surface-highest);
      color: var(--m3-on-surface-variant);
    }

    .spicetify-cp-list {
      overflow-y: auto;
      padding: 8px;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .spicetify-cp-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      width: 100%;
      text-align: left;
      background: transparent;
      border: none;
      border-radius: 999px;
      padding: 9px 14px;
      color: var(--m3-on-surface);
      font-size: 12.5px;
      cursor: pointer;
    }

    .spicetify-cp-item:hover,
    .spicetify-cp-item.is-selected {
      background: var(--m3-secondary-container);
      color: var(--m3-on-secondary-container);
    }

    .spicetify-cp-item-left {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
    }

    .spicetify-cp-cat {
      font-size: 10px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      padding: 3px 8px;
      border-radius: 999px;
      background: var(--m3-surface-high);
      color: var(--m3-on-surface-variant);
      flex-shrink: 0;
    }

    .spicetify-cp-label {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .spicetify-cp-right {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      flex-shrink: 0;
    }

    .spicetify-cp-active-badge {
      font-size: 10px;
      font-weight: 600;
      padding: 2px 8px;
      border-radius: 999px;
      background: rgba(52, 211, 153, 0.18);
      color: #b7f3d0;
    }

    .spicetify-cp-keychip {
      font-family: var(--sp-ide-font);
      font-size: 10px;
      padding: 2px 8px;
      border-radius: 999px;
      background: var(--m3-surface-highest);
      color: var(--m3-on-surface-variant);
    }

    .spicetify-cp-empty {
      padding: 20px 12px;
      text-align: center;
      font-size: 12px;
      color: var(--m3-on-surface-variant);
    }

    #spicetify-ide-vignette {
      position: absolute;
      inset: 0;
      z-index: 3;
      pointer-events: none;
      background: radial-gradient(
        circle at 38% 50%,
        rgba(0, 0, 0, 0) 42%,
        rgba(4, 2, 9, 0.62) 86%,
        rgba(2, 1, 5, 0.90) 100%
      );
    }

    #spicetify-ide-visualizer-root.is-compact #spicetify-ide-floating-pill button[data-act="toggle-clean-feed"] {
      display: none !important;
    }

    #spicetify-ide-visualizer-root.is-clean-feed #spicetify-ide-floating-pill,
    #spicetify-ide-visualizer-root.is-clean-feed #spicetify-ide-cover-showcase,
    #spicetify-ide-visualizer-root.is-clean-feed #spicetify-ide-player-dock,
    #spicetify-ide-visualizer-root.is-clean-feed .spicetify-ide-progress-hairline,
    #spicetify-ide-visualizer-root.is-clean-feed .spicetify-ide-interlude,
    #spicetify-ide-visualizer-root.is-clean-feed .spicetify-ide-sync-hud,
    #spicetify-ide-visualizer-root.is-clean-feed .spicetify-ide-command-palette,
    #spicetify-ide-visualizer-root.is-clean-feed #spicetify-ide-frame-guide {
      display: none !important;
    }

    #spicetify-ide-visualizer-root.is-clean-feed .spicetify-ide-stage {
      padding-left: 0 !important;
      justify-content: center;
    }

    #spicetify-ide-visualizer-root.is-clean-feed,
    #spicetify-ide-visualizer-root.is-clean-feed * {
      cursor: none !important;
    }

    #spicetify-ide-visualizer-root.is-clean-feed #spicetify-ide-settings-panel,
    #spicetify-ide-visualizer-root.is-clean-feed #spicetify-ide-settings-panel * {
      cursor: auto !important;
    }

    #spicetify-ide-visualizer-root.is-clean-feed #spicetify-ide-settings-panel button,
    #spicetify-ide-visualizer-root.is-clean-feed #spicetify-ide-settings-panel input[type="range"] {
      cursor: pointer !important;
    }

    #spicetify-ide-visualizer-root.is-clean-feed .spicetify-ide-line {
      pointer-events: none !important;
    }

    #spicetify-ide-visualizer-root.is-solid-backdrop {
      transition: none !important;
    }

    #spicetify-ide-visualizer-root[data-backdrop="black"] {
      background: #000000 !important;
      background-color: #000000 !important;
    }

    #spicetify-ide-visualizer-root[data-backdrop="green"] {
      background: #00ff00 !important;
      background-color: #00ff00 !important;
    }

    #spicetify-ide-visualizer-root[data-backdrop="blue"] {
      background: #0000ff !important;
      background-color: #0000ff !important;
    }

    #spicetify-ide-visualizer-root.is-solid-backdrop #spicetify-ide-canvas,
    #spicetify-ide-visualizer-root.is-solid-backdrop #spicetify-ide-vignette {
      display: none !important;
    }

    #spicetify-ide-visualizer-root[data-backdrop="black"] .spicetify-ide-line,
    #spicetify-ide-visualizer-root[data-backdrop="black"] .spicetify-ide-line.is-active-line {
      background: transparent !important;
      box-shadow: none !important;
    }

    #spicetify-ide-visualizer-root[data-backdrop="green"] .spicetify-ide-line,
    #spicetify-ide-visualizer-root[data-backdrop="green"] .spicetify-ide-line.is-active-line,
    #spicetify-ide-visualizer-root[data-backdrop="blue"] .spicetify-ide-line,
    #spicetify-ide-visualizer-root[data-backdrop="blue"] .spicetify-ide-line.is-active-line {
      background: transparent !important;
      box-shadow: none !important;
      filter: none !important;
      transition: none !important;
    }

    #spicetify-ide-visualizer-root[data-backdrop="green"] .spicetify-code-token,
    #spicetify-ide-visualizer-root[data-backdrop="blue"] .spicetify-code-token,
    #spicetify-ide-visualizer-root[data-backdrop="green"] .spicetify-code-token.active-word,
    #spicetify-ide-visualizer-root[data-backdrop="blue"] .spicetify-code-token.active-word,
    #spicetify-ide-visualizer-root[data-backdrop="green"] .spicetify-code-token.is-typing,
    #spicetify-ide-visualizer-root[data-backdrop="blue"] .spicetify-code-token.is-typing {
      text-shadow: 0 1px 2px rgba(0, 0, 0, 0.85) !important;
      box-shadow: none !important;
      filter: none !important;
    }

    #spicetify-ide-visualizer-root[data-backdrop="green"] .spicetify-tw-caret,
    #spicetify-ide-visualizer-root[data-backdrop="blue"] .spicetify-tw-caret {
      box-shadow: none !important;
    }

    #spicetify-ide-visualizer-root[data-backdrop="vignette"] #spicetify-ide-canvas {
      opacity: 0.72;
    }

    #spicetify-ide-visualizer-root[data-backdrop="vignette"] #spicetify-ide-vignette {
      background: radial-gradient(
        ellipse at center,
        rgba(0, 0, 0, 0) 24%,
        rgba(2, 1, 6, 0.74) 76%,
        rgba(0, 0, 0, 0.96) 100%
      );
    }

    #spicetify-ide-frame-guide {
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      width: var(--edit-frame-w);
      height: var(--edit-frame-h);
      border: 1px dashed rgba(255, 255, 255, 0.28);
      border-radius: 6px;
      box-shadow: 0 0 0 9999px rgba(0, 0, 0, 0.32);
      pointer-events: none;
      z-index: 4;
      display: none;
      box-sizing: border-box;
    }

    #spicetify-ide-visualizer-root.has-frame-ratio.show-frame-guide:not(.is-clean-feed):not(.is-compact) #spicetify-ide-frame-guide {
      display: block;
    }

    #spicetify-ide-visualizer-root.is-solid-backdrop #spicetify-ide-frame-guide {
      box-shadow: none !important;
      border-color: rgba(255, 255, 255, 0.65);
    }

    .spicetify-frame-guide-label {
      position: absolute;
      top: 8px;
      right: 10px;
      font-family: var(--sp-ide-font);
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.08em;
      color: rgba(255, 255, 255, 0.72);
      background: rgba(0, 0, 0, 0.5);
      padding: 2px 7px;
      border-radius: 4px;
      white-space: nowrap;
    }

    #spicetify-ide-visualizer-root.has-frame-ratio:not(.is-compact) .spicetify-ide-stage {
      padding-left: 0 !important;
      justify-content: center !important;
    }

    #spicetify-ide-visualizer-root.has-frame-ratio:not(.is-compact) .spicetify-ide-plane {
      width: min(94%, var(--edit-plane-max-w, 1300px)) !important;
      max-width: var(--edit-plane-max-w, 1300px) !important;
      padding-left: 16px !important;
      padding-right: 16px !important;
      box-sizing: border-box;
      margin: 0 auto;
    }

    #spicetify-ide-visualizer-root.has-frame-ratio:not(.is-compact) .spicetify-ide-line {
      max-width: 100%;
      box-sizing: border-box;
      margin-left: 0;
    }

    .spicetify-ide-custom-bg {
      position: absolute;
      inset: 0;
      z-index: 0;
      overflow: hidden;
      pointer-events: none;
      display: none;
      background: #06030a;
    }

    #spicetify-ide-visualizer-root[data-backdrop="custom"].has-custom-bg .spicetify-ide-custom-bg,
    #spicetify-ide-visualizer-root[data-backdrop="artwork"].has-custom-bg .spicetify-ide-custom-bg,
    #spicetify-ide-visualizer-root[data-backdrop="artwork"].has-artwork-bg .spicetify-ide-custom-bg,
    #spicetify-ide-visualizer-root.is-kinetic-mode.has-artwork-bg:not([data-backdrop="custom"]):not(.is-solid-backdrop) .spicetify-ide-custom-bg,
    #spicetify-ide-visualizer-root.is-immersive-mode.has-artwork-bg:not([data-backdrop="custom"]):not(.is-solid-backdrop) .spicetify-ide-custom-bg {
      display: block;
    }

    #spicetify-ide-visualizer-root.is-kinetic-mode.has-artwork-bg:not([data-backdrop="custom"]):not(.is-solid-backdrop):not(.is-compact) #spicetify-ide-canvas,
    #spicetify-ide-visualizer-root.is-immersive-mode.has-artwork-bg:not([data-backdrop="custom"]):not(.is-solid-backdrop):not(.is-compact) #spicetify-ide-canvas {
      display: none !important;
    }

    @keyframes spicetifyKenBurnsDrift {
      0% { transform: scale(1.03); }
      100% { transform: scale(1.08); }
    }

    #spicetify-ide-visualizer-root[data-backdrop="artwork"].has-artwork-bg:not(.is-solid-backdrop):not(.is-compact) .spicetify-ide-custom-bg::after,
    #spicetify-ide-visualizer-root[data-backdrop="custom"].has-custom-bg:not(.is-solid-backdrop):not(.is-compact) .spicetify-ide-custom-bg::after,
    #spicetify-ide-visualizer-root.is-kinetic-mode.has-artwork-bg:not([data-backdrop="custom"]):not(.is-solid-backdrop):not(.is-compact) .spicetify-ide-custom-bg::after,
    #spicetify-ide-visualizer-root.is-immersive-mode.has-artwork-bg:not([data-backdrop="custom"]):not(.is-solid-backdrop):not(.is-compact) .spicetify-ide-custom-bg::after {
      content: "";
      position: absolute;
      inset: 0;
      background:
        linear-gradient(180deg, rgba(4, 3, 10, 0.56) 0%, rgba(4, 3, 10, 0.18) 28%, rgba(4, 3, 10, 0.28) 72%, rgba(4, 3, 10, 0.68) 100%),
        radial-gradient(circle at 50% 45%, rgba(8, 10, 18, var(--art-scrim-center, 0.28)) 0%, rgba(5, 7, 13, var(--art-scrim-edge, 0.68)) 100%);
      pointer-events: none;
      z-index: 1;
    }

    #spicetify-ide-visualizer-root.has-ken-burns:not(.is-compact):not(.is-solid-backdrop) .spicetify-ide-custom-bg-img {
      animation: spicetifyKenBurnsDrift 34s ease-in-out infinite alternate;
    }

    #spicetify-ide-visualizer-root.is-paused .spicetify-ide-custom-bg-img {
      animation-play-state: paused !important;
    }

    #spicetify-ide-visualizer-root.is-kinetic-mode.has-artwork-bg:not([data-backdrop="custom"]):not(.is-solid-backdrop):not(.is-compact):not(.has-ken-burns) .spicetify-ide-custom-bg-img,
    #spicetify-ide-visualizer-root.is-immersive-mode.has-artwork-bg:not([data-backdrop="custom"]):not(.is-solid-backdrop):not(.is-compact):not(.has-ken-burns) .spicetify-ide-custom-bg-img {
      transform: scale(1.04) !important;
      transition: opacity 0.4s ease !important;
    }

    .spicetify-ide-custom-bg-img,
    .spicetify-ide-custom-bg-video {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: none;
      will-change: transform, filter, opacity;
    }

    #spicetify-ide-visualizer-root[data-backdrop="simple"] {
      background: radial-gradient(circle at 50% 42%, rgba(28, 22, 46, 0.96) 0%, #090612 68%, #040208 100%) !important;
    }

    #spicetify-ide-visualizer-root[data-backdrop="simple"] #spicetify-ide-canvas,
    #spicetify-ide-visualizer-root[data-backdrop="custom"] #spicetify-ide-canvas {
      display: none !important;
    }

    #spicetify-ide-visualizer-root[data-backdrop="custom"] {
      background: #06030a !important;
    }

    #spicetify-ide-visualizer-root.is-cinematic-fx #spicetify-ide-vignette {
      transition: opacity 0.14s ease-out;
    }

    #spicetify-ide-visualizer-root.is-cinematic-fx .spicetify-ide-line.is-active-line {
      box-shadow:
        0 6px 26px rgba(0, 0, 0, 0.6),
        0 0 calc((20px + 16px * var(--cinematic-bass, 0)) * (1 + var(--song-energy, 0) * 0.35) * var(--ide-glow-mult, 1)) color-mix(in srgb, var(--tok-keyword) 24%, transparent),
        inset 0 0 18px rgba(255, 255, 255, 0.05);
    }

    #spicetify-ide-visualizer-root.is-cinematic-fx .spicetify-code-token.active-word {
      transform: translateY(calc(-1.5px - 1px * var(--cinematic-bass, 0))) scale(1.19);
      text-shadow:
        0 0 calc((12px + 6px * var(--cinematic-bass, 0)) * (1 + var(--song-energy, 0) * 0.35) * var(--ide-glow-mult, 1)) #ffffff,
        0 0 calc((22px + 12px * var(--cinematic-bass, 0)) * (1 + var(--song-energy, 0) * 0.35) * var(--ide-glow-mult, 1)) var(--tok-keyword),
        0 0 calc((34px + 16px * var(--cinematic-bass, 0)) * (1 + var(--song-energy, 0) * 0.35) * var(--ide-glow-mult, 1)) var(--tok-method);
    }

    @property --neon-angle {
      syntax: "<angle>";
      initial-value: 0deg;
      inherits: false;
    }

    @keyframes spicetifyNeonAngleSpin {
      from { --neon-angle: 0deg; }
      to { --neon-angle: 360deg; }
    }

    @keyframes spicetifyNeonBreathe {
      0%, 100% { opacity: 0.42; transform: scale(1); }
      50% { opacity: 1; transform: scale(1.008); }
    }

    @keyframes spicetifyNeonPulse {
      0%, 100% { opacity: 0.45; }
      35% { opacity: 1; }
    }

    @keyframes spicetifyNeonSweep {
      0% { background-position: 0% 50%; }
      100% { background-position: 100% 50%; }
    }

    @keyframes spicetifyNeonCorners {
      0%, 100% { opacity: 0.48; transform: scale3d(1, 1, 1); }
      50% { opacity: 0.98; transform: scale3d(1.015, 1.015, 1); }
    }

    #spicetify-ide-visualizer-root::before {
      content: "";
      position: absolute;
      inset: 0;
      pointer-events: none;
      z-index: 9993;
      opacity: 0;
      box-sizing: border-box;
      padding: 10px;
      border-radius: 2px;
      -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
      -webkit-mask-composite: xor;
      mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
      mask-composite: exclude;
      filter: blur(8px);
      transition: opacity 0.32s ease;
    }

    #spicetify-ide-visualizer-root[data-neon-border="vibrant"]:not(.is-compact)::before {
      padding: 16px;
      filter: blur(12px);
    }

    #spicetify-ide-visualizer-root::after {
      content: "";
      position: absolute;
      inset: 0;
      pointer-events: none;
      z-index: 9992;
      opacity: 0;
      transition: opacity 0.32s ease, box-shadow 0.25s ease;
    }

    #spicetify-ide-visualizer-root[data-neon-border="subtle"]:not(.is-compact)::after {
      opacity: calc(0.68 + 0.22 * var(--cinematic-bass, 0));
      box-shadow:
        inset 0 0 26px var(--neon-glow, var(--cursor-glow)),
        inset 0 0 64px var(--neon-glow-alt, var(--tok-method));
    }

    #spicetify-ide-visualizer-root[data-neon-border="vibrant"]:not(.is-compact)::after {
      opacity: calc(0.86 + 0.14 * var(--cinematic-bass, 0));
      box-shadow:
        inset 0 0 18px rgba(255, 255, 255, 0.26),
        inset 0 0 48px var(--neon-glow, var(--cursor-glow)),
        inset 0 0 112px var(--neon-glow-alt, var(--tok-method));
    }

    #spicetify-ide-visualizer-root[data-neon-border="subtle"][data-neon-style="breathe"]:not(.is-compact)::after,
    #spicetify-ide-visualizer-root[data-neon-border="vibrant"][data-neon-style="breathe"]:not(.is-compact)::after {
      animation: spicetifyNeonBreathe 4.2s ease-in-out infinite;
    }

    #spicetify-ide-visualizer-root[data-neon-border="subtle"][data-neon-style="pulse"]:not(.is-compact)::after,
    #spicetify-ide-visualizer-root[data-neon-border="vibrant"][data-neon-style="pulse"]:not(.is-compact)::after {
      animation: spicetifyNeonPulse 1.6s ease-in-out infinite;
    }

    #spicetify-ide-visualizer-root[data-neon-border="subtle"][data-neon-style="orbit"]:not(.is-compact)::after,
    #spicetify-ide-visualizer-root[data-neon-border="vibrant"][data-neon-style="orbit"]:not(.is-compact)::after,
    #spicetify-ide-visualizer-root[data-neon-border="subtle"][data-neon-style="dual-orbit"]:not(.is-compact)::after,
    #spicetify-ide-visualizer-root[data-neon-border="vibrant"][data-neon-style="dual-orbit"]:not(.is-compact)::after,
    #spicetify-ide-visualizer-root[data-neon-border="subtle"][data-neon-style="sweep"]:not(.is-compact)::after,
    #spicetify-ide-visualizer-root[data-neon-border="vibrant"][data-neon-style="sweep"]:not(.is-compact)::after,
    #spicetify-ide-visualizer-root[data-neon-border="subtle"][data-neon-style="corners"]:not(.is-compact)::after,
    #spicetify-ide-visualizer-root[data-neon-border="vibrant"][data-neon-style="corners"]:not(.is-compact)::after,
    #spicetify-ide-visualizer-root[data-neon-border="subtle"][data-neon-style="prism"]:not(.is-compact)::after,
    #spicetify-ide-visualizer-root[data-neon-border="vibrant"][data-neon-style="prism"]:not(.is-compact)::after {
      opacity: 0.42;
    }

    #spicetify-ide-visualizer-root[data-neon-border="subtle"][data-neon-style="orbit"]:not(.is-compact)::before,
    #spicetify-ide-visualizer-root[data-neon-border="vibrant"][data-neon-style="orbit"]:not(.is-compact)::before {
      opacity: 0.94;
      background: conic-gradient(from var(--neon-angle), transparent 0deg, transparent 210deg, var(--neon-glow-alt, var(--tok-method)) 278deg, var(--neon-glow, var(--cursor-glow)) 334deg, #ffffff 354deg, transparent 360deg);
      animation: spicetifyNeonAngleSpin 4.2s linear infinite;
    }

    #spicetify-ide-visualizer-root[data-neon-border="subtle"][data-neon-style="dual-orbit"]:not(.is-compact)::before,
    #spicetify-ide-visualizer-root[data-neon-border="vibrant"][data-neon-style="dual-orbit"]:not(.is-compact)::before {
      opacity: 0.92;
      background: conic-gradient(from var(--neon-angle), transparent 0deg, var(--neon-glow-alt, var(--tok-method)) 35deg, var(--neon-glow, var(--cursor-glow)) 68deg, #ffffff 82deg, transparent 105deg, transparent 180deg, var(--neon-glow-alt, var(--tok-method)) 215deg, var(--neon-glow, var(--cursor-glow)) 248deg, #ffffff 262deg, transparent 285deg, transparent 360deg);
      animation: spicetifyNeonAngleSpin 4.6s linear infinite;
    }

    #spicetify-ide-visualizer-root[data-neon-border="subtle"][data-neon-style="sweep"]:not(.is-compact)::before,
    #spicetify-ide-visualizer-root[data-neon-border="vibrant"][data-neon-style="sweep"]:not(.is-compact)::before {
      opacity: 0.92;
      background: linear-gradient(90deg, transparent 0%, var(--neon-glow-alt, var(--tok-method)) 28%, var(--neon-glow, var(--cursor-glow)) 50%, #ffffff 55%, var(--neon-glow-alt, var(--tok-method)) 74%, transparent 100%);
      background-size: 240% 100%;
      animation: spicetifyNeonSweep 3.4s ease-in-out infinite alternate;
    }

    #spicetify-ide-visualizer-root[data-neon-border="subtle"][data-neon-style="corners"]:not(.is-compact)::before,
    #spicetify-ide-visualizer-root[data-neon-border="vibrant"][data-neon-style="corners"]:not(.is-compact)::before {
      opacity: 0.92;
      background:
        radial-gradient(circle at 0% 0%, var(--neon-glow, var(--cursor-glow)) 0%, transparent 42%),
        radial-gradient(circle at 100% 0%, var(--neon-glow-alt, var(--tok-method)) 0%, transparent 42%),
        radial-gradient(circle at 100% 100%, var(--neon-glow, var(--cursor-glow)) 0%, transparent 42%),
        radial-gradient(circle at 0% 100%, var(--neon-glow-alt, var(--tok-method)) 0%, transparent 42%);
      animation: spicetifyNeonCorners 3.8s ease-in-out infinite;
    }

    #spicetify-ide-visualizer-root[data-neon-border="subtle"][data-neon-style="prism"]:not(.is-compact)::before,
    #spicetify-ide-visualizer-root[data-neon-border="vibrant"][data-neon-style="prism"]:not(.is-compact)::before {
      opacity: 0.92;
      background: conic-gradient(from var(--neon-angle), #ff4fa8, #ff9933, #fede5d, #2dd4bf, #38e8ff, #8b5cf6, #ff4fa8);
      animation: spicetifyNeonAngleSpin 5.0s linear infinite;
    }

    #spicetify-ide-visualizer-root[data-neon-border="subtle"][data-neon-style="pulse"]:not(.is-compact)::before,
    #spicetify-ide-visualizer-root[data-neon-border="vibrant"][data-neon-style="pulse"]:not(.is-compact)::before {
      opacity: calc(0.35 + 0.65 * var(--cinematic-bass, 0.25));
      background: linear-gradient(135deg, var(--neon-glow, var(--cursor-glow)), var(--neon-glow-alt, var(--tok-method)), var(--neon-glow, var(--cursor-glow)));
      animation: spicetifyNeonPulse 1.6s ease-in-out infinite;
    }

    #spicetify-ide-visualizer-root.is-plain-lyrics .spicetify-line-gutter {
      display: none !important;
    }

    #spicetify-ide-visualizer-root[data-lyric-contrast="crisp"] .spicetify-code-token {
      text-shadow: 0 2px 6px rgba(0, 0, 0, 0.96), 0 0 14px rgba(0, 0, 0, 0.85) !important;
    }

    #spicetify-ide-visualizer-root[data-lyric-contrast="high"] .spicetify-code-token {
      -webkit-text-stroke: 0.5px rgba(0, 0, 0, 0.85);
      text-shadow: 0 2px 4px rgba(0, 0, 0, 0.98), 0 0 18px rgba(0, 0, 0, 0.92), 0 0 2px #000000 !important;
    }

    #spicetify-ide-visualizer-root[data-lyric-contrast="pill"] .spicetify-ide-line.is-active-line {
      background: rgba(8, 6, 16, 0.84) !important;
      backdrop-filter: blur(18px);
      -webkit-backdrop-filter: blur(18px);
      box-shadow: 0 12px 34px rgba(0, 0, 0, 0.72), inset 0 0 0 1px rgba(255, 255, 255, 0.12);
    }

    #spicetify-ide-visualizer-root[data-lyric-contrast="pill"] .spicetify-ide-line.is-near-1 {
      background: rgba(8, 6, 16, 0.52) !important;
    }

    #spicetify-ide-visualizer-root[data-lyric-contrast="crisp"] .spicetify-kinetic-word[data-depth="0"],
    #spicetify-ide-visualizer-root[data-lyric-contrast="crisp"] .spicetify-kinetic-word[data-depth="1"] {
      text-shadow: 0 3px 10px rgba(0, 0, 0, 0.95), 0 0 18px rgba(0, 0, 0, 0.88) !important;
    }

    #spicetify-ide-visualizer-root[data-lyric-contrast="high"] .spicetify-kinetic-word[data-depth="0"],
    #spicetify-ide-visualizer-root[data-lyric-contrast="high"] .spicetify-kinetic-word[data-depth="1"] {
      -webkit-text-stroke: 0.6px rgba(0, 0, 0, 0.9);
      text-shadow: 0 2px 6px rgba(0, 0, 0, 0.98), 0 0 22px rgba(0, 0, 0, 0.92), 0 0 2px #000000 !important;
    }

    #spicetify-ide-visualizer-root[data-lyric-contrast="pill"] .spicetify-kinetic-word[data-depth="0"] {
      background: rgba(6, 8, 16, 0.72);
      border-radius: 16px;
      padding: 8px 26px;
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      border: 1px solid rgba(255, 255, 255, 0.12);
    }

    #spicetify-ide-visualizer-root[data-lyric-contrast="pill"] .spicetify-kinetic-word[data-depth="1"] {
      background: rgba(6, 8, 16, 0.45);
      border-radius: 14px;
      padding: 6px 22px;
    }

    #spicetify-ide-visualizer-root.is-low-spec::before,
    #spicetify-ide-visualizer-root.is-solid-backdrop::before {
      filter: none !important;
    }

    #spicetify-ide-visualizer-root.is-low-spec #spicetify-ide-cover-showcase,
    #spicetify-ide-visualizer-root.is-low-spec #spicetify-ide-player-dock,
    #spicetify-ide-visualizer-root.is-low-spec #spicetify-ide-settings-panel,
    #spicetify-ide-visualizer-root.is-low-spec #spicetify-ide-floating-pill,
    #spicetify-ide-visualizer-root.is-low-spec #spicetify-ide-lock-overlay,
    #spicetify-ide-visualizer-root.is-low-spec .spicetify-ide-command-palette-card,
    #spicetify-ide-visualizer-root.is-low-spec .spicetify-kinetic-word[data-depth="0"] {
      backdrop-filter: none !important;
      -webkit-backdrop-filter: none !important;
    }

    #spicetify-ide-visualizer-root.is-low-spec .spicetify-kinetic-word {
      filter: none !important;
    }

    #spicetify-ide-visualizer-root.is-immersive-mode:not(.is-compact) #spicetify-ide-cover-showcase {
      display: flex;
      left: auto;
      right: 24px;
      top: auto;
      bottom: 24px;
      transform: none;
      flex-direction: row;
      width: 290px;
      padding: 10px 12px;
      gap: 12px;
      align-items: center;
      text-align: left;
      border-radius: 18px;
    }

    #spicetify-ide-visualizer-root.is-immersive-mode:not(.is-compact) #spicetify-ide-cover-showcase .spicetify-cover-art-frame {
      width: 54px;
      height: 54px;
      flex-shrink: 0;
      border-radius: 12px;
    }

    #spicetify-ide-visualizer-root.is-immersive-mode:not(.is-compact) #spicetify-ide-cover-showcase .spicetify-cover-controls {
      display: none;
    }

    #spicetify-ide-visualizer-root.is-immersive-mode:not(.is-compact) #spicetify-ide-cover-showcase .spicetify-cover-showcase-title {
      font-size: 13px;
    }

    #spicetify-ide-visualizer-root.is-immersive-mode:not(.is-compact) #spicetify-ide-cover-showcase .spicetify-cover-showcase-artist {
      font-size: 11.5px;
    }

    #spicetify-ide-visualizer-root.is-immersive-mode:not(.is-compact) .spicetify-ide-stage {
      padding-left: 0 !important;
      top: 0;
    }

    #spicetify-ide-kinetic-stage {
      display: none;
      position: absolute;
      inset: 0;
      align-items: center;
      justify-content: center;
      perspective: 760px;
      perspective-origin: 50% 42%;
      transform-style: preserve-3d;
      pointer-events: none;
      overflow: hidden;
      z-index: 4;
      --kinetic-in-dur: 1050ms;
      --kinetic-glide-dur: 1380ms;
      --kinetic-cam-dur: 1650ms;
      --kinetic-tok-dur: 420ms;
      --kinetic-ease: cubic-bezier(0.16, 0.84, 0.28, 1);
      --kinetic-glide-ease: cubic-bezier(0.24, 0.72, 0.24, 1);
    }

    #spicetify-ide-visualizer-root[data-kinetic-speed="chill"] #spicetify-ide-kinetic-stage {
      --kinetic-in-dur: 1450ms;
      --kinetic-glide-dur: 1900ms;
      --kinetic-cam-dur: 2200ms;
      --kinetic-tok-dur: 560ms;
      --kinetic-ease: cubic-bezier(0.16, 0.84, 0.28, 1);
      --kinetic-glide-ease: cubic-bezier(0.24, 0.72, 0.24, 1);
    }

    #spicetify-ide-visualizer-root[data-kinetic-speed="snappy"] #spicetify-ide-kinetic-stage {
      --kinetic-in-dur: 680ms;
      --kinetic-glide-dur: 880ms;
      --kinetic-cam-dur: 1050ms;
      --kinetic-tok-dur: 260ms;
      --kinetic-ease: cubic-bezier(0.18, 0.86, 0.3, 1);
      --kinetic-glide-ease: cubic-bezier(0.22, 0.78, 0.28, 1);
    }

    #spicetify-ide-kinetic-clock {
      position: absolute;
      top: 32px;
      left: 50%;
      transform: translateX(-50%);
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      pointer-events: none;
      z-index: 12;
    }

    #spicetify-ide-kinetic-clock::before {
      content: "";
      position: absolute;
      inset: -14px -44px;
      background: radial-gradient(ellipse, rgba(4, 3, 12, 0.52) 0%, transparent 72%);
      pointer-events: none;
      z-index: -1;
    }

    .spicetify-kinetic-date {
      font-family: "Inter", system-ui, -apple-system, sans-serif;
      font-size: 13px;
      font-weight: 600;
      letter-spacing: 0.06em;
      color: rgba(255, 255, 255, 0.78);
      margin-bottom: 4px;
      text-shadow: 0 2px 8px rgba(0, 0, 0, 0.85);
    }

    .spicetify-kinetic-time {
      font-family: "Inter", system-ui, -apple-system, sans-serif;
      font-size: clamp(44px, 6vw, 74px);
      font-weight: 800;
      line-height: 1;
      letter-spacing: -0.04em;
      color: rgba(255, 255, 255, 0.94);
      font-variant-numeric: tabular-nums;
      text-shadow: 0 2px 10px rgba(0, 0, 0, 0.85), 0 8px 30px rgba(0, 0, 0, 0.65);
    }

    @keyframes spicetifyKineticPunchIn {
      0% {
        opacity: 0;
        transform: translate(-50%, -50%) translate3d(calc(var(--kx, 0vw) * 0.45), calc(var(--ky, 0px) - 11vh), -360px) rotateX(18deg) rotateY(calc(var(--kyaw, 0deg) * 1.25)) rotateZ(calc(var(--krot, 0deg) * 0.6)) scale(0.64);
      }
      62% {
        opacity: 0.96;
        transform: translate(-50%, -50%) translate3d(calc(var(--kx, 0vw) * 0.94), calc(var(--ky, 0px) - 1.5vh), -70px) rotateX(8deg) rotateY(calc(var(--kyaw, 0deg) * 1.03)) rotateZ(var(--krot, 0deg)) scale(1.02);
      }
      100% {
        opacity: 1;
        transform: translate(-50%, -50%) translate3d(var(--kx, 0vw), calc(var(--ky, 0px) - 2px * var(--cinematic-bass, 0)), -30px) rotateX(6deg) rotateY(var(--kyaw, 0deg)) rotateZ(var(--krot, 0deg)) scale(calc(1.05 + 0.03 * var(--cinematic-bass, 0)));
      }
    }

    .spicetify-kinetic-words {
      position: relative;
      width: 100%;
      height: 100%;
      transform-style: preserve-3d;
      transform: translate3d(var(--kinetic-cam-x, 0px), var(--kinetic-cam-y, 0px), 0px) rotateY(var(--kinetic-cam-yaw, 0deg)) rotateZ(var(--kinetic-cam-roll, 0deg));
      transition: transform var(--kinetic-cam-dur, 1650ms) var(--kinetic-glide-ease, cubic-bezier(0.24, 0.72, 0.24, 1));
    }

    .spicetify-kinetic-word {
      --kx: 0vw;
      --ky: 0px;
      --krot: 0deg;
      --kyaw: 0deg;
      position: absolute;
      left: 50%;
      top: 48%;
      margin: 0;
      padding: 0 28px;
      max-width: min(68vw, 860px);
      text-align: center;
      white-space: normal;
      text-wrap: balance;
      overflow-wrap: break-word;
      line-height: 1.12;
      font-family: "Inter", "SF Pro Display", "Segoe UI", system-ui, sans-serif;
      font-size: clamp(2.1rem, 4.5vw, 4.2rem);
      font-weight: 800;
      letter-spacing: -0.035em;
      color: #ffffff;
      will-change: transform, opacity;
      transition: transform var(--kinetic-glide-dur, 1380ms) cubic-bezier(0.32, 0.08, 0.22, 1), opacity calc(var(--kinetic-glide-dur, 1380ms) * 0.92) cubic-bezier(0.55, 0.05, 0.75, 0.35), filter var(--kinetic-glide-dur, 1380ms) ease-out;
    }

    #spicetify-ide-visualizer-root[data-kinetic-mode="line"] .spicetify-kinetic-word {
      max-width: min(76vw, 980px);
      font-size: clamp(1.7rem, 3.6vw, 3.3rem);
    }

    .spicetify-kinetic-tok {
      display: inline-block;
      transition: color var(--kinetic-tok-dur, 420ms) ease, opacity var(--kinetic-tok-dur, 420ms) ease, transform var(--kinetic-tok-dur, 420ms) var(--kinetic-ease, cubic-bezier(0.16, 0.84, 0.28, 1)), text-shadow var(--kinetic-tok-dur, 420ms) ease;
    }

    .spicetify-kinetic-tok.is-sung {
      color: rgba(255, 255, 255, 0.93);
      opacity: 0.94;
      transform: translateY(-0.5px) scale(1);
      text-shadow: 0 3px 16px rgba(0, 0, 0, 0.5);
    }

    .spicetify-kinetic-tok.is-active {
      color: #ffffff;
      opacity: 1;
      transform: translateY(-2.5px) scale(1.045);
      text-shadow:
        0 4px 22px rgba(0, 0, 0, 0.55),
        0 0 calc(20px * (1 + var(--song-energy, 0) * 0.35) * var(--ide-glow-mult, 1)) var(--neon-glow, var(--cursor-glow)),
        0 0 calc(40px * (1 + var(--song-energy, 0) * 0.35) * var(--ide-glow-mult, 1)) var(--neon-glow-alt, var(--tok-method));
    }

    .spicetify-kinetic-tok.is-upcoming {
      color: rgba(255, 255, 255, 0.56);
      opacity: 0.58;
      transform: translateY(1.5px) scale(0.985);
      text-shadow: 0 3px 14px rgba(0, 0, 0, 0.45);
    }

    .spicetify-kinetic-word:not([data-depth="0"]) .spicetify-kinetic-tok {
      color: inherit !important;
      transform: none !important;
      text-shadow: none !important;
    }

    .spicetify-kinetic-word[data-depth="0"] {
      opacity: 1;
      z-index: 10;
      filter: none;
      animation: spicetifyKineticPunchIn var(--kinetic-in-dur, 1050ms) var(--kinetic-ease, cubic-bezier(0.16, 0.84, 0.28, 1)) both;
      transform: translate(-50%, -50%) translate3d(var(--kx, 0vw), calc(var(--ky, 0px) - 2px * var(--cinematic-bass, 0)), -30px) rotateX(6deg) rotateY(var(--kyaw, 0deg)) rotateZ(var(--krot, 0deg)) scale(calc(1.05 + 0.03 * var(--cinematic-bass, 0)));
      text-shadow: 0 6px 26px rgba(0, 0, 0, 0.6), 0 0 calc(20px * (1 + var(--song-energy, 0) * 0.35) * var(--ide-glow-mult, 1)) var(--neon-glow, var(--cursor-glow)), 0 0 calc(40px * (1 + var(--song-energy, 0) * 0.35) * var(--ide-glow-mult, 1)) var(--neon-glow-alt, var(--tok-method));
    }

    .spicetify-kinetic-word[data-depth="1"] {
      opacity: 0;
      z-index: 12;
      filter: blur(3.4px);
      transform: translate(-50%, -50%) translate3d(calc(var(--kx, 0vw) * 2.15), calc(var(--ky, 0px) + 44vh), 330px) rotateX(-24deg) rotateY(calc(var(--kyaw, 0deg) * 1.45)) rotateZ(calc(var(--krot, 0deg) * 1.35)) scale(1.26);
      text-shadow: 0 14px 32px rgba(0, 0, 0, 0.45);
    }

    .spicetify-kinetic-word[data-depth="2"],
    .spicetify-kinetic-word[data-depth="3"],
    .spicetify-kinetic-word[data-depth="4"] {
      opacity: 0;
      z-index: 2;
      will-change: auto;
      pointer-events: none;
      filter: blur(4.4px);
      transform: translate(-50%, -50%) translate3d(calc(var(--kx, 0vw) * 2.55), calc(var(--ky, 0px) + 56vh), 395px) rotateX(-28deg) rotateY(calc(var(--kyaw, 0deg) * 1.6)) rotateZ(calc(var(--krot, 0deg) * 1.5)) scale(1.34);
    }

    #spicetify-ide-visualizer-root.is-kinetic-mode:not(.is-compact) .spicetify-ide-plane {
      opacity: 0 !important;
      pointer-events: none !important;
      visibility: hidden !important;
    }

    #spicetify-ide-visualizer-root.is-kinetic-mode:not(.is-compact) #spicetify-ide-kinetic-stage {
      display: flex;
    }

    #spicetify-ide-visualizer-root.is-kinetic-mode:not(.is-compact) #spicetify-ide-cover-showcase {
      left: auto;
      right: 24px;
      top: auto;
      bottom: 24px;
      transform: none;
      flex-direction: row;
      width: 290px;
      padding: 10px 12px;
      gap: 12px;
      align-items: center;
      text-align: left;
      border-radius: 18px;
    }

    #spicetify-ide-visualizer-root.is-kinetic-mode:not(.is-compact) #spicetify-ide-cover-showcase .spicetify-cover-art-frame {
      width: 54px;
      height: 54px;
      flex-shrink: 0;
      border-radius: 12px;
    }

    #spicetify-ide-visualizer-root.is-kinetic-mode:not(.is-compact) #spicetify-ide-cover-showcase .spicetify-cover-controls {
      display: none;
    }

    #spicetify-ide-visualizer-root.is-kinetic-mode:not(.is-compact) #spicetify-ide-cover-showcase .spicetify-cover-showcase-title {
      font-size: 13px;
    }

    #spicetify-ide-visualizer-root.is-kinetic-mode:not(.is-compact) #spicetify-ide-cover-showcase .spicetify-cover-showcase-artist {
      font-size: 11.5px;
    }

    #spicetify-ide-visualizer-root.is-kinetic-mode:not(.is-compact) .spicetify-ide-stage {
      padding-left: 0 !important;
    }
  `;

  // --- shared/ide-core.js ---
  // Shared pure algorithms for IDE Lyrics Studio, Cider IDE Lyrics, and Spicetify IDE Lyrics.
  // Bundled into each target by its build.py script.

  const IDE_KINETIC_CLAUSE_RE = /[,;:.!?…—–]["'”’\)\]]*$/;
  const IDE_KINETIC_HARD_BREAK_RE = /[.!?…]["'”’\)\]]*$/;

  function sharedClamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function rgbToHsl(r, g, b) {
    const rn = r / 255;
    const gn = g / 255;
    const bn = b / 255;
    const max = Math.max(rn, gn, bn);
    const min = Math.min(rn, gn, bn);
    let h = 0;
    let s = 0;
    const l = (max + min) / 2;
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
    const sat = sharedClamp(s, 0, 1);
    const lig = sharedClamp(l, 0, 1);
    const c = (1 - Math.abs(2 * lig - 1)) * sat;
    const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
    const m = lig - c / 2;
    let r1 = 0, g1 = 0, b1 = 0;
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

  function computeComplementaryGlowPair(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || "").trim());
    if (!m) return { primary: "#38e8ff", secondary: "#ff4fa8" };
    const n = parseInt(m[1], 16);
    const { h } = rgbToHsl((n >> 16) & 255, (n >> 8) & 255, n & 255);
    return {
      primary: hslToHex((h + 180) % 360, 0.96, 0.64),
      secondary: hslToHex((h + 214) % 360, 0.94, 0.56)
    };
  }

  function computeAdaptiveScrimCurve(avgL, enabled = true, highTailRange = 0.32) {
    const l = Number.isFinite(Number(avgL)) ? sharedClamp(Number(avgL), 0, 1) : 0.35;
    if (!enabled) return { center: 0.24, edge: 0.64, brightness: 0.85 };
    if (l <= 0.35) {
      return { center: 0.18, edge: 0.56, brightness: 0.95 };
    }
    if (l < 0.62) {
      const t = (l - 0.35) / 0.27;
      return {
        center: 0.18 + t * 0.14,
        edge: 0.56 + t * 0.12,
        brightness: 0.95 - t * 0.07
      };
    }
    const t = Math.min(1, (l - 0.62) / Math.max(0.1, highTailRange));
    return {
      center: 0.32 + t * 0.26,
      edge: 0.68 + t * 0.18,
      brightness: 0.88 - t * 0.10
    };
  }

  function chunkKineticWords(words, mode = "phrase", opts = {}) {
    if (!Array.isArray(words) || words.length === 0) return [];
    const idxField = opts.indexField || "idx";
    const startKey = opts.startKey || "startIdx";
    const endKey = opts.endKey || "endIdx";

    const makeChunk = (slice) => {
      const text = slice.map((item) => item.text).join(" ");
      return {
        [startKey]: slice[0][idxField],
        [endKey]: slice[slice.length - 1][idxField],
        charLen: text.length,
        text,
        words: slice
      };
    };

    if (opts.allowWordMode && mode === "word") {
      return words.map((w) => makeChunk([w]));
    }

    if (mode === "line") {
      const fullText = words.map((w) => w.text).join(" ");
      if (fullText.length > 44 && words.length >= 4) {
        const mid = Math.floor(words.length / 2);
        let splitAt = mid - 1;
        for (let j = Math.max(1, mid - 2); j <= Math.min(words.length - 2, mid + 1); j++) {
          if (IDE_KINETIC_CLAUSE_RE.test(words[j].text)) {
            splitAt = j;
            break;
          }
        }
        return [makeChunk(words.slice(0, splitAt + 1)), makeChunk(words.slice(splitAt + 1))];
      }
      return [makeChunk(words)];
    }

    const chunks = [];
    let curWords = [];
    let curLen = 0;
    const flush = () => {
      if (!curWords.length) return;
      chunks.push({
        [startKey]: curWords[0][idxField],
        [endKey]: curWords[curWords.length - 1][idxField],
        charLen: curLen,
        text: curWords.map((w) => w.text).join(" "),
        words: curWords
      });
      curWords = [];
      curLen = 0;
    };

    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      const next = i + 1 < words.length ? words[i + 1] : null;
      curLen = curWords.length === 0 ? w.text.length : curLen + 1 + w.text.length;
      curWords.push(w);
      if (!next) {
        flush();
        continue;
      }
      const gap = next.start - w.end;
      const nextLen = curLen + 1 + next.text.length;
      if (
        IDE_KINETIC_CLAUSE_RE.test(w.text) ||
        gap >= 0.38 ||
        curWords.length >= 4 ||
        (nextLen > 22 && curWords.length >= 2) ||
        nextLen > 26
      ) {
        flush();
      }
    }

    if (chunks.length >= 2) {
      const last = chunks[chunks.length - 1];
      const prev = chunks[chunks.length - 2];
      if (last.words.length === 1 && prev.words.length <= 3) {
        const prevLast = prev.words[prev.words.length - 1];
        const mergedLen = prev.charLen + 1 + last.charLen;
        const hardStop = IDE_KINETIC_HARD_BREAK_RE.test(prevLast.text) || (last.words[0].start - prevLast.end) >= 0.55;
        if (!hardStop && mergedLen <= 24) {
          prev.words = prev.words.concat(last.words);
          prev[endKey] = last[endKey];
          prev.charLen = mergedLen;
          prev.text = prev.words.map((w) => w.text).join(" ");
          chunks.pop();
        }
      }
    }

    return chunks;
  }

  // --- src/js/constants.js ---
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

  // --- src/js/palette.js ---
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
      return computeComplementaryGlowPair(hex);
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
      const { center, edge, brightness: bright } = computeAdaptiveScrimCurve(avgL, true, 0.25);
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

  // --- src/js/lyrics.js ---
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

  // --- src/js/stage.js ---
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

      const chunks = chunkKineticWords(words, kMode, {
        indexField: "tokenIdx",
        startKey: "startTokIdx",
        endKey: "endTokIdx"
      });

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

  // --- src/js/controls.js ---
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
          <button type="button" class="spicetify-reset-danger-btn" data-act="reset-keybinds">Reset Keybinds to Defaults</button>
        </div>`;

      this.settingsPanel = document.createElement("div");
      this.settingsPanel.id = "spicetify-ide-settings-panel";
      this.settingsPanel.innerHTML = `
        <div class="spicetify-settings-header">
          <h3 class="spicetify-settings-title">IDE Lyrics Settings</h3>
          <button type="button" class="spicetify-settings-close-btn" data-act="close-settings" title="Close">✕</button>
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
          <button type="button" class="spicetify-reset-danger-btn" data-act="reset-settings">Reset</button>
          <button type="button" class="spicetify-settings-done-btn" data-act="close-settings">Done</button>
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

  // --- src/js/engine.js ---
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
})();
