/**
 * W05 brand asset integration: the registered owner-supplied exports exist, are
 * declared with their real aspect ratio (no distortion), contain no active or
 * external content, and are wired into the icons and default social image.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { brandAssets, brandIcons } from "@/lib/config/brand-assets";
import { checkBrandAssets, intrinsicSize } from "@/lib/content/repository-checks";
import { getSiteSettings } from "@/lib/data/site";

const ROOT = process.cwd();

describe("registered brand assets (real files in public/brand)", () => {
  it("pass the brand asset checks", () => {
    expect(checkBrandAssets(ROOT)).toEqual([]);
  });

  it("use the approved exports in the header, mobile menu and footer", () => {
    expect(brandAssets.compactHorizontal?.src).toBe("/brand/zillneuron-compact-dark.svg");
    expect(brandAssets.horizontal?.src).toBe("/brand/zillneuron-horizontal-dark.svg");
    expect(brandAssets.symbol?.src).toBe("/brand/zillneuron-symbol.svg");
  });

  it("declare each logo with the file's own aspect ratio", () => {
    for (const asset of Object.values(brandAssets)) {
      if (!asset) continue;
      const real = intrinsicSize(path.join(ROOT, "public", asset.src))!;
      expect(Math.abs(asset.width / asset.height - real.width / real.height)).toBeLessThan(0.01);
    }
  });

  it("only use the approved brand colours in the logo SVGs", () => {
    for (const asset of Object.values(brandAssets)) {
      if (!asset) continue;
      const svg = fs.readFileSync(path.join(ROOT, "public", asset.src), "utf8");
      const colours = new Set([...svg.matchAll(/fill="(#[0-9a-f]{6})"/gi)].map((m) => m[1]!.toUpperCase()));
      for (const colour of colours) expect(["#00C9B7", "#F5F7FA"]).toContain(colour);
    }
  });

  it("configure the favicon, app icon, Apple touch icon and default social image", () => {
    expect(brandIcons.favicon.src).toBe("/brand/favicon.ico");
    expect(intrinsicSize(path.join(ROOT, "public", brandIcons.icon.src))).toEqual({
      width: 512,
      height: 512,
    });
    expect(intrinsicSize(path.join(ROOT, "public", brandIcons.apple.src))).toEqual({
      width: 180,
      height: 180,
    });
    const social = getSiteSettings().seo.defaultSocialImage;
    expect(social).toMatchObject({ src: "/brand/zillneuron-social.png", width: 1200, height: 630 });
    expect(intrinsicSize(path.join(ROOT, "public", social!.src))).toEqual({ width: 1200, height: 630 });
  });
});

describe("brand asset checks (temporary files)", () => {
  let root: string;
  beforeEach(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), "zn-brand-"));
    fs.mkdirSync(path.join(root, "public", "brand"), { recursive: true });
  });
  afterEach(() => fs.rmSync(root, { recursive: true, force: true }));

  const svg = (name: string, body = "<path d='M0 0h10v10z'/>", viewBox = "0 0 600 100") =>
    fs.writeFileSync(
      path.join(root, "public", "brand", name),
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">${body}</svg>`,
    );
  const png = (name: string, width: number, height: number) => {
    const bytes = Buffer.alloc(33);
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(bytes, 0);
    bytes.writeUInt32BE(13, 8);
    bytes.write("IHDR", 12, "ascii");
    bytes.writeUInt32BE(width, 16);
    bytes.writeUInt32BE(height, 20);
    fs.writeFileSync(path.join(root, "public", "brand", name), bytes);
  };
  const logo = (src: string, width = 6000, height = 1000) => ({
    logo: { src, width, height, alt: "ZillNeuron" },
  });
  const messages = (assets: Parameters<typeof checkBrandAssets>[1], icons = {}) =>
    checkBrandAssets(root, assets, icons)
      .map((i) => i.message)
      .join("\n");

  it("accepts a plain SVG declared with its own aspect ratio", () => {
    svg("logo.svg");
    expect(checkBrandAssets(root, logo("/brand/logo.svg"), {})).toEqual([]);
  });

  it("rejects a missing file", () => {
    expect(messages(logo("/brand/missing.svg"))).toMatch(
      /Brand asset not found: public\/brand\/missing\.svg/,
    );
  });

  it("rejects a declared size that would distort the logo", () => {
    svg("logo.svg");
    expect(messages(logo("/brand/logo.svg", 5000, 1000))).toMatch(/would be distorted/);
  });

  it.each([
    ["a script", "<script>alert(1)</script>"],
    ["an event handler", "<path onload='x()' d='M0 0'/>"],
    ["an external reference", "<use href='https://example.com/a.svg#x'/>"],
    ["an embedded image", "<image href='data:image/png;base64,AAAA'/>"],
    ["an external stylesheet URL", "<path style='fill:url(https://example.com/x)' d='M0 0'/>"],
  ])("rejects an SVG with %s", (_label, body) => {
    svg("logo.svg", body);
    expect(messages(logo("/brand/logo.svg"))).toMatch(
      /contains scripts, event handlers, embedded or external references/,
    );
  });

  it("requires icon PNGs to have their exact declared pixel size", () => {
    png("icon.png", 256, 256);
    expect(messages({}, { icon: { src: "/brand/icon.png", width: 512, height: 512 } })).toMatch(
      /Declared size 512×512 does not match public\/brand\/icon\.png \(256×256\)/,
    );
  });

  it("only accepts files inside /brand/", () => {
    expect(messages(logo("/games/x/logo.svg"))).toMatch(/is not a file in \/brand\//);
  });
});
