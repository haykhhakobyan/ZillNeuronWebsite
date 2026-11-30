import { storeActions } from "@/lib/data/visibility";
import { cx } from "@/lib/utilities/cx";
import type { GameLifecycle, GamePlatform, PlatformId, PlatformStatus } from "@/types/content";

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
  platforms: readonly GamePlatform[];
  /** Needed to offer store actions; without it the list is informational only. */
  lifecycle?: GameLifecycle;
  /** Used in the accessible name of store links. */
  gameName?: string;
  className?: string;
}

/**
 * Text-based platform availability. A platform links to its store only when
 * storeActions() allows it: "live", a store URL the owner confirmed, and a game
 * that is not discontinued. Official badge artwork replaces the text in W06.
 * Never rendered for unreleased platforms or private testing tracks.
 */
export function PlatformBadges({ platforms, lifecycle, gameName, className }: PlatformBadgesProps) {
  const shown = visiblePlatforms(platforms);
  if (shown.length === 0) return null;
  const actionable = new Set(
    lifecycle ? storeActions({ lifecycle, platforms: [...platforms] }).map((p) => p.platform) : [],
  );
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
          <span className="text-text-secondary">
            {statusText[p.status as Exclude<PlatformStatus, "hidden">]}
          </span>
        </li>
      ))}
    </ul>
  );
}
