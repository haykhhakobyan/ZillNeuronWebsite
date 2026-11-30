import { cx } from "@/lib/utilities/cx";

export type StatusTone = "neutral" | "accent" | "success" | "warning" | "info" | "error";

const toneClass: Record<StatusTone, string> = {
  neutral: "text-text-secondary",
  accent: "text-link",
  success: "text-success",
  warning: "text-warning",
  info: "text-info",
  error: "text-error",
};

interface StatusBadgeProps {
  label: string;
  tone?: StatusTone;
  className?: string;
}

/**
 * Status label. The text always states the status, so color is never the
 * only indicator (WCAG 1.4.1).
 */
export function StatusBadge({ label, tone = "neutral", className }: StatusBadgeProps) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-2 rounded-full border border-current px-3 py-1 text-label",
        toneClass[tone],
        className,
      )}
    >
      <span aria-hidden="true" className="size-2 rounded-full bg-current" />
      {label}
    </span>
  );
}
