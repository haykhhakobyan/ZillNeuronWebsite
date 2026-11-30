# ADR 0001 — Next.js App Router

- **Status:** Accepted (W01, owner-approved)
- **Date:** 2026-11-30
- **W03 note:** The Payload-related reasons below no longer apply ([ADR 0007](0007-file-based-content-no-cms-no-database.md)); the decision itself stands. Cache Components stay disabled because W03 relies on the classic static-rendering model.

## Decision

Build the website with Next.js 16 (App Router), React 19 and TypeScript strict, using React Server Components by default and Client Components only for interactive leaf components.

## Reasons

Owner preference over Astro; first-class support by Payload CMS 3 and Vercel; static generation with on-demand revalidation suits content pages; minimal client JavaScript.

## Consequences

- Next.js "Cache Components" and partial prefetching stay **disabled** until Payload supports them and the owner approves (the create-next-app 16.4 template enables both by default; removed in W02).
- Patch releases (incl. Next.js scheduled security releases) are applied regularly.
