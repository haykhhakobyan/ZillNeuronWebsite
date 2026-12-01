import Image from "next/image";
import Link from "next/link";
import { resourceLabels } from "@/components/game/GameResourceLinks";
import { ArrowRightIcon } from "@/components/ui/icons";
import { gamePath } from "@/lib/config/routes";
import type { SupportDirectoryEntry } from "@/lib/content/public-access";

/**
 * Game support entries for the company support hub (W05). Generated from content:
 * every non-draft game with an available permanent resource, including games that
 * are no longer promoted. A resource that is still a placeholder is labelled
 * "In preparation" so the hub never implies help exists where it does not yet.
 * W06: the game's approved app icon (media.icon), when supplied, sits beside its title.
 */
export function SupportDirectory({ games }: { games: readonly SupportDirectoryEntry[] }) {
  return (
    <ul className="grid gap-6 lg:grid-cols-2">
      {games.map((game) => (
        <li key={game.internalId}>
          <article
            aria-labelledby={`support-${game.slug}`}
            className="flex h-full flex-col rounded-lg border border-border bg-surface p-6"
          >
            <div className="flex items-center gap-4">
              {game.icon ? (
                <Image
                  src={game.icon.src}
                  alt=""
                  width={game.icon.width}
                  height={game.icon.height}
                  sizes="56px"
                  className="size-12 shrink-0 rounded-[22%] sm:size-14"
                  data-testid="support-game-icon"
                />
              ) : null}
              <div className="min-w-0">
                <h3 id={`support-${game.slug}`} className="text-h4">
                  {game.title}
                </h3>
                {game.hasGamePage ? (
                  <p className="mt-1 text-body-sm">
                    <Link
                      href={gamePath(game.slug)}
                      className="text-text-muted underline underline-offset-4 hover:text-text"
                    >
                      {`View the ${game.shortName} game page`}
                    </Link>
                  </p>
                ) : null}
              </div>
            </div>
            <ul className="mt-5 divide-y divide-border border-y border-border">
              {game.resources.map((resource) => (
                <li key={resource.href}>
                  <Link
                    href={resource.href}
                    className="group flex min-h-12 items-center justify-between gap-4 py-2 text-body font-semibold text-text"
                  >
                    <span className="group-hover:underline group-hover:underline-offset-4">
                      {resourceLabels[resource.sub]}
                      <span className="sr-only">{` for ${game.shortName}`}</span>
                    </span>
                    <span className="flex items-center gap-3">
                      {resource.approved ? null : (
                        <span className="rounded-full border border-placeholder-border px-2.5 py-0.5 text-caption font-normal text-text-muted">
                          In preparation
                        </span>
                      )}
                      <ArrowRightIcon size={18} className="text-link" />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </article>
        </li>
      ))}
    </ul>
  );
}
