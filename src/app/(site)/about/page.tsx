import type { Metadata } from "next";
import { PlaceholderPage } from "@/components/blocks/PlaceholderPage";
import { Markdown } from "@/components/content/Markdown";
import { Container } from "@/components/layout/Container";
import { PageHeader } from "@/components/layout/PageHeader";
import { getCompanyPage } from "@/lib/data/site";
import { buildPageMetadata } from "@/lib/utilities/metadata";

/**
 * About Us (W05). Content: content/company/about.md (frontmatter: title, eyebrow,
 * lead; body: Markdown sections). No founding dates, team, locations, registration
 * details, statistics or awards — only the approved brand meaning and design values.
 */
export function generateMetadata(): Metadata {
  const page = getCompanyPage("about");
  return buildPageMetadata({
    title: "About Us",
    description: page.description,
    path: "/about",
    indexable: page.status === "published",
  });
}

export default function AboutPage() {
  const page = getCompanyPage("about");
  if (page.status === "placeholder") {
    return (
      <PlaceholderPage title={page.title} plannedMilestone={page.plannedMilestone ?? "W05"}>
        {page.body ? <Markdown content={page.body} /> : null}
      </PlaceholderPage>
    );
  }
  return (
    <>
      <PageHeader eyebrow={page.eyebrow} title={page.title} lead={page.lead ? <p>{page.lead}</p> : null} />
      {page.body ? (
        <div className="section-y-compact">
          <Container className="text-body-lg text-text-secondary">
            <div className="max-w-3xl">
              <Markdown content={page.body} variant="editorial" />
            </div>
          </Container>
        </div>
      ) : null}
    </>
  );
}
