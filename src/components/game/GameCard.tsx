import Image from "next/image";
import Link from "next/link";
import { GameStatus } from "@/components/game/GameStatus";
import { PlatformBadges } from "@/components/game/PlatformBadges";
import { ResponsiveImage } from "@/components/ui/ResponsiveImage";
import { ArrowRightIcon } from "@/components/ui/icons";
import { gamePath } from "@/lib/config/routes";
import { themeAttributes } from "@/themes/presets";
import type { Game } from "@/types/content";

interface GameCardProps {
  game: Game;
  headingLevel?: 2 | 3;
  /** "eager" for a card that starts inside the first viewport (the first card of a page). */
  artLoading?: "eager" | "lazy";
}

/**
 * Portfolio card. The whole card is clickable through one link (the title),
 * so screen readers hear a single, descriptive link per game.
 * W06: when the game supplies promotional artwork (media.promo) it heads the card at
 * its own aspect ratio (decorative here: the title link names the card); the approved
 * app icon (media.icon) stays beside the title.
 */
export function GameCard({ game, headingLevel = 3, artLoading = "lazy" }: GameCardProps) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  const { promo } = game.media;
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-lg border border-border bg-surface transition-colors duration-150 hover:border-border-strong">
      {promo ? (
        <div {...themeAttributes(game.appearance.themePreset)} className="border-b border-border">
          <Image
            src={promo.src}
            alt=""
            width={promo.width}
            height={promo.height}
            sizes="(min-width: 1024px) 24rem, (min-width: 768px) 50vw, 100vw"
            loading={artLoading}
            className="h-auto w-full"
            data-testid="game-card-art"
          />
        </div>
      ) : null}
      <div className="flex flex-1 flex-col gap-5 p-5">
        <div className="flex items-start gap-4">
          <div className="w-16 shrink-0 overflow-hidden rounded-[22%] sm:w-20">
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
          <PlatformBadges game={game} />
          <span aria-hidden="true" className="inline-flex items-center gap-1 text-label text-link">
            View game <ArrowRightIcon size={16} />
          </span>
        </div>
      </div>
    </article>
  );
}
