import { cx } from "@/lib/utilities/cx";

interface AssetPlaceholderProps {
  /** What is missing, e.g. "Blockmates key art". */
  label: string;
  /** CSS aspect-ratio, e.g. "16 / 9". Keeps layout stable (no CLS). */
  aspectRatio: string;
  /** Small frames (e.g. icons): show only the "Placeholder" tag visually. */
  compact?: boolean;
  className?: string;
}

/**
 * Explicitly temporary stand-in for an approved asset that has not been
 * supplied. It must never be mistaken for real artwork.
 */
export function AssetPlaceholder({ label, aspectRatio, compact = false, className }: AssetPlaceholderProps) {
  return (
    <div
      role="img"
      aria-label={`Placeholder: ${label} (approved asset pending)`}
      style={{ aspectRatio }}
      className={cx(
        "flex w-full flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed",
        compact ? "p-1" : "p-4",
        "border-placeholder-border bg-placeholder-bg text-center",
        className,
      )}
    >
      <span aria-hidden="true" className="text-eyebrow uppercase text-text-muted">
        {compact ? "Temp" : "Placeholder"}
      </span>
      {compact ? null : (
        <span aria-hidden="true" className="max-w-[24ch] text-body-sm text-text-secondary">
          {label}
        </span>
      )}
    </div>
  );
}
