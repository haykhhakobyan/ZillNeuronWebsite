import type { Metadata } from "next";
import { AboutIntro } from "@/components/blocks/AboutIntro";
import { HomeHero } from "@/components/blocks/HomeHero";
import { FeaturedGames } from "@/components/game/FeaturedGames";
import { UpcomingGames } from "@/components/game/UpcomingGames";
import { getFeaturedGames, getListedGames } from "@/lib/data/games";
import { getFeatureFlags, getHomepageContent } from "@/lib/data/site";
import { upcomingExcluding } from "@/lib/data/visibility";
import { buildPageMetadata, defaultTitle } from "@/lib/utilities/metadata";

export function generateMetadata(): Metadata {
  return {
    ...buildPageMetadata({ path: "/", indexable: false }),
    title: { absolute: defaultTitle },
  };
}

/**
 * Homepage (W05): hero → featured game(s) → upcoming games not already featured
 * (hidden when empty) → About teaser. Header and footer carry the other destinations.
 */
export default async function HomePage() {
  const home = getHomepageContent();
  const features = getFeatureFlags();
  const [featured, listed] = await Promise.all([getFeaturedGames(), getListedGames()]);
  const shownFeatured = features.homeFeaturedGames ? featured : [];
  // Avoid showing the same game twice: upcoming excludes games already featured.
  const upcoming = features.homeUpcomingGames ? upcomingExcluding(listed, shownFeatured) : [];

  return (
    <>
      <HomeHero content={home.hero} />
      <FeaturedGames games={shownFeatured} />
      <UpcomingGames games={upcoming} />
      <AboutIntro content={home.about} />
    </>
  );
}
