# Blockmates — Website media / W06 handoff

## Installation

Extract the archive at `C:\Users\haykh\Documents\Projects\Git\Web\ZillNeuron` and merge the supplied `public` directory. Do not replace the existing public directory or any corporate brand assets. The only asset subtree is `public/games/blockmates/`. Copy the README, inventory and handoff to your preferred nonpublic documentation location if desired; they are not website media.

## Asset mapping

| Purpose | Public URL | Size |
|---|---|---|
| homepage spotlight and portfolio art | `/games/blockmates/artwork/blockmates-featured-game.webp` | 1600 × 1200 |
| optional landscape promotional art | `/games/blockmates/artwork/blockmates-landscape-key-art.webp` | 1920 × 1080 |
| game hero | `/games/blockmates/artwork/blockmates-portrait-key-art.webp` | 1080 × 1920 |
| game-specific social preview | `/games/blockmates/artwork/blockmates-social.png` | 1200 × 630 |
| app icon | `/games/blockmates/icon/blockmates-icon.png` | 512 × 512 |
| smaller transparent symbol | `/games/blockmates/logo/blockmates-symbol-512.png` | 512 × 512 |
| full-resolution transparent symbol | `/games/blockmates/logo/blockmates-symbol.png` | 1024 × 1024 |
| authentic screenshot | `/games/blockmates/screenshots/01-level-17-three-blocks.webp` | 1080 × 1920 |
| authentic screenshot | `/games/blockmates/screenshots/02-level-02-two-blocks.webp` | 1080 × 1920 |
| authentic screenshot | `/games/blockmates/screenshots/03-level-05-obstacles.webp` | 1080 × 1920 |
| authentic screenshot | `/games/blockmates/screenshots/04-level-20-three-blocks.webp` | 1080 × 1920 |
| authentic screenshot | `/games/blockmates/screenshots/05-level-25-advanced.webp` | 1080 × 1920 |
| authentic screenshot | `/games/blockmates/screenshots/06-level-06-hint.webp` | 1080 × 1920 |
| authentic screenshot | `/games/blockmates/screenshots/07-level-29-result.webp` | 1080 × 1920 |
| authentic screenshot | `/games/blockmates/screenshots/08-level-selection.webp` | 1080 × 1920 |
| authentic screenshot | `/games/blockmates/screenshots/09-level-29-in-progress.webp` | 1080 × 1920 |
| authentic screenshot | `/games/blockmates/screenshots/10-main-menu.webp` | 1080 × 1920 |
| authentic screenshot | `/games/blockmates/screenshots/11-settings.webp` | 1080 × 1920 |

Use the first eight gallery images (01–08) in that order by default. Images 09–11 are optional alternatives. Keep complete captures visible without stretching or cropping gameplay. Use the actual validated schema; the JSON inventory is a reference, not a ready-to-paste game.json.

## Provenance and constraints

- All website artwork derives from the existing Batch 4 compositions. The three key art files are optimized WebP versions at original dimensions. Social art and the 512 px icon are unchanged PNGs.
- Ten original WebP screenshots are copied byte-for-byte. The main menu is converted from its original PNG to high-quality WebP at the same dimensions. No gameplay elements are redrawn or altered.
- The transparent symbol is exported from the original supplied Logo.webp, in 1024 px and 512 px PNG sizes. It is the symbol only, not a standalone wordmark. The wordmark appearing in promotional artwork was extracted from the main menu in Batch 4; no original transparent wordmark source was supplied.
- MainBackground.webp is NOT included as a site texture. It was used only in the approved icon; original game captures naturally retain their in-game paper background. Use CSS colors or separately approved decorative assets for the web page.
- Existing promotional captions use Comic Neue (Kalam was unavailable at artwork creation). The game screenshots retain original game typography. Use Kalam on the website only if a properly licensed font is available; do not substitute a logo font.
- The assets do not establish production store availability or legal readiness. Do not publish private store links or claim a release. Review the artwork against the final build and confirm applicable asset usage rights.
- This package contains no generated gameplay concepts, external fonts, shop capture or trailer.

See `asset-inventory.json` for alt text, source filenames, gallery order, dimensions and checksums. See `W06-media-handoff.md` for implementation instructions.
