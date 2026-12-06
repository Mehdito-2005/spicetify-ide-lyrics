# Spicetify IDE Lyrics

[![Release](https://img.shields.io/github/v/release/Mehdito-2005/spicetify-ide-lyrics)](https://github.com/Mehdito-2005/spicetify-ide-lyrics/releases)
[![License](https://img.shields.io/badge/license-MIT-green)](LICENSE)

3D IDE-style synchronized lyrics visualizer extension for Spotify via Spicetify (Windows, macOS, and Linux).

## What it does

- **Stage layouts**: Classic 3D code stage, Immersive Album view (`I`), and Kinetic 3D phrase stage (`G` / `Shift+G`) with phrase/line pacing and Chill/Normal/Snappy speeds.
- **Syntax & typography**: Toggle IDE syntax highlighting (10 modes) or clean lyrics, Live Typewriter reveal, adlib comments, automatic RTL detection, and 4 contrast levels.
- **Visuals**: Album-art palette extraction (16-entry LRU cache) plus 8 built-in themes, Waves/Spectrum/Halo visualizers, animated screen edge glow (8 styles, Contrast or Theme color), custom backdrops, Clean Feed (`E`), framing guides (`9:16` / `16:9` / `1:1`), and Lock Screen / Screensaver mode.
- **Controls**: Command Palette (`Ctrl+K`), searchable Settings modal, quick cyclers (`V` vibe, `T` theme, `Shift+G` layout), custom keybinds, and JSON preset export/import.

> You can also install and apply this extension from the GUI setup wizard inside [IDE Lyrics Studio](https://github.com/Mehdito-2005/ide-lyrics-studio).

## Install

### Windows (PowerShell)
```powershell
irm https://raw.githubusercontent.com/Mehdito-2005/spicetify-ide-lyrics/main/install-remote.ps1 | iex
```

### macOS & Linux
```bash
curl -fsSL https://raw.githubusercontent.com/Mehdito-2005/spicetify-ide-lyrics/main/install-remote.sh | bash
```

### Manual / Local install
1. Copy `ideLyrics.js` into your Spicetify `Extensions/` folder (or run `.\install-spicetify.ps1` / `./install-spicetify.sh`).
2. Register and apply:
   ```bash
   spicetify config extensions ideLyrics.js
   spicetify apply
   ```
3. Open Spotify and click **IDE Lyrics** in the top bar (or press `Ctrl+Alt+L` / `Cmd+Option+L`).

## Shortcuts

| Windows / Linux | macOS | Action |
| --- | --- | --- |
| `Ctrl + Alt + L` | `Cmd + Option + L` | Toggle visualizer (global) |
| `Ctrl + Shift + L` | `Cmd + Shift + L` | Toggle fullscreen (global) |
| `Ctrl + Alt + S` | `Cmd + Option + S` | Lock Screen / Screensaver |
| `Ctrl + K` | `Cmd + K` | Command Palette |
| `G` / `Shift + G` | `G` / `Shift + G` | Kinetic 3D / Cycle Stage Layout |
| `I` | `I` | Immersive Album view |
| `V` / `T` | `V` / `T` | Cycle Vibe / Cycle Theme |
| `E` / `F` | `E` / `F` | Clean Feed / Fullscreen |
| `Space` / `K` | `Space` / `K` | Play / Pause |
| `Left` / `Right` | `Left` / `Right` | Seek ±5s |
| `Shift + Left/Right` (`P`/`N`) | `Cmd + Left/Right` (`P`/`N`) | Previous / Next track |
| `[` / `]` / `\` | `[` / `]` / `\` | Nudge sync (`-50ms` / `+50ms` / reset) |
| `Esc` | `Esc` | Wake lockscreen / Close settings |

## Uninstall

- Windows: `powershell -ExecutionPolicy Bypass -File .\uninstall-spicetify.ps1`
- macOS & Linux: `chmod +x ./uninstall-spicetify.sh && ./uninstall-spicetify.sh`

## Development

Source modules live under `src/styles/` and `src/js/`. Build the single-file `ideLyrics.js` bundle with Python 3:

```bash
python build.py
python build.py --check
```

Run the test suite on Windows:

```powershell
powershell -ExecutionPolicy Bypass -File .\test-spicetify.ps1
```

## License

MIT — see [LICENSE](LICENSE).
