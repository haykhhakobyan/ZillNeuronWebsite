# New game template

This folder is **not** part of the website: games are discovered only from
`content/games/`. Nothing here is ever built or published.

Fastest way (Command Prompt, in the project folder):

    pnpm content:new-game my-game --title "My Game: Subtitle"

That copies this template to `content/games/my-game/` as a **draft**, fills in
the identifier and slug, and never overwrites anything. Then follow the
checklist below. Manual alternative: copy this folder to
`content/games/<slug>/`, delete this README, and replace every `new-game` with
your slug.

Full guide: `docs/game-publishing.md`.

## Files

| File                | Purpose                                                                                   |
| ------------------- | ----------------------------------------------------------------------------------------- |
| `game.json`         | All game data. Values starting with `REPLACE:` must be replaced before publishing.        |
| `description.md`    | Optional long description. Delete it if not needed.                                       |
| `privacy.md`        | Privacy policy — **placeholder**. Only owner-approved text may ever be marked `approved`. |
| `terms.md`          | Terms of use — **placeholder**.                                                           |
| `support.md`        | Player support — **placeholder**.                                                         |
| `delete-account.md` | Account deletion — keep only if players can have accounts (`accountDeletionApplicable`).  |

The legal and support files are intentionally empty. Never copy legal text
from another product or write it yourself without approval.

## Checklist

1. **May it exist in the repository yet?** Unannounced or confidential games
   stay in the local `confidential/` folder (never committed), not here.
2. `internalId` — permanent; never change it later. `slug` — the URL name;
   must equal the folder name.
3. Replace every `REPLACE:` value (validation lists any left over).
4. Platforms: start with `hidden`. Announce with `coming-soon` / `testing`.
   Use `live` only with the official public store URL, then open it yourself
   and set `"storeUrlConfirmed": true`. Never add testing links.
5. Accounts: if the game has no player accounts, set
   `"accountDeletionApplicable": false` and delete `delete-account.md`.
6. Media: only approved, public files, in `public/games/<slug>/` (lowercase
   names; png, jpg, webp or avif), each listed in `media` with real width,
   height and alt text. Do not add media while the game is a draft.
7. `pnpm content:validate` — draft notices are fine; fix errors.
8. Preview: `.env.local` with `ZN_PREVIEW_DRAFTS=true`, then `pnpm dev`.
9. Publish only after approval: `"publication": "published"`, choose the
   `lifecycle`, optionally `"featured": true`, add the permanent URLs to
   `content/settings/permanent-routes.json` (each with `"gameId"` = the
   game's `internalId`), run `pnpm check`, commit.

## Platform examples

    { "platform": "android", "status": "hidden" }
    { "platform": "ios", "status": "coming-soon", "releaseNote": "Planned for 2027" }
    { "platform": "android", "status": "testing" }
    { "platform": "android", "status": "live", "storeUrl": "https://play.google.com/store/apps/details?id=<package>", "storeUrlConfirmed": true }
    { "platform": "steam", "status": "removed" }
