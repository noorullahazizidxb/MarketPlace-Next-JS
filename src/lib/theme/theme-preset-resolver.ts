import {
  compatibilityThemes,
} from "./presets/theme-data";
import { guardThemeMode } from "./theme-contrast-guard";
import type { ThemeSettings } from "./types";

export type ResolvedThemePreset = {
  light: Record<string, string>;
  dark: Record<string, string>;
};

/**
 * The single preset-priority contract used by both SSR and the client.
 * Imported themes intentionally win, followed by the four built-in families.
 */
export function resolveThemePresetStyles(
  settings: ThemeSettings,
): ResolvedThemePreset | null {
  const raw = resolveRawPresetStyles(settings);
  if (!raw) return null;
  return {
    light: guardThemeMode(raw.light, "light"),
    dark: guardThemeMode(raw.dark, "dark"),
  };
}

/**
 * Picks the active preset without touching its values. Every preset (built-in,
 * custom or imported) then passes through the WCAG AA guard above, so SSR and
 * the client always paint the same, accessible tokens.
 */
function resolveRawPresetStyles(
  settings: ThemeSettings,
): ResolvedThemePreset | null {
  if (settings.importedTheme) {
    return {
      light: settings.importedTheme.light as Record<string, string>,
      dark: settings.importedTheme.dark as Record<string, string>,
    };
  }

  if (settings.selectedCustomThemeId) {
    const customPreset = settings.customThemePresets?.find(
      (preset) => preset.id === settings.selectedCustomThemeId,
    );
    if (customPreset) {
      return {
        light: customPreset.styles.light,
        dark: customPreset.styles.dark,
      };
    }
  }

  const candidates = [
    [settings.selectedTweakcnTheme, compatibilityThemes.tweakcn],
    [settings.selectedBrandTheme, compatibilityThemes.brand],
    [settings.selectedSidebarTheme, compatibilityThemes.sidebar],
    [settings.selectedTheme, compatibilityThemes.color],
  ] as const;

  for (const [selectedValue, themes] of candidates) {
    if (!selectedValue) continue;
    const preset = themes.find((theme) => theme.value === selectedValue)?.preset;
    if (preset) {
      return {
        light: preset.styles.light as Record<string, string>,
        dark: preset.styles.dark as Record<string, string>,
      };
    }
  }

  return null;
}

const appliedThemeVariableNames = new Set<string>();

/**
 * Replaces only variables previously owned by the theme engine. It never
 * sweeps every inline custom property, so unrelated runtime variables survive.
 */
export function replaceAppliedThemeVariables(
  root: HTMLElement,
  variables: Record<string, string | null | undefined>,
): void {
  for (const variable of appliedThemeVariableNames) {
    root.style.removeProperty(`--${variable}`);
  }
  appliedThemeVariableNames.clear();

  for (const [rawName, value] of Object.entries(variables)) {
    if (!value) continue;
    const name = rawName.startsWith("--") ? rawName.slice(2) : rawName;
    root.style.setProperty(`--${name}`, value);
    appliedThemeVariableNames.add(name);
  }
}
