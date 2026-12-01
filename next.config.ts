import type { NextConfig } from "next";
import { readRedirectsForNextConfig } from "./src/lib/content/redirect-file";
import { buildDirName } from "./src/lib/content/roots";

/**
 * ZillNeuron.Website — Next.js configuration.
 *
 * Deliberately NOT enabled: cacheComponents and partialPrefetching (removed
 * from the create-next-app template in W02). W03 relies on the classic static
 * model — every content page is pre-rendered at build time, `dynamicParams`
 * is false on game routes — and content changes ship as a new deployment.
 * Re-evaluate only with owner approval.
 */
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  },
];

const nextConfig: NextConfig = {
  // ".next", or ".next-fixture" for automated-test fixture builds (src/lib/content/roots.ts).
  distDir: buildDirName(),
  poweredByHeader: false,
  reactStrictMode: true,
  images: {
    formats: ["image/avif", "image/webp"],
    // Static media only (public/). No remote image hosts.
    remotePatterns: [],
  },
  /*
   * Pages are pre-rendered, but on-demand 404 responses run the shared layout,
   * which loads (and re-validates) content/. Make sure the files are present
   * in server functions. They are server-side only and never served; drafts
   * are filtered before rendering. Confidential material must not be in
   * content/ at all (docs/content-management.md).
   */
  outputFileTracingIncludes: {
    "/*": ["./content/**/*"],
  },
  /*
   * Defense in depth: local-only folders must never be traced into server
   * functions (they are also git-ignored and listed in .vercelignore).
   */
  outputFileTracingExcludes: {
    "/*": ["./confidential/**/*", "./private-assets/**/*", "./tests/**/*", "./templates/**/*"],
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  /**
   * Browsers and crawlers also request /favicon.ico directly. Serve the owner-supplied
   * file from public/brand/ instead of keeping a second copy at the site root.
   */
  async rewrites() {
    return [{ source: "/favicon.ico", destination: "/brand/favicon.ico" }];
  },
  /** Source-controlled redirects (content/settings/redirects.json), validated before every build. */
  async redirects() {
    return readRedirectsForNextConfig(process.cwd()).map(({ source, destination, permanent }) => ({
      source,
      destination,
      permanent,
    }));
  },
};

export default nextConfig;
