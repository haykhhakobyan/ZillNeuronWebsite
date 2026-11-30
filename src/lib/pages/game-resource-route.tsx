import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ResourceDocumentView } from "@/components/blocks/ResourceDocumentView";
import { gamePath, subRouteDocumentType, type GameSubRoute } from "@/lib/config/routes";
import { getGameDocument, getGameShell, getResourceGameSlugs } from "@/lib/data/games";
import { buildPageMetadata } from "@/lib/utilities/metadata";

type Params = Promise<{ slug: string }>;

/**
 * Route handlers shared by /games/[slug]/{privacy,terms,support,delete-account}.
 *
 * Availability comes from the document and the game's publication — never
 * from the promotional page — so these URLs keep working when a game page is
 * unpublished or archived. Unknown slugs are 404 at build time (no runtime
 * rendering, no filesystem access with request input).
 */
export function gameResourceRoute(sub: GameSubRoute) {
  const type = subRouteDocumentType[sub];

  async function generateStaticParams() {
    return (await getResourceGameSlugs(sub)).map((slug) => ({ slug }));
  }

  async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
    const { slug } = await params;
    const [shell, document] = await Promise.all([getGameShell(slug), getGameDocument(slug, type)]);
    if (!shell || !document) return {};
    return buildPageMetadata({
      title: `${shell.shortName} ${document.title}`,
      path: gamePath(shell.slug, sub),
      indexable: document.status === "approved",
    });
  }

  async function Page({ params }: { params: Params }) {
    const { slug } = await params;
    const [shell, document] = await Promise.all([getGameShell(slug), getGameDocument(slug, type)]);
    if (!shell || !document) notFound();
    return <ResourceDocumentView document={document} eyebrow={shell.title} />;
  }

  return { generateStaticParams, generateMetadata, Page };
}
