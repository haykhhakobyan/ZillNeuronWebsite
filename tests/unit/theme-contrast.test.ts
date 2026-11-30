import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { requiredContrastPairs } from "@/lib/config/contrast-pairs";
import { contrastRatio, meetsAA } from "@/lib/utilities/contrast";
import { parseCustomProperties, resolveToken } from "@/lib/utilities/css-tokens";
import { themePresets } from "@/themes/presets";

const stylesDir = path.resolve(import.meta.dirname, "../../src/styles");
const read = (file: string) => readFileSync(path.join(stylesDir, file), "utf8");

const corporate = parseCustomProperties(read("tokens.css"), ":root");

describe("approved brand palette", () => {
  it.each([
    ["--zn-brand-deep-black", "#101820"],
    ["--zn-brand-neural-slate", "#263746"],
    ["--zn-brand-electric-teal", "#00c9b7"],
    ["--zn-brand-soft-white", "#f5f7fa"],
  ])("%s is exactly %s", (token, hex) => {
    expect(corporate[token]?.toLowerCase()).toBe(hex);
  });

  it("documents that Electric Teal on Soft White fails AA (use Teal Ink instead)", () => {
    expect(meetsAA(contrastRatio("#00C9B7", "#F5F7FA"), "ui")).toBe(false);
    expect(meetsAA(contrastRatio("#007A70", "#F5F7FA"), "text")).toBe(true);
  });
});

describe.each(Object.values(themePresets))("theme preset $id", (preset) => {
  const own = parseCustomProperties(read(preset.cssFile), preset.selector);

  it("is defined in its CSS file", () => {
    expect(Object.keys(own).length).toBeGreaterThan(10);
  });

  it.each(requiredContrastPairs)("$usage meets WCAG AA", (pair) => {
    const fg = resolveToken(pair.foreground, own, corporate);
    const bg = resolveToken(pair.background, own, corporate);
    expect(fg, pair.foreground).toMatch(/^#[0-9a-f]{6}$/i);
    expect(bg, pair.background).toMatch(/^#[0-9a-f]{6}$/i);
    const ratio = contrastRatio(fg!, bg!);
    expect(meetsAA(ratio, pair.kind), `${pair.usage}: ${ratio.toFixed(2)}:1`).toBe(true);
  });
});

describe("theme scoping", () => {
  it("game themes are scoped to a data-theme attribute, never :root", () => {
    for (const preset of Object.values(themePresets)) {
      if (preset.id === "corporate-dark") continue;
      expect(preset.selector.startsWith("[data-theme=")).toBe(true);
      expect(preset.dataTheme).not.toBeNull();
    }
  });
});
