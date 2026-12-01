import type { Metadata } from "next";
import { isIndexingEnabled } from "@/lib/config/env";
import { siteConfig } from "@/lib/config/site";
import { getSiteSettings } from "@/lib/data/site";
import type { MediaAsset } from "@/types/content";

export const titleTemplate = `%s | ${siteConfig.name}`;
export const defaultTitle = `${siteConfig.name} — ${siteConfig.slogan}`;

interface PageMetadataInput {
  title?: string;
  description?: string;
  /** Path beginning with "/", used for the canonical URL. */
  path: string;
  /** Set false for placeholders/dev pages; ignored while site indexing is off. */
  indexable?: boolean;
  /** Approved social image; falls back to the site default (none yet). */
  image?: MediaAsset | null;
}

/** Normalize a path for canonical URLs: leading slash, no trailing slash, no hash/query. */
export function canonicalPath(path: string): string {
  const clean = path.split(/[?#]/)[0] ?? "/";
  const withSlash = clean.startsWith("/") ? clean : `/${clean}`;
  return withSlash.length > 1 ? withSlash.replace(/\/+$/, "") : "/";
}

/**
 * Build route metadata. The canonical URL is always derived from the route
 * path — content can never set an arbitrary canonical URL. The default
 * description and social image come from content/settings/site.json.
 */
export function buildPageMetadata({
  title,
  description,
  path,
  indexable = true,
  image,
}: PageMetadataInput): Metadata {
  const canonical = canonicalPath(path);
  const index = indexable && isIndexingEnabled();
  const { seo } = getSiteSettings();
  const socialImage = image ?? seo.defaultSocialImage;
  return {
    ...(title ? { title } : {}),
    description: description ?? seo.defaultDescription,
    alternates: { canonical },
    robots: { index, follow: index },
    // Large preview card wherever the default or page social image is used.
    ...(socialImage ? { twitter: { card: "summary_large_image" as const } } : {}),
    openGraph: {
      type: "website",
      siteName: siteConfig.name,
      locale: siteConfig.locale.replace("-", "_"),
      url: canonical,
      title: title ?? defaultTitle,
      description: description ?? seo.defaultDescription,
      ...(socialImage
        ? {
            images: [
              {
                url: socialImage.src,
                width: socialImage.width,
                height: socialImage.height,
                alt: socialImage.alt,
              },
            ],
          }
        : {}),
    },
  };
}
