import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { CANONICAL_COLOR_KEYS, DEFAULT_COLOR_TOKENS } from "../src/lib/theme/canonical-preset-keys";
import { AA_TEXT, AA_UI, contrastRatio, ensureContrast, parseColor } from "../src/lib/theme/contrast";
import { CONTRAST_RULES, guardThemeMode } from "../src/lib/theme/theme-contrast-guard";
import { resolveThemePresetStyles } from "../src/lib/theme/theme-preset-resolver";
import { brandThemes, colorThemes, sidebarThemes, tweakcnThemes } from "../src/lib/theme/presets/theme-data";
import type { ThemeSettings } from "../src/lib/theme/types";

type Tokens = Record<string, string>;
const MODES = ["light", "dark"] as const;
const FAMILIES = { tweakcnThemes, colorThemes, brandThemes, sidebarThemes };

function ratio(tokens: Tokens, fg: string, bg: string): number {
  const a = parseColor(tokens[fg]);
  const b = parseColor(tokens[bg]);
  assert.ok(a && b, `unparsable ${fg}=${tokens[fg]} or ${bg}=${tokens[bg]}`);
  return contrastRatio(a, b);
}

/** Every failing pair of one theme mode, as "fg/bg ratio < min" strings. */
function contrastFailures(tokens: Tokens): string[] {
  const failures: string[] = [];
  const check = (fg: string, bg: string, min: number) => {
    if (!tokens[fg] || !tokens[bg]) return;
    const r = ratio(tokens, fg, bg);
    if (r < min) failures.push(`${fg}/${bg} ${r.toFixed(2)} < ${min}`);
  };
  const { SURFACE_TEXT, ACCENT_TEXT, UI_TOKENS, FILLED_TEXT } = CONTRAST_RULES;
  for (const rule of [...SURFACE_TEXT, ...ACCENT_TEXT, ...UI_TOKENS]) {
    for (const bg of rule.on) check(rule.token, bg, rule.min);
  }
  for (const [fg, fill] of FILLED_TEXT) check(fg, fill, AA_TEXT);
  return failures;
}

/** Reads `--name: value;` declarations from the first block that starts with `selector`. */
function cssBlock(css: string, selector: string): Tokens {
  const start = css.indexOf(selector);
  assert.ok(start >= 0, `missing ${selector} in globals.css`);
  const body = css.slice(css.indexOf("{", start) + 1, css.indexOf("}", start));
  return Object.fromEntries([...body.matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
}

const globalsCss = readFileSync(new URL("../src/app/globals.css", import.meta.url), "utf8");
const defaultLight = cssBlock(globalsCss, ":root {");
const defaultDark = { ...defaultLight, ...cssBlock(globalsCss, "\n.dark {") };

test("contrast maths matches known WCAG values", () => {
  const white = parseColor("#ffffff");
  const black = parseColor("#000");
  assert.ok(white && black);
  assert.equal(contrastRatio(black, white).toFixed(2), "21.00");
  const grey = parseColor("#767676");
  assert.ok(grey);
  assert.equal(contrastRatio(grey, white).toFixed(2), "4.54");
  const oklchWhite = parseColor("oklch(1 0 0)");
  const hslWhite = parseColor("hsl(0 0% 100%)");
  const halfWhite = parseColor("rgb(255 255 255 / 0.5)");
  assert.ok(oklchWhite && hslWhite && halfWhite);
  assert.equal(contrastRatio(oklchWhite, black).toFixed(2), "21.00");
  assert.equal(contrastRatio(hslWhite, black).toFixed(2), "21.00");
  assert.equal(contrastRatio(halfWhite, black).toFixed(2), "5.28");
  assert.equal(parseColor("var(--x)"), null);
});

test("ensureContrast keeps passing colours and minimally fixes failing ones", () => {
  assert.equal(ensureContrast("#000000", ["#ffffff"], AA_TEXT), "#000000");
  const fixed = parseColor(ensureContrast("#9a9a9a", ["#ffffff"], AA_TEXT));
  const white = parseColor("#ffffff");
  assert.ok(fixed && white);
  const r = contrastRatio(fixed, white);
  assert.ok(r >= AA_TEXT && r < AA_TEXT + 0.3, `ratio ${r}`);
  const translucent = parseColor(ensureContrast("oklch(1 0 0 / 0.15)", ["oklch(0.145 0 0)"], AA_UI));
  const dark = parseColor("oklch(0.145 0 0)");
  assert.ok(translucent && dark);
  assert.ok(contrastRatio(translucent, dark) >= AA_UI);
});

for (const [family, themes] of Object.entries(FAMILIES)) {
  test(`${family}: every curated preset defines every token and passes WCAG AA in light and dark`, () => {
    assert.ok(themes.length > 0);
    const problems: string[] = [];
    for (const theme of themes) {
      for (const mode of MODES) {
        const guarded = guardThemeMode(theme.preset.styles[mode] as Tokens, mode);
        for (const key of CANONICAL_COLOR_KEYS) {
          if (!parseColor(guarded[key] ?? "")) problems.push(`${theme.value}/${mode}: bad ${key}=${guarded[key]}`);
        }
        for (const failure of contrastFailures(guarded)) problems.push(`${theme.value}/${mode}: ${failure}`);
      }
    }
    assert.deepEqual(problems, []);
  });
}

test("the resolver guards built-in and imported themes for SSR and the client", () => {
  const preset = colorThemes[0];
  const resolved = resolveThemePresetStyles({ selectedTheme: preset.value } as ThemeSettings);
  assert.ok(resolved);
  assert.deepEqual(contrastFailures(resolved.light), []);
  assert.deepEqual(contrastFailures(resolved.dark), []);
  const imported = resolveThemePresetStyles({
    importedTheme: {
      light: { background: "#ffffff", foreground: "#bbbbbb" },
      dark: { background: "#111111", foreground: "#444444" },
    },
  } as unknown as ThemeSettings);
  assert.ok(imported);
  assert.ok(ratio(imported.light, "foreground", "background") >= AA_TEXT);
  assert.ok(ratio(imported.dark, "foreground", "background") >= AA_TEXT);
  for (const key of CANONICAL_COLOR_KEYS) assert.ok(imported.dark[key], `imported dark misses ${key}`);
});

test("the default theme in globals.css passes WCAG AA without the guard", () => {
  assert.deepEqual(contrastFailures(defaultLight), []);
  assert.deepEqual(contrastFailures(defaultDark), []);
});

test("guard defaults mirror the globals.css default theme", () => {
  for (const key of CANONICAL_COLOR_KEYS) {
    assert.equal(DEFAULT_COLOR_TOKENS.light[key], defaultLight[key], `light ${key}`);
    assert.equal(DEFAULT_COLOR_TOKENS.dark[key], defaultDark[key], `dark ${key}`);
  }
});
