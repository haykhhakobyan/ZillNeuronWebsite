# ADR 0005 — Source-controlled company logo assets

- **Status:** Accepted (W01 decision D10, owner-approved)
- **Date:** 2026-11-30

## Decision

Approved logo exports are stored unchanged in `public/brand/` and registered in `src/lib/config/brand-assets.ts`. They are not uploadable or replaceable through the CMS; the CMS may later only choose which approved variant appears where.

## Reasons

Protects the approved logo geometry and proportions and removes the malicious-SVG upload risk.

## Consequences

- Logo changes go through Git review.
- Until exports are supplied, a clearly labeled text placeholder is shown. The logo is never recreated in SVG, CSS or fonts.
