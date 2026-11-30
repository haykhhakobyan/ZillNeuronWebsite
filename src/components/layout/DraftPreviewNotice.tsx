import { isDraftPreviewActive, isFixtureSiteActive } from "@/lib/data/site";

/**
 * Notices for non-public builds. Neither appears on a normal build:
 *  - local draft preview (`pnpm dev` with ZN_PREVIEW_DRAFTS=true), and
 *  - the automated-test fixture site (ZN_FIXTURE_SITE, browser tests only).
 */
export function DraftPreviewNotice() {
  const messages = [
    isDraftPreviewActive()
      ? "LOCAL DRAFT PREVIEW — draft games are shown as if published. This mode exists only in `pnpm dev`."
      : null,
    isFixtureSiteActive()
      ? "AUTOMATED-TEST FIXTURE SITE — fictional test content. Never deploy this build."
      : null,
  ].filter((m): m is string => m !== null);
  if (messages.length === 0) return null;
  return (
    <div role="status" className="border-b-2 border-warning bg-bg-secondary">
      {messages.map((message) => (
        <p key={message} className="mx-auto max-w-wide gutter-x py-2 text-center text-label text-text">
          {message}
        </p>
      ))}
    </div>
  );
}
