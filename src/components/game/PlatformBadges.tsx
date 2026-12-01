import { presentedPlatformStatus, storeActions } from "@/lib/data/visibility";
import { cx } from "@/lib/utilities/cx";
import type { Game, GamePlatform, PlatformId, PlatformStatus } from "@/types/content";

export const platformNames: Record<PlatformId, string> = {
  android: "Android",
  ios: "iOS",
  windows: "Windows",
  steam: "Steam",
  web: "Web",
  other: "Other platforms",
};

const statusText: Record<Exclude<PlatformStatus, "hidden">, string> = {
  "coming-soon": "Coming soon",
  testing: "In testing",
  live: "Available",
  removed: "No longer available",
};

/** Platforms that may be shown publicly. Hidden platforms never render. */
export function visiblePlatforms(platforms: readonly GamePlatform[]): GamePlatform[] {
  return platforms.filter((p) => p.status !== "hidden");
}

interface PlatformBadgesProps {
  /** Lifecycle and platforms decide what each platform is presented as. */
  game: Pick<Game, "lifecycle" | "platforms">;
  /**
   * Render store links for platforms with an active store action. Only the game hero
   * does this; cards and the spotlight are wholly clickable and stay informational.
   */
  storeLinks?: boolean;
  /** Used in the accessible name of store links. */
  gameName?: string;
  className?: string;
}

/**
 * Text-based platform availability. A platform reads "Available" (and can link to its
 * store) only when storeActions() allows it: a released game, a "live" platform and a
 * store URL the owner confirmed. Otherwise the status is presented consistently with the
 * game's lifecycle (presentedPlatformStatus). Official badge artwork replaces the text
 * in W06. Never rendered for hidden platforms or private testing tracks.
 */
export function PlatformBadges({ game, storeLinks = false, gameName, className }: PlatformBadgesProps) {
  const shown = visiblePlatforms(game.platforms);
  if (shown.length === 0) return null;
  const actionable = new Set(storeLinks ? storeActions(game).map((p) => p.platform) : []);
  return (
    <ul aria-label="Platform availability" className={cx("flex flex-wrap gap-2", className)}>
      {shown.map((p) => (
        <li
          key={p.platform}
          className="inline-flex items-center gap-2 rounded-md border border-border-strong px-3 py-1.5 text-body-sm"
        >
          {actionable.has(p.platform) && p.storeUrl ? (
            <a
              href={p.storeUrl}
              rel="noopener noreferrer"
              className="font-semibold text-link underline underline-offset-4 hover:text-text"
            >
              {platformNames[p.platform]}
              <span className="sr-only">{` — open the ${gameName ?? "game"} store listing`}</span>
            </a>
          ) : (
            <span className="font-semibold text-text">{platformNames[p.platform]}</span>
          )}
          <span aria-hidden="true" className="text-text-muted">
            ·
          </span>
          <span className="text-text-secondary">{statusText[presentedPlatformStatus(game, p)]}</span>
        </li>
      ))}
    </ul>
  );
}
