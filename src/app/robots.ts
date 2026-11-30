import type { MetadataRoute } from "next";
import { isIndexingEnabled } from "@/lib/config/env";
import { siteConfig } from "@/lib/config/site";

/**
 * robots.txt. Disallows everything until indexing is explicitly enabled at
 * launch (W10). Robots rules are NOT access control: drafts are protected by
 * never being rendered or shipped (W03), not by this file.
 */
export default function robots(): MetadataRoute.Robots {
  if (!isIndexingEnabled()) {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/dev"] },
    sitemap: `${siteConfig.url}/sitemap.xml`,
  };
}
