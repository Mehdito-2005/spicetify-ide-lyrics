#!/usr/bin/env python3
"""Zero-dependency bundler for the Spicetify IDE Lyrics extension.

Compiles src/styles/*.css and src/js/*.js into the single-file classic IIFE
script spicetify-ide-lyrics/ideLyrics.js required by Spotify/Spicetify.

Usage:
    python spicetify-ide-lyrics/build.py
    python spicetify-ide-lyrics/build.py --check
"""

from pathlib import Path
import sys

ROOT_DIR = Path(__file__).resolve().parent
SRC_DIR = ROOT_DIR / "src"
OUT_FILE = ROOT_DIR / "ideLyrics.js"
SHARED_CORE_CANDIDATES = (
    ROOT_DIR / "shared" / "ide-core.js",
    ROOT_DIR.parent / "shared" / "ide-core.js",
)
SHARED_CORE_FILE = next((p for p in SHARED_CORE_CANDIDATES if p.is_file()), SHARED_CORE_CANDIDATES[-1])

CSS_FILES = [
    SRC_DIR / "styles" / "base.css",
    SRC_DIR / "styles" / "stage.css",
    SRC_DIR / "styles" / "controls.css",
    SRC_DIR / "styles" / "modes.css",
]

JS_FILES = [
    SRC_DIR / "js" / "constants.js",
    SRC_DIR / "js" / "palette.js",
    SRC_DIR / "js" / "lyrics.js",
    SRC_DIR / "js" / "stage.js",
    SRC_DIR / "js" / "controls.js",
    SRC_DIR / "js" / "engine.js",
]


def read_text_lf(path: Path) -> str:
    return path.read_text(encoding="utf-8").replace("\r\n", "\n").replace("\r", "\n").strip()


def escape_template_literal(text: str) -> str:
    return text.replace("\\", "\\\\").replace("`", "\\`").replace("${", "\\${")


def indent_block(text: str, prefix: str = "  ") -> str:
    return "\n".join((prefix + line) if line else "" for line in text.split("\n"))


def build_bundle() -> str:
    css_parts = [read_text_lf(p) for p in CSS_FILES]
    combined_css = "\n\n".join(css_parts)
    escaped_css = escape_template_literal(combined_css)

    js_sections = []
    for path in (SHARED_CORE_FILE, *JS_FILES):
        rel = (
            path.relative_to(ROOT_DIR).as_posix()
            if path.is_relative_to(ROOT_DIR)
            else path.relative_to(ROOT_DIR.parent).as_posix()
        )
        body = indent_block(read_text_lf(path), "  ")
        js_sections.append(f"  // --- {rel} ---\n{body}")

    header = """/**
 * Spicetify IDE Lyrics v1.4.0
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
"""

    css_indented = indent_block(escaped_css, "    ")
    footer = "\n})();\n"
    return header + css_indented + "\n  `;\n\n" + "\n\n".join(js_sections) + footer


def main(argv: list[str]) -> int:
    check_only = "--check" in argv
    missing = [p for p in (SHARED_CORE_FILE, *CSS_FILES, *JS_FILES) if not p.is_file()]
    if missing:
        for p in missing:
            print(f"Missing source file: {p}", file=sys.stderr)
        return 1

    bundle = build_bundle()

    if check_only:
        if not OUT_FILE.is_file():
            print(f"Bundle missing: {OUT_FILE}", file=sys.stderr)
            return 1
        current = OUT_FILE.read_text(encoding="utf-8", newline="")
        if current != bundle:
            print(
                f"Bundle out of date: {OUT_FILE}. Run 'python spicetify-ide-lyrics/build.py'.",
                file=sys.stderr,
            )
            return 1
        print(f"OK: {OUT_FILE.name} matches src/ ({len(bundle.splitlines())} lines, {len(bundle.encode('utf-8'))} bytes)")
        return 0

    OUT_FILE.write_text(bundle, encoding="utf-8", newline="\n")
    print(f"Built {OUT_FILE.name} ({len(bundle.splitlines())} lines, {len(bundle.encode('utf-8'))} bytes)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
