import Link from "next/link";
import { GameStatus } from "@/components/game/GameStatus";
import { PlatformBadges } from "@/components/game/PlatformBadges";
import { ResponsiveImage } from "@/components/ui/ResponsiveImage";
import { ArrowRightIcon } from "@/components/ui/icons";
import { gamePath } from "@/lib/config/routes";
import type { Game } from "@/types/content";

interface GameCardProps {
  game: Game;
  headingLevel?: 2 | 3;
}

/**
 * Portfolio card. The whole card is clickable through one link (the title),
 * so screen readers hear a single, descriptive link per game.
 */
export function GameCard({ game, headingLevel = 3 }: GameCardProps) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  return (
    <article className="group relative flex h-full flex-col gap-5 rounded-lg border border-border bg-surface p-5 transition-colors duration-150 hover:border-border-strong">
      <div className="flex items-start gap-4">
        <div className="w-20 shrink-0">
          <ResponsiveImage
            asset={game.media.icon}
            placeholderLabel={`${game.title} icon`}
            aspectRatio="1 / 1"
            sizes="80px"
            compactPlaceholder
          />
        </div>
        <div className="min-w-0">
          <GameStatus game={game} />
          <Heading className="mt-3 text-h4">
            <Link
              href={gamePath(game.slug)}
              className="after:absolute after:inset-0 after:rounded-lg hover:underline hover:underline-offset-4"
            >
              {game.title}
            </Link>
          </Heading>
          {game.subtitle ? <p className="mt-1 text-body-sm text-text-muted">{game.subtitle}</p> : null}
        </div>
      </div>
      <p className="text-body text-text-secondary">{game.shortDescription}</p>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-3">
        <PlatformBadges platforms={game.platforms} />
        <span aria-hidden="true" className="inline-flex items-center gap-1 text-label text-link">
          View game <ArrowRightIcon size={16} />
        </span>
      </div>
    </article>
  );
}
