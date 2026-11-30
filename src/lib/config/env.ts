/**
 * Server-side environment flags.
 *
 * W03 requires NO credentials, database or CMS secrets. Any future server-only
 * secret (e.g. RESEND_API_KEY) is validated here and must never be prefixed
 * with NEXT_PUBLIC_.
 */

/**
 * Search-engine indexing is OFF unless explicitly enabled. The site is a
 * pre-launch prototype; production indexing is switched on at launch (W10).
 * Content files cannot enable indexing. Robots directives are not access control.
 */
export function isIndexingEnabled(): boolean {
  return process.env.ZN_ALLOW_INDEXING === "true";
}

/**
 * Development-only routes (e.g. /dev/design-system) are available in
 * `next dev`, and in a production build only when ZN_ENABLE_DEV_ROUTES=true
 * (used by the local Playwright run). Never set it on a public deployment.
 */
export function areDevRoutesEnabled(): boolean {
  return process.env.NODE_ENV !== "production" || process.env.ZN_ENABLE_DEV_ROUTES === "true";
}

/**
 * Local draft preview: renders draft games as if published, with a visible
 * banner. Works ONLY under `next dev` (NODE_ENV=development). Production
 * builds (`next build`, Vercel production and preview deployments) always
 * run with NODE_ENV=production, so drafts can never be previewed publicly.
 */
/** Automated-test fixture site (src/lib/content/roots.ts). Never set on a deployment. */
export function isFixtureSite(): boolean {
  return Boolean(process.env.ZN_FIXTURE_SITE?.trim());
}

export function isDraftPreviewEnabled(): boolean {
  return process.env.NODE_ENV === "development" && process.env.ZN_PREVIEW_DRAFTS === "true";
}
