/**
 * Foreground/background token pairs that must meet WCAG AA in every theme.
 * Checked by tests/unit/theme-contrast.test.ts and shown on the design-system page.
 */
export interface ContrastPair {
  foreground: string;
  background: string;
  kind: "text" | "ui";
  usage: string;
}

export const requiredContrastPairs: readonly ContrastPair[] = [
  { foreground: "--zn-color-text", background: "--zn-color-bg", kind: "text", usage: "Body text" },
  {
    foreground: "--zn-color-text",
    background: "--zn-color-bg-secondary",
    kind: "text",
    usage: "Text on secondary sections",
  },
  { foreground: "--zn-color-text", background: "--zn-color-surface", kind: "text", usage: "Text on cards" },
  {
    foreground: "--zn-color-text-secondary",
    background: "--zn-color-bg",
    kind: "text",
    usage: "Secondary text",
  },
  {
    foreground: "--zn-color-text-secondary",
    background: "--zn-color-bg-secondary",
    kind: "text",
    usage: "Secondary text on sections",
  },
  { foreground: "--zn-color-text-muted", background: "--zn-color-bg", kind: "text", usage: "Muted text" },
  {
    foreground: "--zn-color-text-muted",
    background: "--zn-color-bg-secondary",
    kind: "text",
    usage: "Muted text on sections",
  },
  {
    foreground: "--zn-color-text-muted",
    background: "--zn-color-surface",
    kind: "text",
    usage: "Muted text on cards",
  },
  { foreground: "--zn-color-link", background: "--zn-color-bg", kind: "text", usage: "Links" },
  {
    foreground: "--zn-color-link",
    background: "--zn-color-bg-secondary",
    kind: "text",
    usage: "Links on sections",
  },
  { foreground: "--zn-color-link", background: "--zn-color-surface", kind: "text", usage: "Links on cards" },
  {
    foreground: "--zn-color-on-accent",
    background: "--zn-color-accent",
    kind: "text",
    usage: "Primary button label",
  },
  {
    foreground: "--zn-color-on-accent",
    background: "--zn-color-accent-hover",
    kind: "text",
    usage: "Primary button label (hover)",
  },
  { foreground: "--zn-color-focus", background: "--zn-color-bg", kind: "ui", usage: "Focus indicator" },
  {
    foreground: "--zn-color-focus",
    background: "--zn-color-surface",
    kind: "ui",
    usage: "Focus indicator on cards",
  },
  {
    foreground: "--zn-color-border-strong",
    background: "--zn-color-bg",
    kind: "ui",
    usage: "Strong borders (controls)",
  },
  { foreground: "--zn-color-success", background: "--zn-color-bg", kind: "text", usage: "Success status" },
  { foreground: "--zn-color-warning", background: "--zn-color-bg", kind: "text", usage: "Warning status" },
  { foreground: "--zn-color-error", background: "--zn-color-bg", kind: "text", usage: "Error status" },
  { foreground: "--zn-color-info", background: "--zn-color-bg", kind: "text", usage: "Info status" },
  {
    foreground: "--zn-color-info",
    background: "--zn-color-surface",
    kind: "text",
    usage: "Info status on cards",
  },
];
