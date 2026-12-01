import Link from "next/link";
import type { ComponentProps } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { checkHref } from "@/lib/content/url-rules";
import type { MarkdownContent } from "@/types/content";

/**
 * Renders validated content Markdown with the design system (Server
 * Component, no client JavaScript).
 *
 * Defense in depth on top of load-time validation: raw HTML is skipped, only
 * an allow-list of elements renders, and any link that fails the URL rules
 * renders as plain text.
 */
const allowedElements = [
  "p",
  "h2",
  "h3",
  "h4",
  "ul",
  "ol",
  "li",
  "a",
  "strong",
  "em",
  "del",
  "code",
  "pre",
  "blockquote",
  "hr",
  "br",
  "table",
  "thead",
  "tbody",
  "tr",
  "th",
  "td",
  "section",
  "sup",
];

function MarkdownLink({ href = "", children }: ComponentProps<"a">) {
  const check = checkHref(href);
  if (!check.ok) return <span>{children}</span>;
  const className = "font-semibold text-link underline underline-offset-4 hover:text-text";
  if (check.kind === "internal") {
    return (
      <Link href={href} className={className}>
        {children}
      </Link>
    );
  }
  return (
    <a href={href} className={className} rel={check.kind === "https" ? "noopener noreferrer" : undefined}>
      {children}
    </a>
  );
}

const components: Components = {
  h2: ({ children }) => <h2 className="pt-4 text-h2 text-text">{children}</h2>,
  h3: ({ children }) => <h3 className="pt-2 text-h3 text-text">{children}</h3>,
  h4: ({ children }) => <h4 className="text-h4 text-text">{children}</h4>,
  strong: ({ children }) => <strong className="text-text">{children}</strong>,
  ul: ({ children }) => <ul className="list-disc space-y-2 pl-6">{children}</ul>,
  ol: ({ children }) => <ol className="list-decimal space-y-2 pl-6">{children}</ol>,
  a: MarkdownLink,
  blockquote: ({ children }) => <blockquote className="border-l-2 border-accent pl-5">{children}</blockquote>,
  code: ({ children }) => (
    <code className="rounded-sm bg-surface px-1.5 py-0.5 text-body-sm">{children}</code>
  ),
  hr: () => <hr className="border-border" />,
  table: ({ children }) => (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left text-body">{children}</table>
    </div>
  ),
  th: ({ children }) => <th className="border-b border-border-strong px-3 py-2 text-text">{children}</th>,
  td: ({ children }) => <td className="border-b border-border px-3 py-2">{children}</td>,
};

/**
 * "editorial" (company pages, W05): sections separated by a hairline, and top-level
 * lists whose items start with a bold title ("**Title.** Text") rendered as a
 * two-column grid of small cards. Purely presentational — the Markdown is unchanged.
 */
const editorialClass = [
  "space-y-6",
  "[&>h2]:mt-12 [&>h2]:border-t [&>h2]:border-border [&>h2]:pt-10 [&>h2:first-child]:mt-0 [&>h2:first-child]:border-t-0 [&>h2:first-child]:pt-0",
  "[&>h2]:text-h3",
  "[&>ul]:grid [&>ul]:list-none [&>ul]:gap-4 [&>ul]:pl-0 sm:[&>ul]:grid-cols-2",
  "[&>ul>li]:mt-0 [&>ul>li]:rounded-lg [&>ul>li]:border [&>ul>li]:border-border [&>ul>li]:bg-surface [&>ul>li]:p-5 [&>ul>li]:text-body",
  "[&>ul>li>strong:first-child]:mb-1 [&>ul>li>strong:first-child]:block [&>ul>li>strong:first-child]:font-heading [&>ul>li>strong:first-child]:text-body-lg",
].join(" ");

export function Markdown({
  content,
  variant = "default",
}: {
  content: MarkdownContent;
  variant?: "default" | "editorial";
}) {
  if (variant === "editorial") {
    return (
      <div className={editorialClass}>
        <Markdown content={content} />
      </div>
    );
  }
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      skipHtml
      allowedElements={allowedElements}
      unwrapDisallowed
      urlTransform={(url) => (checkHref(url).ok ? url : "")}
      components={components}
    >
      {content.source}
    </ReactMarkdown>
  );
}
