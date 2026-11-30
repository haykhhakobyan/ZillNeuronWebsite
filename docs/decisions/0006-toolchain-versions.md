# ADR 0006 — Toolchain versions (TypeScript 6, ESLint 9, pnpm 12)

- **Status:** Accepted (W02 technical decision)
- **Date:** 2026-11-30
- **W03 note:** Payload compatibility is no longer a constraint ([ADR 0007](0007-file-based-content-no-cms-no-database.md)). The versions stand; future upgrades follow Next.js, React and typescript-eslint support only.

## Decision

- **TypeScript 6.0.x**, not 7.x.
- **ESLint 9.x** with eslint-config-next 16.4.6, not ESLint 10.
- **pnpm 12.23.0** pinned via `packageManager`.
- **Node 24 LTS** recommended (engines `^22.23.5 || ^24.22.3`, matching Payload 3.94).

## Reasons

- TypeScript 7 ships without the JavaScript compiler API used by typescript-eslint (supports `<6.1`) and by default Next.js type checking.
- eslint-config-next's React, import and jsx-a11y plugins declare peer support only up to ESLint 9.
- Vercel's documentation lists pnpm 12 as supported; pnpm's docs recommend installing it with npm on Windows.

## Consequences

- ESLint 9 is end-of-life upstream: revisit when eslint-config-next supports ESLint 10.
- Revisit TypeScript 7 when typescript-eslint and Payload support it.
