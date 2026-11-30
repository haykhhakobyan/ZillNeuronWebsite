/**
 * Approved brand asset manifest.
 *
 * Logo files are source-controlled in /public/brand and are NOT editable
 * as website content (W01 decision D10; ADR 0005). Add an entry only when the owner supplies
 * the approved export; never generate, redraw or approximate the logo.
 *
 * `null` = asset not yet supplied → components render a labelled placeholder.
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
  horizontalWithSlogan: null,
  horizontal: null,
  compactHorizontal: null,
  vertical: null,
  symbol: null,
};
