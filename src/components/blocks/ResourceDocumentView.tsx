import { PlaceholderPage } from "@/components/blocks/PlaceholderPage";
import { Markdown } from "@/components/content/Markdown";
import { ReadingLayout } from "@/components/layout/ReadingLayout";
import type { ResourceDocument } from "@/types/content";

const dateFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" });

function formatDate(iso: string): string {
  return dateFormat.format(new Date(`${iso}T00:00:00Z`));
}

/**
 * A legal or support document at its permanent URL. Approved documents render
 * their text with effective date, last-updated date and version. Placeholder
 * and draft documents render the reserved-page notice only — draft text is
 * never shipped (the loader discards it).
 */
export function ResourceDocumentView({
  document,
  eyebrow,
}: {
  document: ResourceDocument;
  eyebrow?: string;
}) {
  if (document.status !== "approved") {
    return (
      <PlaceholderPage
        eyebrow={eyebrow}
        title={document.title}
        plannedMilestone={document.plannedMilestone ?? "W07"}
      />
    );
  }
  return (
    <ReadingLayout
      eyebrow={eyebrow}
      title={document.title}
      meta={
        <p>
          Effective {formatDate(document.effectiveDate)} · Last updated {formatDate(document.lastUpdated)} ·
          Version {document.versionLabel}
        </p>
      }
    >
      <Markdown content={document.body} />
    </ReadingLayout>
  );
}
