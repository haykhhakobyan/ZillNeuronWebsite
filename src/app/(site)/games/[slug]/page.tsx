import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { GameDescriptionSection } from "@/components/game/GameDescriptionSection";
import { GameFaqSection } from "@/components/game/GameFaqSection";
import { GameFeatureSection } from "@/components/game/GameFeatureSection";
import { GameHero } from "@/components/game/GameHero";
import { GameplaySection } from "@/components/game/GameplaySection";
import { GameResourceLinks } from "@/components/game/GameResourceLinks";
import { ScreenshotGallery } from "@/components/game/ScreenshotGallery";
import { gamePageReadiness, gamePath } from "@/lib/config/routes";
import { getGameBySlug, getGameResourceLinks, getPublicGameSlugs } from "@/lib/data/games";
import { getFeatureFlags } from "@/lib/data/site";
import { buildPageMetadata } from "@/lib/utilities/metadata";
import type { FeatureSettings, Game, GameSectionId } from "@/types/content";

type Params = Promise<{ slug: string }>;

/** Every public game page is pre-rendered; unknown slugs are 404 without running the page. */
export const dynamicParams = false;

export async function generateStaticParams() {
  return (await getPublicGameSlugs()).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const game = await getGameBySlug(slug);
  if (!game) return {};
  return buildPageMetadata({
    title: game.seo.title ?? game.title,
    description: game.seo.description ?? game.shortDescription,
    path: gamePath(game.slug),
    image: game.seo.socialImage ?? game.media.socialImage,
    indexable: gamePageReadiness === "ready" && !game.archived,
  });
}

function renderSection(section: GameSectionId, game: Game, features: FeatureSettings): ReactNode {
  switch (section) {
    case "description":
      return <GameDescriptionSection key={section} content={game.fullDescription} />;
    case "gameplay":
      return <GameplaySection key={section} game={game} />;
    case "features":
      return <GameFeatureSection key={section} features={game.features} />;
    case "screenshots": {
      if (!features.gameScreenshots) return null;
      const { screenshots, placeholderScreenshotCount } = game.media;
      const frames =
        screenshots.length > 0 ? screenshots : Array.from({ length: placeholderScreenshotCount }, () => null);
      return <ScreenshotGallery key={section} gameName={game.shortName} screenshots={frames} />;
    }
    case "faq":
      return features.gameFaq ? <GameFaqSection key={section} faq={game.faq} /> : null;
  }
}

/**
 * The single, content-driven game landing page (W06). Every game uses this template:
 * hero → the sections listed in appearance.sections, in that order → permanent
 * support & legal links. Game-specific look comes from the theme preset and media in
 * game.json — never from per-game code.
 */
export default async function GamePage({ params }: { params: Params }) {
  const { slug } = await params;
  const game = await getGameBySlug(slug);
  if (!game) notFound();
  const [resources, features] = [await getGameResourceLinks(game.slug), getFeatureFlags()];

  return (
    <>
      <GameHero game={game} />
      {game.appearance.sections.map((section) => renderSection(section, game, features))}
      <GameResourceLinks shortName={game.shortName} resources={resources} />
    </>
  );
}
