import { gameResourceRoute } from "@/lib/pages/game-resource-route";

/** Permanent URL. Content: content/games/<slug>/privacy.md (see docs/content-management.md). */
const route = gameResourceRoute("privacy");

export const dynamicParams = false;
export const generateStaticParams = route.generateStaticParams;
export const generateMetadata = route.generateMetadata;
export default route.Page;
