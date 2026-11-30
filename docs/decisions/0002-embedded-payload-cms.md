# ADR 0002 — Embedded Payload CMS

- **Status:** **Superseded** by [ADR 0007](0007-file-based-content-no-cms-no-database.md) in W03 (owner decision: no CMS, no database, no admin panel). Kept unchanged below as the historical record.
- **Original status:** Accepted (W01, owner-approved); implementation planned for W03 — never implemented
- **Date:** 2026-11-30

## Decision

Use Payload CMS 3.x (MIT), installed inside the same Next.js application, with the stock Payload admin at `/admin`, Neon PostgreSQL and Cloudflare R2. Fallback if ever needed: Sanity.

## Reasons

One codebase, deployment and auth system; native drafts, versions/restore, scheduling, live preview, access control and localization; data in a database ZillNeuron controls; no per-seat CMS fees.

## Consequences

- Payload 3.94 constraints are respected from W02: Next `>=16.4.5 <17`, React `^19.3.1`, Node `^22.23.5 || ^24.22.3`.
- Payload has no built-in MFA: MFA must be added and reviewed before `/admin` is public (W03).
- The Local API bypasses access control by default — public queries must use `overrideAccess: false`.
- Payload Cloud is paused for new projects; Payload is self-hosted on Vercel.
