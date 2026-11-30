# Future CMS migration (not planned)

There is no CMS and none is planned ([ADR 0007](decisions/0007-file-based-content-no-cms-no-database.md)). This note records how one could be introduced later **if the owner explicitly approves it**, so the W03 design does not block that path. A migration would be a deliberate project, not an automatic switch.

## What already helps

- **Storage-independent domain model.** Pages and components use the types in `src/types/content.ts`, not file formats.
- **One public boundary.** Pages call only `src/lib/data/*` (`getGameBySlug`, `getListedGames`, `getGameDocument`, `getSiteSettings` …). Game functions are already async.
- **Central visibility rules** in `src/lib/data/visibility.ts`, independent of storage.
- **Validation rules** (slugs, store links, safe URLs, Markdown safety, permanent URLs, release readiness) are written down as code and tests and can be re-implemented as CMS field validation and hooks.
- **Generated JSON Schemas** (`schemas/content/`) document every field and allowed value — a ready reference for CMS collection definitions.
- **Publishing fixture site** (`tests/fixtures/sites/publishing`) and its browser tests describe the expected behaviour of every publishing state and can be reused to verify a CMS adapter.

## What a migration would involve

1. **Approval and ADR.** Choose the CMS, hosting model and costs; record a new ADR that supersedes or amends ADR 0007.
2. **Security review first** (docs/security.md §8): admin MFA, access control, Local-API-style bypasses (for Payload: `overrideAccess: false` on every public query), database/storage isolation, backups.
3. **Content model.** Recreate the schemas from `src/lib/content/schemas.ts` as CMS collections/globals; keep `internalId` immutable and slugs validated against reserved words.
4. **Adapter.** Implement a provider that returns the same domain types (or a repository with the shape of `ContentRepository`) and feed it to `createPublicContentAccess`, or reimplement `PublicContentAccess` directly. Settings getters in `src/lib/data/site.ts` are synchronous today and would become async (call sites in pages, layout and metadata would change).
5. **Rich text.** Map Markdown to the CMS's rich-text format (or keep Markdown fields). Keep the "no raw HTML, safe links" rules.
6. **Media.** Move files from `public/games/` to managed storage with private-by-default access for unpublished items and cache invalidation.
7. **Rendering and caching.** Decide between rebuild-on-publish (keeps today's static model) and on-demand revalidation; re-check that drafts cannot be served or cached publicly.
8. **Data migration.** One-time import of `content/` (scriptable from the existing loader output); verify page-by-page with the visual regression and e2e suites.
9. **Permanent URLs and redirects.** Port `permanent-routes.json` and `redirects.json` safeguards (e.g. block unpublishing a game whose legal URLs are registered).
10. **Decommission.** Remove the file provider only after parity is proven; Git history keeps the file-based content.

## Risks

Authentication and access-control mistakes, preview or draft leakage through caches or APIs, migration downtime for permanent legal URLs, higher running cost and maintenance, and loss of the simple Git-based review and restore workflow.
