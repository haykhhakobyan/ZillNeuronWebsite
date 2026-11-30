import { gameResourceRoute } from "@/lib/pages/game-resource-route";

/** Permanent URL. Content: content/games/<slug>/support.md (see docs/content-management.md). */
const route = gameResourceRoute("support");

export const dynamicParams = false;
export const generateStaticParams = route.generateStaticParams;
export const generateMetadata = route.generateMetadata;
export default route.Page;
