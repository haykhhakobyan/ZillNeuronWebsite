import Image from "next/image";
import type { MediaAsset } from "@/types/content";
import { AssetPlaceholder } from "@/components/ui/AssetPlaceholder";
import { cx } from "@/lib/utilities/cx";

interface ResponsiveImageProps {
  asset: MediaAsset | null;
  /** Shown when `asset` is null. */
  placeholderLabel: string;
  /** Frame aspect ratio, e.g. "9 / 19.5". The image is fitted without distortion. */
  aspectRatio: string;
  sizes: string;
  priority?: boolean;
  fit?: "cover" | "contain";
  compactPlaceholder?: boolean;
  className?: string;
}

/**
 * Renders an approved image inside a fixed-ratio frame (no layout shift,
 * no stretching), or a labelled placeholder when the asset is missing.
 */
export function ResponsiveImage({
  asset,
  placeholderLabel,
  aspectRatio,
  sizes,
  priority = false,
  fit = "cover",
  compactPlaceholder = false,
  className,
}: ResponsiveImageProps) {
  if (!asset) {
    return (
      <AssetPlaceholder
        label={placeholderLabel}
        aspectRatio={aspectRatio}
        compact={compactPlaceholder}
        className={className}
      />
    );
  }
  return (
    <div className={cx("relative w-full overflow-hidden rounded-lg", className)} style={{ aspectRatio }}>
      <Image
        src={asset.src}
        alt={asset.alt}
        fill
        sizes={sizes}
        // `priority` = load eagerly, without a <link rel=preload> or high fetch priority (W06:
        // preloading below-the-text key art competed with the fonts on phones; see GameHero).
        loading={priority ? "eager" : undefined}
        className={fit === "cover" ? "object-cover" : "object-contain"}
      />
    </div>
  );
}
