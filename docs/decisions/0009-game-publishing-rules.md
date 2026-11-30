# ADR 0009 — Game publishing rules, release readiness and the test fixture site

- **Status:** Accepted (W04)
- **Date:** 2026-12-01
- **Builds on:** [ADR 0007](0007-file-based-content-no-cms-no-database.md), [ADR 0008](0008-content-validation-and-markdown.md)

## Context

W03 introduced file-based content with central visibility rules. W04 had to make game publishing reliable for a single owner without a CMS: every lifecycle/publication combination, multi-platform releases, store links, permanent legal URLs, confidential material and a convenient editing workflow.

## Decisions

1. **Existing enums are kept.** Lifecycle (`in-development` … `discontinued`) and publication (`draft`, `published`, `unpublished`) already expressed the required concepts. No state machine: unusual combinations produce warnings, never blocks on legitimate business decisions.
2. **Collections** are computed only in `src/lib/data/visibility.ts`: listed, upcoming, available, featured (excludes discontinued) and a "catalogue" for listed games that are neither upcoming nor available (shown as "More games" on `/games`, hidden when empty). No new public routes.
3. **Store actions require owner confirmation** (`storeUrlConfirmed`). Offline validation checks host and URL structure only; it cannot know whether a listing exists or belongs to ZillNeuron. A released game without a store action is labelled "Released", never "Available now". Discontinued games never show store actions.
4. **Deterministic order**: `displayOrder`, title (code-point order), `internalId`.
5. **Two validation levels**: `content:validate` (valid to build; CI and every build) and `content:validate:release` (ready to launch; separate `release-blocker` severity). URL continuity (a placeholder page) is distinguished from resource readiness (an approved document with a way to act).
6. **Permanent legal URLs** may only be redirected to the same kind of resource.
7. **Confidential workspace**: a git-ignored `confidential/` folder, excluded from Vercel uploads, tooling and server tracing, with byte and text checks against `content/`, `public/` and the build output. Not a guarantee; the documented rule remains "never in `content/` or `public/`".
8. **Editor assistance** through JSON Schemas generated from the Zod schemas (`$schema` lines in content files plus `.vscode/settings.json`), with a staleness check inside `content:validate`. Zod remains authoritative.
9. **New-game template and scaffold** (`templates/game/`, `pnpm content:new-game`): draft-only, never overwrites, no store links, placeholder legal files, `REPLACE:` markers that block publication.
10. **Test fixture site** selected by `ZN_FIXTURE_SITE=<name>` (existing folder under `tests/fixtures/sites/` only), built to `.next-fixture/`, bannered, and rejected by the release check. It lets browser tests exercise every publishing state on a real production build without fictional games in real content.

## Consequences

- No new dependencies; Zod 4's built-in `z.toJSONSchema` is used.
- `pnpm test:e2e` builds two production sites (about one extra minute).
- Small, state-dependent visible changes exist only for states the real content does not use yet (documented in the W04 report); the design-system page shows one additional status badge ("Released").
