import type { MetadataRoute } from "next";
import { isIndexingEnabled } from "@/lib/config/env";
import { siteConfig } from "@/lib/config/site";
import { getSitemapEntries } from "@/lib/data/site";

/**
 * sitemap.xml, generated from validated content: only approved/published,
 * indexable public routes, and only when indexing is enabled by environment
 * (it is not, before launch). Drafts never appear.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  if (!isIndexingEnabled()) return [];
  return getSitemapEntries().map((entry) => ({
    url: new URL(entry.path, siteConfig.url).toString(),
    ...(entry.lastModified ? { lastModified: entry.lastModified } : {}),
  }));
}
