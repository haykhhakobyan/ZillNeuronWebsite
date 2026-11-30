import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { describe, expect, it } from "vitest";
import { Markdown } from "@/components/content/Markdown";
import { splitFrontmatter, validateMarkdownBody } from "@/lib/content/markdown";

const problems = (body: string) => validateMarkdownBody(body).problems.map((p) => p.message);

describe("Markdown validation", () => {
  it("accepts ordinary Markdown with safe links", () => {
    const body =
      "## Section\n\nText with **bold**, a [page](/games), [site](https://example.com) and [mail](mailto:hello@zillneuron.com).\n\n- item\n\n| a | b |\n|---|---|\n| 1 | 2 |\n";
    expect(problems(body)).toEqual([]);
  });

  it.each([
    ["<script>alert(1)</script>", /Raw HTML/],
    ['<iframe src="https://evil.example"></iframe>', /Raw HTML/],
    ["Text <b>bold</b>", /Raw HTML/],
    ["<!-- hidden -->", /Raw HTML/],
    ["[x](javascript:alert(1))", /Unsafe or invalid link/],
    ["[x](data:text/html;base64,PHNjcmlwdD4=)", /Unsafe or invalid link/],
    ["[x](vbscript:msgbox)", /Unsafe or invalid link/],
    ["[x](http://insecure.example)", /Unsafe or invalid link/],
    ["[x](//evil.example)", /Unsafe or invalid link/],
    ["[x][ref]\n\n[ref]: javascript:alert(1)", /Unsafe or invalid link/],
    ["![tracker](https://evil.example/p.png)", /Images are not supported/],
    ["# Title", /"#" heading/],
    ["import Foo from './foo'", /MDX import/],
  ])("rejects %j", (body, expected) => {
    expect(problems(body).join(" ")).toMatch(expected);
  });

  it("reports the line number of the problem", () => {
    const result = validateMarkdownBody("Line one\n\n<script>x</script>\n", 5);
    expect(result.problems[0]?.line).toBe(7);
  });
});

describe("frontmatter", () => {
  it("parses YAML frontmatter and normalizes Windows line endings and BOM", () => {
    const split = splitFrontmatter("﻿---\r\ntitle: About\r\nstatus: placeholder\r\n---\r\nBody\r\n");
    expect(split.ok).toBe(true);
    if (split.ok) {
      expect(split.data).toEqual({ title: "About", status: "placeholder" });
      expect(split.body).toBe("Body\n");
    }
  });

  it("keeps dates as plain strings (no YAML timestamp conversion)", () => {
    const split = splitFrontmatter("---\neffectiveDate: 2027-01-15\n---\n");
    expect(split.ok && (split.data as { effectiveDate: unknown }).effectiveDate).toBe("2027-01-15");
  });

  it("rejects missing frontmatter, duplicate keys and YAML aliases", () => {
    expect(splitFrontmatter("No frontmatter").ok).toBe(false);
    expect(splitFrontmatter("---\ntitle: a\ntitle: b\n---\n").ok).toBe(false);
    expect(splitFrontmatter("---\na: &x 1\nb: *x\n---\n").ok).toBe(false);
  });
});

describe("Markdown renderer (defense in depth, unvalidated input)", () => {
  const render = (source: string) => renderToStaticMarkup(createElement(Markdown, { content: { source } }));

  it("never renders raw HTML, scripts or iframes", () => {
    const html = render(
      'Hi <script>alert(1)</script> <iframe src="x"></iframe> <img src=x onerror=alert(1)>',
    );
    expect(html).not.toMatch(/<script|<iframe|<img|onerror/i);
  });

  it("neutralizes unsafe link schemes", () => {
    const html = render("[a](javascript:alert(1)) [b](data:text/html,x) [c](https://example.com)");
    expect(html).not.toMatch(/javascript:|data:text/);
    expect(html).toContain('href="https://example.com"');
    expect(html).toContain('rel="noopener noreferrer"');
  });

  it("does not render Markdown images", () => {
    expect(render("![x](https://evil.example/p.png)")).not.toContain("<img");
  });

  it("styles headings and emphasis with design-system classes", () => {
    const html = render("## Heading\n\n**Bold**");
    expect(html).toContain('<h2 class="pt-4 text-h2 text-text">Heading</h2>');
    expect(html).toContain('<strong class="text-text">Bold</strong>');
  });
});
