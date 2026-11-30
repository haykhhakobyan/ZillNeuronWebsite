import type { ReactNode } from "react";
import { ReadingLayout } from "@/components/layout/ReadingLayout";

interface PlaceholderPageProps {
  title: string;
  eyebrow?: string;
  /** Milestone in which the real content is planned, e.g. "W07". */
  plannedMilestone: string;
  children?: ReactNode;
}

/**
 * Development placeholder for an approved permanent URL whose content does not
 * exist yet. States plainly that the content is not available — it never
 * presents invented legal text, contact details or workflows.
 */
export function PlaceholderPage({ title, eyebrow, plannedMilestone, children }: PlaceholderPageProps) {
  return (
    <ReadingLayout eyebrow={eyebrow} title={title}>
      <div
        role="note"
        className="rounded-lg border-2 border-dashed border-placeholder-border bg-placeholder-bg p-6"
      >
        <p className="text-label uppercase tracking-[0.08em] text-text">Development placeholder</p>
        <p className="mt-2 text-body text-text-secondary">
          This page is reserved at its permanent address. Its content has not been written or approved yet and
          is planned for milestone {plannedMilestone}.
        </p>
      </div>
      {children}
    </ReadingLayout>
  );
}
