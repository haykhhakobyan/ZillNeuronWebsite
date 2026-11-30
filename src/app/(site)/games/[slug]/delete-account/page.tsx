import { gameResourceRoute } from "@/lib/pages/game-resource-route";

/** Permanent URL. Content: content/games/<slug>/delete-account.md (see docs/content-management.md). */
const route = gameResourceRoute("delete-account");

export const dynamicParams = false;
export const generateStaticParams = route.generateStaticParams;
export const generateMetadata = route.generateMetadata;
export default route.Page;
