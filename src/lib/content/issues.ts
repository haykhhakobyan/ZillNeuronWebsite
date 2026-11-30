/**
 * Content validation issues.
 *
 * Every issue names the file, the entity identifier, the field, the problem
 * and how to fix it, so the owner can act on it without reading code.
 *
 * Severity:
 *  - "error"             structural problem (bad JSON/YAML, schema violation,
 *                        duplicate ids, unsafe URL, slug/directory mismatch).
 *                        Always fails validation and the production build.
 *  - "publication-error" content is public (or would be) but incomplete or
 *                        unsafe to publish. Fails validation and the build.
 *  - "warning"           allowed, but worth attention (placeholder legal text
 *                        on a public game, orphaned media …). Never fails.
 *  - "draft-incomplete"  a draft that is legitimately unfinished. Informational;
 *                        becomes a publication-error once the item is published.
 *  - "release-blocker"   produced ONLY by the strict release-readiness check
 *                        (`pnpm content:validate:release`): the site is valid to
 *                        build but not ready to launch (placeholders, missing
 *                        approved documents or media …). Never produced by the
 *                        ordinary build validation.
 */
export type IssueSeverity =
  "error" | "publication-error" | "warning" | "draft-incomplete" | "release-blocker";

export interface ContentIssue {
  severity: IssueSeverity;
  /** Path relative to the project root, with forward slashes. */
  file: string;
  /** Entity identifier, e.g. "game:blockmates" or "settings:navigation". */
  entity?: string;
  /** Field path, e.g. "platforms[0].storeUrl". */
  field?: string;
  message: string;
  fix: string;
  /** Stable machine-readable code for issues the release check upgrades or tests assert. */
  code?: string;
}

export const FAILING_SEVERITIES: readonly IssueSeverity[] = ["error", "publication-error", "release-blocker"];

export function isFailing(issue: ContentIssue): boolean {
  return FAILING_SEVERITIES.includes(issue.severity);
}

export function formatFieldPath(path: readonly PropertyKey[]): string {
  let out = "";
  for (const segment of path) {
    if (typeof segment === "number") out += `[${segment}]`;
    else out += out ? `.${String(segment)}` : String(segment);
  }
  return out;
}

export class IssueCollector {
  readonly issues: ContentIssue[] = [];

  add(issue: ContentIssue): void {
    this.issues.push(issue);
  }

  error(file: string, entity: string | undefined, field: string | undefined, message: string, fix: string) {
    this.add({ severity: "error", file, entity, field, message, fix });
  }

  warn(
    file: string,
    entity: string | undefined,
    field: string | undefined,
    message: string,
    fix: string,
    code?: string,
  ) {
    this.add({ severity: "warning", file, entity, field, message, fix, code });
  }

  /** Publication-blocking when the entity is public, otherwise a draft notice. */
  publication(
    isPublic: boolean,
    file: string,
    entity: string | undefined,
    field: string | undefined,
    message: string,
    fix: string,
  ) {
    this.add({
      severity: isPublic ? "publication-error" : "draft-incomplete",
      file,
      entity,
      field,
      message,
      fix,
    });
  }

  hasFailures(): boolean {
    return this.issues.some(isFailing);
  }
}

const LABELS: Record<IssueSeverity, string> = {
  error: "ERROR",
  "publication-error": "BLOCKS PUBLICATION",
  warning: "WARNING",
  "draft-incomplete": "DRAFT (incomplete)",
  "release-blocker": "BLOCKS RELEASE",
};

const ORDER: readonly IssueSeverity[] = [
  "error",
  "publication-error",
  "release-blocker",
  "warning",
  "draft-incomplete",
];

export function summarizeIssues(issues: readonly ContentIssue[]): Record<IssueSeverity, number> {
  const counts: Record<IssueSeverity, number> = {
    error: 0,
    "publication-error": 0,
    warning: 0,
    "draft-incomplete": 0,
    "release-blocker": 0,
  };
  for (const issue of issues) counts[issue.severity] += 1;
  return counts;
}

/** Plain-ASCII report (safe for Windows Command Prompt). */
export function formatIssues(issues: readonly ContentIssue[]): string {
  const sorted = [...issues].sort(
    (a, b) => ORDER.indexOf(a.severity) - ORDER.indexOf(b.severity) || a.file.localeCompare(b.file),
  );
  return sorted
    .map((issue) => {
      const where = [issue.file, issue.entity ? `[${issue.entity}]` : "", issue.field ?? ""]
        .filter(Boolean)
        .join("  ");
      return `${LABELS[issue.severity]}  ${where}\n    Problem: ${issue.message}\n    Fix:     ${issue.fix}`;
    })
    .join("\n\n");
}

/** Thrown by the runtime provider when content has failing issues. */
export class ContentValidationError extends Error {
  readonly issues: readonly ContentIssue[];

  constructor(issues: readonly ContentIssue[]) {
    const failing = issues.filter(isFailing);
    super(
      `Content validation failed with ${failing.length} blocking issue(s). ` +
        `Run "pnpm content:validate" for details.\n\n${formatIssues(failing)}`,
    );
    this.name = "ContentValidationError";
    this.issues = issues;
  }
}

/**
 * Schema messages may carry their own fix after a "|FIX|" separator
 * (`fixHint(problem, fix)`); the loader splits them into message and fix.
 */
export const FIX_SEPARATOR = "|FIX|";

export function fixHint(problem: string, fix: string): string {
  return `${problem}${FIX_SEPARATOR}${fix}`;
}
