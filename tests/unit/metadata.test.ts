import { afterEach, describe, expect, it, vi } from "vitest";
import { buildPageMetadata, canonicalPath, titleTemplate } from "@/lib/utilities/metadata";
import { contrastRatio } from "@/lib/utilities/contrast";

afterEach(() => vi.unstubAllEnvs());

describe("metadata utilities", () => {
  it.each([
    ["/", "/"],
    ["/games/", "/games"],
    ["games", "/games"],
    ["/games#available", "/games"],
    ["/games?x=1", "/games"],
  ])("canonicalPath(%j) = %j", (input, expected) => {
    expect(canonicalPath(input)).toBe(expected);
  });

  it("uses the ZillNeuron title template", () => {
    expect(titleTemplate).toBe("%s | ZillNeuron");
  });

  it("keeps pages out of search engines while indexing is disabled", () => {
    vi.stubEnv("ZN_ALLOW_INDEXING", "false");
    expect(buildPageMetadata({ path: "/", indexable: true }).robots).toEqual({ index: false, follow: false });
  });

  it("never indexes placeholder pages, even when indexing is enabled", () => {
    vi.stubEnv("ZN_ALLOW_INDEXING", "true");
    expect(buildPageMetadata({ path: "/terms", indexable: false }).robots).toEqual({
      index: false,
      follow: false,
    });
    expect(buildPageMetadata({ path: "/", indexable: true }).robots).toEqual({ index: true, follow: true });
  });

  it("sets a canonical URL", () => {
    expect(buildPageMetadata({ path: "/games/" }).alternates?.canonical).toBe("/games");
  });
});

describe("contrast utility", () => {
  it("matches the WCAG reference values", () => {
    expect(contrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21, 5);
    expect(contrastRatio("#FFFFFF", "#FFFFFF")).toBeCloseTo(1, 5);
  });
});
