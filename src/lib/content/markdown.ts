/**
 * Markdown documents: YAML frontmatter + ordinary Markdown (CommonMark + GFM).
 *
 * Not MDX: no components, imports or expressions. The body is parsed to an
 * AST and rejected when it contains raw HTML (including <script>, <iframe>,
 * comments), images, top-level "#" headings, or links with unsafe schemes.
 * The renderer (src/components/content/Markdown.tsx) applies the same rules
 * again as defense in depth.
 */
import type { Nodes, Root } from "mdast";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import { unified } from "unified";
import { parse as parseYaml } from "yaml";
import { checkHref } from "@/lib/content/url-rules";

export interface MarkdownProblem {
  line?: number;
  message: string;
  fix: string;
}

export type FrontmatterSplit =
  { ok: true; data: unknown; body: string; bodyStartLine: number } | { ok: false; problem: MarkdownProblem };

/** Normalize line endings (Windows editors) and strip a UTF-8 BOM. */
export function normalizeText(raw: string): string {
  return raw.replace(/^﻿/, "").replace(/\r\n?/g, "\n");
}

export function splitFrontmatter(raw: string): FrontmatterSplit {
  const text = normalizeText(raw);
  const match = /^---\n([\s\S]*?)\n---(?:\n|$)/.exec(text);
  if (!match) {
    return {
      ok: false,
      problem: {
        line: 1,
        message: 'The file must start with a frontmatter block between two "---" lines.',
        fix: "Add ---, the required fields (title, status, …) and --- at the top of the file.",
      },
    };
  }
  let data: unknown;
  try {
    data = parseYaml(match[1] ?? "", { schema: "core", uniqueKeys: true, maxAliasCount: 0 });
  } catch (error) {
    return {
      ok: false,
      problem: {
        message: `Invalid YAML frontmatter: ${(error as Error).message.split("\n")[0]}`,
        fix: "Write one `key: value` per line; quote values that contain a colon.",
      },
    };
  }
  const consumed = match[0];
  return {
    ok: true,
    data: data ?? {},
    body: text.slice(consumed.length),
    bodyStartLine: consumed.split("\n").length,
  };
}

const parser = unified().use(remarkParse).use(remarkGfm);

export function parseMarkdown(body: string): Root {
  return parser.parse(body) as Root;
}

/** Plain text content of a Markdown body (used by the build-output leak check). */
export function markdownText(body: string): string[] {
  const chunks: string[] = [];
  walk(parseMarkdown(body), (node) => {
    if (node.type === "text" || node.type === "inlineCode") chunks.push(node.value);
  });
  return chunks;
}

function walk(node: Nodes, visit: (node: Nodes) => void): void {
  visit(node);
  if ("children" in node) for (const child of node.children) walk(child as Nodes, visit);
}

export interface LinkReference {
  href: string;
  line?: number;
}

/**
 * Validate a Markdown body. Returns problems (always structural errors) and
 * the links found, so callers can verify internal routes.
 */
export function validateMarkdownBody(
  body: string,
  bodyStartLine = 1,
): { problems: MarkdownProblem[]; links: LinkReference[] } {
  const problems: MarkdownProblem[] = [];
  const links: LinkReference[] = [];
  const lineOf = (node: Nodes) => (node.position ? node.position.start.line + bodyStartLine - 1 : undefined);

  walk(parseMarkdown(body), (node) => {
    switch (node.type) {
      case "html":
        problems.push({
          line: lineOf(node),
          message: "Raw HTML (tags, scripts, iframes or comments) is not allowed in content Markdown.",
          fix: "Remove the HTML and use ordinary Markdown formatting.",
        });
        break;
      case "image":
      case "imageReference":
        problems.push({
          line: lineOf(node),
          message: "Images are not supported in Markdown documents.",
          fix: "Remove the image. Game media belongs in game.json (media).",
        });
        break;
      case "heading":
        if (node.depth === 1) {
          problems.push({
            line: lineOf(node),
            message: 'A "#" heading is not allowed: the page title comes from the frontmatter.',
            fix: 'Use "##" for top-level sections.',
          });
        } else if (node.depth > 4) {
          problems.push({
            line: lineOf(node),
            message: "Headings deeper than #### are not supported.",
            fix: "Use ## to ####.",
          });
        }
        break;
      case "link":
      case "definition": {
        const check = checkHref(node.url);
        if (!check.ok) {
          problems.push({
            line: lineOf(node),
            message: `Unsafe or invalid link "${node.url}": ${check.reason}`,
            fix: check.fix,
          });
        } else {
          links.push({ href: node.url, line: lineOf(node) });
        }
        break;
      }
      case "paragraph": {
        const first = node.children[0];
        if (first?.type === "text" && /^(import|export)\s/.test(first.value)) {
          problems.push({
            line: lineOf(node),
            message: "MDX import/export statements are not supported.",
            fix: "Remove the line; content files are ordinary Markdown.",
          });
        }
        break;
      }
      default:
        break;
    }
  });
  return { problems, links };
}
