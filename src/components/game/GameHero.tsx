import Link from "next/link";
import Image from "next/image";
import { Container } from "@/components/layout/Container";
import { GameStatus } from "@/components/game/GameStatus";
import { PlatformBadges } from "@/components/game/PlatformBadges";
import { ResponsiveImage } from "@/components/ui/ResponsiveImage";
import { storeActions } from "@/lib/data/visibility";
import type { Game } from "@/types/content";

/**
 * Game landing-page hero. Rendered inside the game's themed content area.
 * Shows the approved game logo when supplied, otherwise the text title.
 * No download button or store badge until a real, public store listing exists.
 */
export function GameHero({ game }: { game: Game }) {
  const hasStoreAction = storeActions(game).length > 0;
  // Kept as JSX text (not a template string) so the existing sentence renders exactly as in W02/W03.
  const availabilityNote =
    game.lifecycle === "discontinued" ? (
      <>{game.shortName} has been discontinued and is no longer offered in app stores.</>
    ) : game.lifecycle === "released" ? (
      <>{game.shortName} is not currently available in app stores.</>
    ) : (
      <>
        {game.shortName} is not yet available in app stores. Store links will appear here once the official
        release is published.
      </>
    );
  return (
    <section aria-labelledby="game-title" className="zn-paper-grid border-b border-border">
      <Container className="grid items-center gap-10 py-12 sm:py-16 lg:grid-cols-[1.15fr_0.85fr] lg:gap-16 lg:py-24">
        <div>
          <nav aria-label="Breadcrumb">
            <ol className="flex flex-wrap items-center gap-2 text-body-sm text-text-muted">
              <li>
                <Link href="/games" className="underline underline-offset-4 hover:text-text">
                  Games
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="text-text-secondary">
                {game.shortName}
              </li>
            </ol>
          </nav>

          <GameStatus game={game} className="mt-6" />

          <h1 id="game-title" className="mt-5 text-h1">
            {game.media.logo ? (
              <Image
                src={game.media.logo.src}
                alt={game.title}
                width={game.media.logo.width}
                height={game.media.logo.height}
                priority
                className="h-auto w-full max-w-md"
              />
            ) : (
              game.title
            )}
          </h1>
          {game.subtitle ? (
            <p className="mt-3 text-body-lg font-semibold text-text-secondary">{game.subtitle}</p>
          ) : null}
          <p className="mt-6 max-w-xl text-body-lg text-text-secondary">{game.shortDescription}</p>

          <div className="mt-8">
            <h2 className="text-label text-text">Platforms</h2>
            <PlatformBadges
              platforms={game.platforms}
              lifecycle={game.lifecycle}
              gameName={game.shortName}
              className="mt-3"
            />
            {!hasStoreAction ? <p className="mt-3 text-body-sm text-text-muted">{availabilityNote}</p> : null}
          </div>
        </div>

        <div className="mx-auto w-full max-w-xs sm:max-w-sm">
          <ResponsiveImage
            asset={game.media.hero}
            placeholderLabel={`${game.shortName} key art or gameplay capture`}
            aspectRatio="9 / 16"
            sizes="(min-width: 1024px) 24rem, (min-width: 640px) 24rem, 80vw"
            priority
          />
        </div>
      </Container>
    </section>
  );
}
