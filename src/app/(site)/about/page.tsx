import type { Metadata } from "next";
import { PlaceholderPage } from "@/components/blocks/PlaceholderPage";
import { Markdown } from "@/components/content/Markdown";
import { ReadingLayout } from "@/components/layout/ReadingLayout";
import { getCompanyPage } from "@/lib/data/site";
import { buildPageMetadata } from "@/lib/utilities/metadata";

/** Content: content/company/about.md. The full About page is designed in W05. */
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
  const body = page.body ? <Markdown content={page.body} /> : null;
  if (page.status === "placeholder") {
    return (
      <PlaceholderPage title={page.title} plannedMilestone={page.plannedMilestone ?? "W05"}>
        {body}
      </PlaceholderPage>
    );
  }
  return <ReadingLayout title={page.title}>{body}</ReadingLayout>;
}
