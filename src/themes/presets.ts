/**
 * Theme preset registry.
 *
 * A preset is a named set of CSS custom properties (see src/styles/tokens.css and
 * src/styles/themes/*.css). Game pages apply a preset to their content area via
 * `data-theme`; the shared header/footer always stay on the corporate theme.
 *
 * Presets are source-controlled. A game chooses one in content/games/<slug>/game.json
 * (appearance.themePreset); free-form colors, CSS or HTML are never accepted.
 */
import type { ThemePresetId } from "@/types/content";

export interface ThemePreset {
  id: ThemePresetId;
  label: string;
  /** Value written to the data-theme attribute. `null` = default corporate tokens. */
  dataTheme: string | null;
  colorScheme: "dark" | "light";
  /** CSS file that defines the preset (relative to src/styles). */
  cssFile: string;
  /** CSS selector that holds the preset's custom properties. */
  selector: string;
  status: "approved-brand" | "provisional";
  note: string;
}

export const themePresets: Record<ThemePresetId, ThemePreset> = {
  "corporate-dark": {
    id: "corporate-dark",
    label: "ZillNeuron Corporate Dark",
    dataTheme: null,
    colorScheme: "dark",
    cssFile: "tokens.css",
    selector: ":root",
    status: "approved-brand",
    note: "Approved brand palette plus provisional supplementary shades.",
  },
  "blockmates-paper-light": {
    id: "blockmates-paper-light",
    label: "Blockmates Paper Light",
    dataTheme: "blockmates-paper-light",
    colorScheme: "light",
    cssFile: "themes/blockmates-paper-light.css",
    selector: '[data-theme="blockmates-paper-light"]',
    status: "provisional",
    note: "Provisional. Replace with colors taken from approved Blockmates assets.",
  },
};

export function getThemePreset(id: ThemePresetId): ThemePreset {
  return themePresets[id];
}

/** Attributes to spread onto a themed content wrapper. */
export function themeAttributes(id: ThemePresetId): { "data-theme"?: string } {
  const preset = getThemePreset(id);
  return preset.dataTheme ? { "data-theme": preset.dataTheme } : {};
}
