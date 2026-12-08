/**
 * WCAG 2.2 contrast maths for theme tokens. Parses the colour formats used by
 * the presets (hex, oklch, hsl, rgb) and nudges a foreground's OKLCH lightness
 * by the smallest step that reaches a target ratio, keeping hue and as much
 * chroma as the sRGB gamut allows.
 */

export type Rgba = { r: number; g: number; b: number; a: number };
type Oklch = { l: number; c: number; h: number; a: number };

/** WCAG 2.2 AA: body text 4.5:1, UI components and focus indicators 3:1. */
export const AA_TEXT = 4.5;
export const AA_UI = 3;
/** Headroom so rounding in the emitted CSS never lands under the threshold. */
const TARGET_HEADROOM = 0.05;

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

function parseAlpha(raw: string | undefined): number {
  if (!raw) return 1;
  const value = raw.trim();
  return clamp01(value.endsWith("%") ? Number.parseFloat(value) / 100 : Number.parseFloat(value));
}

function splitArgs(body: string): { parts: string[]; alpha?: string } {
  const [main, alpha] = body.split("/");
  const parts = main.replaceAll(",", " ").trim().split(/\s+/);
  if (alpha === undefined && parts.length === 4) return { parts: parts.slice(0, 3), alpha: parts[3] };
  return { parts, alpha };
}

function parseHex(hex: string): Rgba | null {
  const h = hex.slice(1);
  const full = h.length === 3 || h.length === 4 ? [...h].map((c) => c + c).join("") : h;
  if (!/^[0-9a-f]{6}([0-9a-f]{2})?$/i.test(full)) return null;
  const n = (i: number) => Number.parseInt(full.slice(i, i + 2), 16) / 255;
  return { r: n(0), g: n(2), b: n(4), a: full.length === 8 ? n(6) : 1 };
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0), f(8), f(4)];
}

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGamma = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

function oklchToLinearRgb({ l, c, h }: Oklch): [number, number, number] {
  const rad = (h * Math.PI) / 180;
  const A = c * Math.cos(rad);
  const B = c * Math.sin(rad);
  const l_ = (l + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m_ = (l - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s_ = (l - 0.0894841775 * A - 1.291485548 * B) ** 3;
  return [
    4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_,
    -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_,
    -0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_,
  ];
}

function rgbToOklch({ r, g, b, a }: Rgba): Oklch {
  const [lr, lg, lb] = [toLinear(r), toLinear(g), toLinear(b)];
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const h = (Math.atan2(B, A) * 180) / Math.PI;
  return { l: L, c: Math.hypot(A, B), h: h < 0 ? h + 360 : h, a };
}

const inGamut = (rgb: [number, number, number]) => rgb.every((v) => v >= -1e-4 && v <= 1 + 1e-4);

function oklchToRgba(color: Oklch): Rgba {
  const [r, g, b] = oklchToLinearRgb(color).map((v) => clamp01(toGamma(clamp01(v))));
  return { r, g, b, a: color.a };
}

function parseOklch(body: string): Oklch | null {
  const { parts, alpha } = splitArgs(body);
  if (parts.length !== 3) return null;
  const l = parts[0].endsWith("%") ? Number.parseFloat(parts[0]) / 100 : Number.parseFloat(parts[0]);
  const c = parts[1] === "none" ? 0 : Number.parseFloat(parts[1]);
  const h = parts[2] === "none" ? 0 : Number.parseFloat(parts[2]);
  if (![l, c, h].every(Number.isFinite)) return null;
  return { l: clamp01(l), c: Math.max(0, c), h, a: parseAlpha(alpha) };
}

/** Parses a CSS colour string; returns null for anything that is not a plain colour. */
export function parseColor(input: string): Rgba | null {
  const value = input.trim().toLowerCase();
  if (value.startsWith("#")) return parseHex(value);
  const fn = /^(oklch|hsla?|rgba?)\((.*)\)$/.exec(value);
  if (!fn) return null;
  const [, name, body] = fn;
  if (name === "oklch") {
    const color = parseOklch(body);
    return color ? oklchToRgba(color) : null;
  }
  const { parts, alpha } = splitArgs(body);
  if (parts.length !== 3) return null;
  if (name.startsWith("hsl")) {
    const [h, s, l] = [Number.parseFloat(parts[0]), Number.parseFloat(parts[1]) / 100, Number.parseFloat(parts[2]) / 100];
    if (![h, s, l].every(Number.isFinite)) return null;
    const [r, g, b] = hslToRgb(h, s, l);
    return { r, g, b, a: parseAlpha(alpha) };
  }
  const channel = (raw: string) => (raw.endsWith("%") ? Number.parseFloat(raw) / 100 : Number.parseFloat(raw) / 255);
  const [r, g, b] = parts.map(channel);
  if (![r, g, b].every(Number.isFinite)) return null;
  return { r: clamp01(r), g: clamp01(g), b: clamp01(b), a: parseAlpha(alpha) };
}

/** Composites a translucent colour over an opaque backdrop. */
function over(fg: Rgba, bg: Rgba): Rgba {
  const mix = (f: number, b: number) => f * fg.a + b * (1 - fg.a);
  return { r: mix(fg.r, bg.r), g: mix(fg.g, bg.g), b: mix(fg.b, bg.b), a: 1 };
}

export function relativeLuminance({ r, g, b }: Rgba): number {
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

/** WCAG contrast ratio of a (possibly translucent) foreground over a background. */
export function contrastRatio(fg: Rgba, bg: Rgba): number {
  const solidBg = bg.a < 1 ? over(bg, { r: 1, g: 1, b: 1, a: 1 }) : bg;
  const a = relativeLuminance(over(fg, solidBg));
  const b = relativeLuminance(solidBg);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/** Largest chroma (<= requested) that keeps the colour inside sRGB. */
function fitChroma(color: Oklch): Oklch {
  if (inGamut(oklchToLinearRgb(color))) return color;
  let lo = 0;
  let hi = color.c;
  for (let i = 0; i < 20; i += 1) {
    const mid = (lo + hi) / 2;
    if (inGamut(oklchToLinearRgb({ ...color, c: mid }))) lo = mid;
    else hi = mid;
  }
  return { ...color, c: lo };
}

const formatOklch = ({ l, c, h, a }: Oklch) => {
  const alpha = a < 1 ? ` / ${a.toFixed(3)}` : "";
  return `oklch(${l.toFixed(4)} ${c.toFixed(4)} ${h.toFixed(2)}${alpha})`;
};

const worstRatio = (fg: Rgba, backgrounds: Rgba[]) =>
  Math.min(...backgrounds.map((bg) => contrastRatio(fg, bg)));

/**
 * Returns `foreground` unchanged when it already reaches `min` against every
 * background; otherwise the closest OKLCH lightness (toward black or white,
 * whichever reaches the target with the smaller change) that does.
 */
export function ensureContrast(foreground: string, backgrounds: string[], min: number): string {
  const fg = parseColor(foreground);
  const bgs = backgrounds.map(parseColor).filter((c): c is Rgba => c !== null);
  if (!fg || bgs.length === 0 || worstRatio(fg, bgs) >= min) return foreground;

  const start = rgbToOklch(fg);
  const target = min + TARGET_HEADROOM;
  const candidateAt = (l: number) => fitChroma({ ...start, l });
  const passes = (l: number) => worstRatio(oklchToRgba(candidateAt(l)), bgs) >= target;

  const solve = (end: 0 | 1): number | null => {
    if (!passes(end)) return null;
    let near = start.l;
    let far: number = end;
    for (let i = 0; i < 24; i += 1) {
      const mid = (near + far) / 2;
      if (passes(mid)) far = mid;
      else near = mid;
    }
    return far;
  };

  const options = [solve(0), solve(1)].filter((l): l is number => l !== null);
  if (options.length === 0 && start.a < 1) {
    return ensureContrast(formatOklch({ ...start, a: 1 }), backgrounds, min);
  }
  if (options.length === 0) {
    const black = worstRatio(oklchToRgba({ ...start, l: 0, c: 0 }), bgs);
    const white = worstRatio(oklchToRgba({ ...start, l: 1, c: 0 }), bgs);
    return formatOklch({ ...start, l: black >= white ? 0 : 1, c: 0 });
  }
  const best = options.reduce((a, b) => (Math.abs(a - start.l) <= Math.abs(b - start.l) ? a : b), options[0]);
  return formatOklch(candidateAt(best));
}

/** OKLCH lightness (0–1) of a colour string, or null when it cannot be parsed. */
export function oklchLightness(color: string): number | null {
  const rgba = parseColor(color);
  return rgba ? rgbToOklch(rgba).l : null;
}
