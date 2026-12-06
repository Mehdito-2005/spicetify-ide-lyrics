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
