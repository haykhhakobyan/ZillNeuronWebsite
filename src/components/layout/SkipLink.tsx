/** First focusable element on every page; jumps past the header. */
export function SkipLink() {
  return (
    <a
      href="#main-content"
      className="fixed top-3 left-3 z-[100] -translate-y-24 rounded-md bg-accent px-4 py-3 text-button text-on-accent focus:translate-y-0"
    >
      Skip to main content
    </a>
  );
}
