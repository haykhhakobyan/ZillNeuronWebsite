# Website content

Everything the public website says lives in this folder as JSON and Markdown
files tracked in Git. There is no database and no admin panel.

Read **docs/content-management.md** (and **docs/game-publishing.md** for games) before editing. New game: `pnpm content:new-game <slug>`. After any change run:

    pnpm content:validate

- `settings/` — site-wide settings, navigation, feature flags, redirects,
  permanent URLs
- `company/` — homepage, games portfolio text (`portfolio.json`), about,
  support, contact and the website's legal documents
- `games/<slug>/` — one folder per game (`game.json` plus its legal and
  support documents). New folders are discovered automatically.

Never put confidential information here or in `public/`: a private
repository is not a confidentiality control.
