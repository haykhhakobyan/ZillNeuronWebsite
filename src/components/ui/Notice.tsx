import type { ReactNode } from "react";
import { cx } from "@/lib/utilities/cx";

export type NoticeTone = "pending" | "info";

interface NoticeProps {
  /** Short label, e.g. "Development placeholder" or "Business email: being set up". */
  title: string;
  tone?: NoticeTone;
  children?: ReactNode;
  className?: string;
}

/**
 * Honest status note for something that is not available yet (W05).
 * "pending" (dashed) marks unfinished or not-yet-operational items, so a visitor
 * never mistakes them for working features. Status is stated in text, not color.
 */
export function Notice({ title, tone = "pending", children, className }: NoticeProps) {
  return (
    <div
      role="note"
      className={cx(
        "rounded-lg p-5 sm:p-6",
        tone === "pending"
          ? "border-2 border-dashed border-placeholder-border bg-placeholder-bg"
          : "border border-border bg-surface",
        className,
      )}
    >
      <p className="text-label uppercase tracking-[0.08em] text-text">{title}</p>
      {children ? <div className="mt-2 text-body text-text-secondary">{children}</div> : null}
    </div>
  );
}
