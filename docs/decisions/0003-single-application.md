# ADR 0003 — Single application, route-group root layouts

- **Status:** Accepted (W01, owner-approved); structure implemented W02
- **Date:** 2026-11-30
- **W03 note:** No `(payload)` route group will be added ([ADR 0007](0007-file-based-content-no-cms-no-database.md)). The single application and the `(site)` root layout stand; `/admin` and `/api` are simply unused.

## Decision

One Next.js application and repository (no monorepo, no separate CMS server). The public site lives in `src/app/(site)/` with its own root layout; Payload will add `src/app/(payload)/` with its own root layout. There is no `src/app/layout.tsx`.

## Reasons

Minimal infrastructure; Payload's documented integration pattern; the admin and public site never share HTML shells, CSS or fonts.

## Consequences

- Unmatched URLs are handled by `(site)/[...missing]` → branded 404 (avoids the experimental `global-not-found`). Specific routes such as `/admin` and `/api` take precedence.
- Navigating between the two root layouts causes a full page load (acceptable: admin vs public site).
