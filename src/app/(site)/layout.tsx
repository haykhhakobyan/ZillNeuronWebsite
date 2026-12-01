import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { DraftPreviewNotice } from "@/components/layout/DraftPreviewNotice";
import { PrototypeNotice } from "@/components/layout/PrototypeNotice";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SkipLink } from "@/components/layout/SkipLink";
import { brandIcons } from "@/lib/config/brand-assets";
import { isIndexingEnabled } from "@/lib/config/env";
import { siteConfig } from "@/lib/config/site";
import { getSiteSettings } from "@/lib/data/site";
import { inter, sora } from "@/lib/fonts";
import { defaultTitle, titleTemplate } from "@/lib/utilities/metadata";
import "@/styles/globals.css";

/*
 * Root layout for the public website route group "(site)".
 * There is intentionally no src/app/layout.tsx: the route group keeps its own
 * HTML shell, so any future separately-styled area (none is planned — see
 * ADR 0007) would not share it.
 */

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: { default: defaultTitle, template: titleTemplate },
  description: getSiteSettings().seo.defaultDescription,
  applicationName: siteConfig.name,
  robots: { index: isIndexingEnabled(), follow: isIndexingEnabled() },
  // Owner-supplied icon exports (docs/asset-inventory.md). One copy each, in public/brand/.
  icons: {
    icon: [
      { url: brandIcons.favicon.src, sizes: "any" },
      {
        url: brandIcons.icon.src,
        type: brandIcons.icon.type,
        sizes: `${brandIcons.icon.width}x${brandIcons.icon.height}`,
      },
    ],
    apple: [
      {
        url: brandIcons.apple.src,
        type: brandIcons.apple.type,
        sizes: `${brandIcons.apple.width}x${brandIcons.apple.height}`,
      },
    ],
  },
};

export const viewport: Viewport = {
  themeColor: "#101820",
  colorScheme: "dark",
};

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${sora.variable} ${inter.variable}`}>
      <body className="flex min-h-dvh flex-col">
        <SkipLink />
        <DraftPreviewNotice />
        <PrototypeNotice />
        <SiteHeader />
        <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
