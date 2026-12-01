/**
 * Approved brand asset manifest.
 *
 * Logo files are source-controlled in /public/brand and are NOT editable
 * as website content (W01 decision D10; ADR 0005). Add an entry only when the owner supplies
 * the approved export; never generate, redraw or approximate the logo.
 *
 * `null` = asset not yet supplied → components render a labelled placeholder.
 *
 * W05 (2026-12-01): owner-approved exports registered. `width`/`height` reproduce each
 * file's intrinsic aspect ratio (SVG viewBox × 10, rounded); components set only a height
 * and let the width follow, so the artwork is never stretched. `pnpm content:validate`
 * checks that every registered file exists, that the declared ratio matches the file,
 * and that SVGs contain no scripts or external references (repository-checks.ts).
 */
export interface BrandAsset {
  /** Path under /public, e.g. "/brand/zillneuron-horizontal-dark.svg". */
  src: string;
  width: number;
  height: number;
  alt: string;
}

export type BrandAssetKey =
  "horizontalWithSlogan" | "horizontal" | "compactHorizontal" | "vertical" | "symbol";

export const brandAssets: Record<BrandAssetKey, BrandAsset | null> = {
  // Primary logo with slogan (viewBox 1832.253 × 469.148). Not used in the page layout:
  // the slogan is unreadable at header size and is already the homepage h1.
  horizontalWithSlogan: {
    src: "/brand/zillneuron-primary-dark.svg",
    width: 18323,
    height: 4691,
    alt: "ZillNeuron — Built to Play. Designed to Think.",
  },
  // Footer (viewBox 1583.994 × 275.886).
  horizontal: {
    src: "/brand/zillneuron-horizontal-dark.svg",
    width: 15840,
    height: 2759,
    alt: "ZillNeuron",
  },
  // Header and mobile menu (viewBox 1498.589 × 216.483).
  compactHorizontal: {
    src: "/brand/zillneuron-compact-dark.svg",
    width: 14986,
    height: 2165,
    alt: "ZillNeuron",
  },
  vertical: null,
  // Standalone Neural Z/N symbol (viewBox 512 × 512); source of the icon files below.
  symbol: {
    src: "/brand/zillneuron-symbol.svg",
    width: 512,
    height: 512,
    alt: "ZillNeuron symbol",
  },
};

/** Browser and home-screen icons (owner-supplied exports in /public/brand). */
export const brandIcons = {
  /** Multi-size ICO (16–256 px). Also served at /favicon.ico via a rewrite (next.config.ts). */
  favicon: { src: "/brand/favicon.ico" },
  /** 512 × 512 PNG. */
  icon: { src: "/brand/icon.png", width: 512, height: 512, type: "image/png" },
  /** 180 × 180 PNG (Apple touch icon). */
  apple: { src: "/brand/apple-icon.png", width: 180, height: 180, type: "image/png" },
} as const;
