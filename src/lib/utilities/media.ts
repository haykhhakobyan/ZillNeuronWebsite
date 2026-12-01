import type { MediaAsset } from "@/types/content";

/** CSS aspect-ratio of a media asset, e.g. "1080 / 1920", so frames match the file exactly. */
export function assetRatio(asset: Pick<MediaAsset, "width" | "height">): string {
  return `${asset.width} / ${asset.height}`;
}

/** True when the asset is taller than it is wide (e.g. a phone capture or portrait key art). */
export function isPortrait(asset: Pick<MediaAsset, "width" | "height">): boolean {
  return asset.height > asset.width;
}
