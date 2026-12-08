import { CANONICAL_COLOR_KEYS, DEFAULT_COLOR_TOKENS, type ThemeMode } from "./canonical-preset-keys";
import { AA_TEXT, AA_UI, ensureContrast, oklchLightness } from "./contrast";

type Tokens = Record<string, string>;

/** `token` must reach `min` against every token in `on`. */
export type ContrastRule = {
  readonly token: string;
  readonly on: readonly string[];
  readonly min: number;
};

/** Body text on page-level surfaces. The text colour moves. */
const SURFACE_TEXT: readonly ContrastRule[] = [
  { token: "foreground", on: ["background"], min: AA_TEXT },
  { token: "card-foreground", on: ["card"], min: AA_TEXT },
  { token: "popover-foreground", on: ["popover"], min: AA_TEXT },
  { token: "muted-foreground", on: ["muted", "background", "card"], min: AA_TEXT },
  { token: "sidebar-foreground", on: ["sidebar"], min: AA_TEXT },
];

/**
 * Brand and status colours that the UI also uses as inline text and icons on
 * page surfaces (`text-primary`, `text-destructive`, `text-success`,
 * `text-warning`, `text-info`), so they are held to the text threshold.
 */
const ACCENT_TEXT: readonly ContrastRule[] = ["primary", "destructive", "success", "warning", "info"].map(
  (token) => ({ token, on: ["background", "card"], min: AA_TEXT }),
);

/**
 * Non-text UI (WCAG 1.4.11): focus rings and the active sidebar item against
 * the surface they sit on. `border`, `sidebar-border` and `input` are
 * dividers and field fills (fields are identified by their label and
 * placeholder), so they are exempt; `chart-*` carry their own labels.
 */
const UI_TOKENS: readonly ContrastRule[] = [
  { token: "ring", on: ["background"], min: AA_UI },
  { token: "sidebar-primary", on: ["sidebar"], min: AA_UI },
  { token: "sidebar-ring", on: ["sidebar"], min: AA_UI },
];

/**
 * Text on a filled control or tinted row (`bg-x text-x-foreground`). Whichever
 * of the text or the fill needs the smaller change moves, as long as a moved
 * fill still meets its own surface rule.
 */
const FILLED_TEXT: readonly (readonly [foreground: string, fill: string])[] = [
  ["primary-foreground", "primary"],
  ["secondary-foreground", "secondary"],
  ["accent-foreground", "accent"],
  ["destructive-foreground", "destructive"],
  ["success-foreground", "success"],
  ["warning-foreground", "warning"],
  ["info-foreground", "info"],
  ["sidebar-primary-foreground", "sidebar-primary"],
  ["sidebar-accent-foreground", "sidebar-accent"],
];

export const CONTRAST_RULES = { SURFACE_TEXT, ACCENT_TEXT, UI_TOKENS, FILLED_TEXT } as const;

const FILL_RULES = new Map([...ACCENT_TEXT, ...UI_TOKENS].map((rule) => [rule.token, rule]));
/** Black or white text keeps its colour; the fill moves instead. */
const isNeutralExtreme = (lightness: number) => lightness >= 0.9 || lightness <= 0.2;
const MAX_PASSES = 6;

function present(tokens: Tokens, keys: readonly string[]): string[] {
  return keys.map((key) => tokens[key]).filter((value): value is string => Boolean(value));
}

function shift(from: string, to: string): number {
  const a = oklchLightness(from);
  const b = oklchLightness(to);
  return a === null || b === null ? 0 : Math.abs(a - b);
}

function applyRule(tokens: Tokens, { token, on, min }: ContrastRule): void {
  const value = tokens[token];
  if (value) tokens[token] = ensureContrast(value, present(tokens, on), min);
}

function keepsOwnRule(tokens: Tokens, fillKey: string, fill: string): boolean {
  const rule = FILL_RULES.get(fillKey);
  return !rule || ensureContrast(fill, present(tokens, rule.on), rule.min) === fill;
}

function fixFilledText(tokens: Tokens, fgKey: string, fillKey: string): void {
  const fg = tokens[fgKey];
  const fill = tokens[fillKey];
  if (!fg || !fill) return;
  const movedFg = ensureContrast(fg, [fill], AA_TEXT);
  if (movedFg === fg) return;
  const movedFill = ensureContrast(fill, [fg], AA_TEXT);
  const preferFill = isNeutralExtreme(oklchLightness(fg) ?? 0.5) || shift(fill, movedFill) < shift(fg, movedFg);
  if (preferFill && keepsOwnRule(tokens, fillKey, movedFill)) tokens[fillKey] = movedFill;
  else tokens[fgKey] = movedFg;
}

function pass(tokens: Tokens): void {
  for (const rule of [...ACCENT_TEXT, ...UI_TOKENS]) applyRule(tokens, rule);
  for (const [fgKey, fillKey] of FILLED_TEXT) fixFilledText(tokens, fgKey, fillKey);
  for (const rule of SURFACE_TEXT) applyRule(tokens, rule);
}

/**
 * Fills every canonical colour token the theme leaves out with the app
 * default for that mode (the `:root` / `.dark` values in globals.css), so a
 * preset never inherits a token from the other mode or from a previous preset.
 */
export function completeThemeTokens(tokens: Readonly<Tokens>, mode: ThemeMode): Tokens {
  const out: Tokens = { ...tokens };
  for (const key of CANONICAL_COLOR_KEYS) {
    if (!out[key]) out[key] = DEFAULT_COLOR_TOKENS[mode][key];
  }
  return out;
}

/**
 * Returns a copy of one theme mode whose text and UI tokens meet WCAG 2.2 AA
 * (4.5:1 text, 3:1 UI). Tokens that already pass are returned untouched.
 */
export function enforceThemeContrast(tokens: Readonly<Tokens>): Tokens {
  const out: Tokens = { ...tokens };
  for (let i = 0; i < MAX_PASSES; i += 1) {
    const before = JSON.stringify(out);
    pass(out);
    if (JSON.stringify(out) === before) break;
  }
  return out;
}

/** Completes one theme mode with the defaults, then enforces WCAG AA contrast. */
export function guardThemeMode(tokens: Readonly<Tokens>, mode: ThemeMode): Tokens {
  return enforceThemeContrast(completeThemeTokens(tokens, mode));
}
