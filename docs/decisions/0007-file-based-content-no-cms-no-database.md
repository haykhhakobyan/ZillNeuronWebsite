# ADR 0007 — File-based content in Git; no CMS, no database, no admin panel

- **Status:** Accepted (W03, owner decision)
- **Date:** 2026-11-30
- **Supersedes:** [ADR 0002 — Embedded Payload CMS](0002-embedded-payload-cms.md)
- **Amends:** ADR 0001, 0003, 0004 and 0006 where their rationale referred to Payload (each carries a status note; their decisions stand)

## Previous decision

W01 recommended, and the owner approved, Payload CMS 3.x embedded in the Next.js app with the stock admin panel at `/admin`, Neon PostgreSQL and Cloudflare R2 (ADR 0002). W02 kept the toolchain compatible with Payload but did not install it.

## Reason for the change

After W02 the owner removed the database and deferred the CMS and admin panel. ZillNeuron is a one-person studio with a single announced game. The content changes rarely, the owner is a developer who already works in Git and an IDE, and an admin panel would bring permanent obligations — authentication with MFA, account recovery, roles, session security, a database with migrations, backups and restore drills, storage access control and cache invalidation for confidential media — that are disproportionate to what the site needs now.

## Revised decision

- All website content is stored as **JSON and ordinary Markdown files in Git** under `content/`, validated at build time with **Zod** schemas and a safe Markdown parser (`remark`, no MDX, no raw HTML).
- **No database** of any kind (no PostgreSQL/Neon, SQLite, MongoDB, MySQL, Redis, Firebase, Supabase).
- **No CMS** (no Payload, Sanity, Strapi, Directus, Keystatic, Decap or similar) and **no admin panel**, login, roles, editing UI or content write API.
- **No player accounts**, statistics, dashboards, purchases or tickets on the website.
- **Static public media** in `public/` — only for publicly intended files.
- Pages are **pre-rendered at build time**; content changes ship as a new deployment.
- Infrastructure target unchanged: Vercel Pro, Cloudflare DNS, one real business mailbox with aliases, Resend only if transactional mail is ever needed.

## Benefits

- No authentication surface, no secrets, no database or storage to secure, back up or migrate.
- Git provides history, review, diff, blame and restore for every content change.
- Fully static pages: fast, cheap, cacheable, nothing to break at runtime.
- Invalid content fails the build before anything is deployed.
- Lower running cost (planning budget about $350/year, mostly Vercel Pro and domain/email).

## Trade-offs

- Editing requires a text editor, Git and a deployment; there is no WYSIWYG editing, scheduling or live preview for non-developers.
- No per-field permissions or editorial workflow beyond Git branches and review.
- Drafts live in the same repository as published content. A private repository is **not** a confidentiality control, so truly confidential material must stay out of the repository entirely (see docs/content-management.md §14).
- Media is managed as files; large libraries or video hosting would need external services later.

## Consequences

- `src/lib/data/temporary-content.ts` is replaced by `content/` and the file-based provider in `src/lib/content/` (W03).
- The public data boundary (`src/lib/data/*`) is unchanged for pages; only its implementation moved.
- Security requirements for admin authentication, Payload access control, database isolation, migrations and storage access no longer apply. They return only as **conditional future requirements** if a CMS is ever approved (docs/security.md §8).
- W01 review refinements 1, 4, 5 and 7 (business email, confidential media, permanent legal/support resources, Blockmates fast-track) remain in force; 2, 3 and 6 (admin MFA, Payload Local API, migrations) are conditional.
- The roadmap is revised to ten milestones (docs/roadmap.md).
- A CMS or database may not be introduced without explicit owner approval and a new ADR.

## Future CMS migration

Possible but not automatic. Pages consume storage-independent domain types (`src/types/content.ts`) through public-safe access functions; a CMS adapter would map its records onto the same types. Migration steps, risks and the required security review are documented in [docs/future-cms-migration.md](../future-cms-migration.md).
