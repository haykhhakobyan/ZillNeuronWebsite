# ADR 0004 — Tailwind CSS v4 with CSS custom-property tokens

- **Status:** Accepted (W01 approval; W02 implementation)
- **Date:** 2026-11-30
- **W03 note:** "Matching Payload's templates" is no longer a reason ([ADR 0007](0007-file-based-content-no-cms-no-database.md)); the PostCSS integration remains the standard, stable choice.

## Decision

Design tokens are CSS custom properties (`src/styles/tokens.css`, theme files in `src/styles/themes/`). Tailwind CSS v4 (PostCSS plugin) maps semantic utilities to those variables; Tailwind's default colors, fonts and type scale are disabled. No UI component library.

## Reasons

Zero-runtime styling, small CSS, consistent use of approved colors, and per-game theming by overriding variables inside `[data-theme]` without duplicating components.

## Consequences

- Components never contain raw hex values; contrast of every theme is unit-tested from the real CSS.
- The standard `@tailwindcss/postcss` integration is used instead of the template's new Turbopack loader, matching Payload's own templates.
