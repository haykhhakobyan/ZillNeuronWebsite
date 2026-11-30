/**
 * Thin notice shown on every page while the site is a pre-launch prototype.
 * Removed before launch (W10) by setting ZN_HIDE_PROTOTYPE_NOTICE=true or deleting it.
 */
export function PrototypeNotice() {
  if (process.env.ZN_HIDE_PROTOTYPE_NOTICE === "true") return null;
  return (
    <div className="border-b border-border bg-bg-secondary">
      <p className="mx-auto max-w-wide gutter-x py-2 text-center text-caption text-text-secondary">
        Development prototype — content, artwork and visual design are provisional and pending owner approval.
      </p>
    </div>
  );
}
