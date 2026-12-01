import Image from "next/image";
import { brandAssets, type BrandAssetKey } from "@/lib/config/brand-assets";
import { siteConfig } from "@/lib/config/site";
import { cx } from "@/lib/utilities/cx";

type LogoSize = "header" | "footer" | "hero";

/*
 * Heights only — the width always follows the file's own aspect ratio.
 * Header (compact logo, 6.92:1): 26px below 380px wide (≈180px wide, so logo + Menu button
 * fit on 320px screens), 32px from 380px (≈222px), 36px from 640px (≈249px).
 * Footer (horizontal logo, 5.74:1): 40px (≈230px).
 */
const heightClass: Record<LogoSize, string> = {
  header: "h-[26px] min-[380px]:h-8 sm:h-9",
  footer: "h-10",
  hero: "h-16 sm:h-20 lg:h-24",
};

interface BrandLogoProps {
  variant: BrandAssetKey;
  size: LogoSize;
  priority?: boolean;
  className?: string;
}

/**
 * Renders an APPROVED logo export from /public/brand, preserving its aspect
 * ratio (fixed height, automatic width). Until the owner supplies the export,
 * renders a clearly temporary text placeholder — never a recreated logo.
 */
export function BrandLogo({ variant, size, priority = false, className }: BrandLogoProps) {
  const asset = brandAssets[variant];

  if (asset) {
    return (
      <Image
        src={asset.src}
        alt={asset.alt}
        width={asset.width}
        height={asset.height}
        priority={priority}
        // max-w-none + shrink-0: never squeezed by a narrow flex row; object-contain as a last guard.
        className={cx("w-auto max-w-none shrink-0 object-contain", heightClass[size], className)}
      />
    );
  }

  const isHero = size === "hero";
  return (
    <span
      className={cx(
        "inline-flex items-center gap-3 rounded-sm border border-dashed border-placeholder-border",
        isHero ? "px-5 py-4" : "px-2.5 py-1",
        className,
      )}
      title="Temporary placeholder — approved ZillNeuron logo export not yet supplied"
      data-placeholder="brand-logo"
    >
      <span
        className={cx(
          "font-heading font-semibold tracking-tight text-text",
          isHero ? "text-h2" : "text-h4 leading-none",
        )}
      >
        {siteConfig.name}
      </span>
      {/* Reviewer-facing marker (hero/footer). Omitted in the header, where the logo sits inside a
          labelled link and extra visible text would no longer match the link's accessible name. */}
      {size === "header" ? null : (
        <span aria-hidden="true" className="text-caption uppercase tracking-[0.08em] text-text-muted">
          {isHero ? "Logo placeholder — approved export pending" : "Logo placeholder"}
        </span>
      )}
    </span>
  );
}
