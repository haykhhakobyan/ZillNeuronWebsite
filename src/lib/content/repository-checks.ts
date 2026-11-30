/**
 * Repository hygiene checks run by `pnpm content:validate` (not at runtime —
 * these files do not exist inside a deployed server function):
 *  - generated JSON Schemas are in sync with the Zod source;
 *  - local-only folders (confidential/, private-assets/, .next-fixture/) are
 *    excluded from Git and from Vercel CLI uploads;
 *  - no file from a local confidential folder has been copied into content/
 *    or public/ (byte-identical match).
 */
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type { ContentIssue } from "@/lib/content/issues";
import { schemaDefinitions, staleJsonSchemas } from "@/lib/content/json-schemas";

export const LOCAL_ONLY_DIRS = ["confidential", "private-assets"] as const;
const MAX_HASH_BYTES = 200 * 1024 * 1024;
const TEXT_FILE = /\.(md|txt|json|csv|ya?ml|html?)$/i;

export function checkRepository(projectRoot: string): ContentIssue[] {
  const issues: ContentIssue[] = [];
  const error = (file: string, message: string, fix: string, code: string) =>
    issues.push({ severity: "error", file, message, fix, code });

  for (const file of staleJsonSchemas(projectRoot)) {
    error(
      file,
      "The generated JSON Schema is missing or out of date.",
      "Run: pnpm content:schema",
      "schema-stale",
    );
  }

  const vscode = path.join(projectRoot, ".vscode", "settings.json");
  const vscodeText = fs.existsSync(vscode) ? fs.readFileSync(vscode, "utf8") : "";
  const unmapped = schemaDefinitions.filter((d) => !vscodeText.includes(`schemas/content/${d.name}`));
  if (unmapped.length > 0) {
    issues.push({
      severity: "warning",
      file: ".vscode/settings.json",
      message: `VS Code schema mappings are missing for ${unmapped.map((d) => d.name).join(", ")}. Content files with a "$schema" line still get completion.`,
      fix: "Copy the provided .vscode/settings.json into the project (docs/game-publishing.md, IDE assistance).",
      code: "vscode-settings",
    });
  }

  const gitignore = readLines(path.join(projectRoot, ".gitignore"));
  const vercelignore = readLines(path.join(projectRoot, ".vercelignore"));
  for (const dir of [...LOCAL_ONLY_DIRS, ".next-fixture"]) {
    if (!gitignore.some((line) => line.replace(/^\//, "").replace(/\/$/, "") === dir)) {
      error(
        ".gitignore",
        `"${dir}/" is not ignored by Git.`,
        `Add the line /${dir}/ to .gitignore.`,
        "local-dir-not-ignored",
      );
    }
  }
  for (const dir of LOCAL_ONLY_DIRS) {
    if (!vercelignore.some((line) => line.replace(/^\//, "").replace(/\/$/, "") === dir)) {
      error(
        ".vercelignore",
        `"${dir}/" is not excluded from Vercel CLI uploads.`,
        `Add the line /${dir} to .vercelignore.`,
        "local-dir-not-ignored",
      );
    }
  }

  const confidentialHashes = new Map<string, string>();
  const confidentialLines = new Map<string, string>();
  for (const dir of LOCAL_ONLY_DIRS) {
    for (const file of walk(path.join(projectRoot, dir))) {
      confidentialHashes.set(hashFile(file), rel(projectRoot, file));
      if (TEXT_FILE.test(file) && fs.statSync(file).size <= 2 * 1024 * 1024) {
        for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
          if (line.trim().length >= 16) confidentialLines.set(line.trim(), rel(projectRoot, file));
        }
      }
    }
  }
  if (confidentialLines.size > 0) {
    for (const file of walk(path.join(projectRoot, "content")).filter((f) => TEXT_FILE.test(f))) {
      const text = fs.readFileSync(file, "utf8");
      const source = [...confidentialLines].find(([line]) => text.includes(line))?.[1];
      if (source) {
        error(
          rel(projectRoot, file),
          `Contains text from the local-only file ${source}.`,
          "Remove it; confidential text must not enter content/.",
          "confidential-text",
        );
      }
    }
  }
  if (confidentialHashes.size > 0) {
    for (const scanned of ["content", "public"]) {
      for (const file of walk(path.join(projectRoot, scanned))) {
        const match = confidentialHashes.get(hashFile(file));
        if (match) {
          error(
            rel(projectRoot, file),
            `This file is identical to the local-only file ${match}.`,
            "Remove it from content/ or public/; confidential material must not enter deployable folders.",
            "confidential-copy",
          );
        }
      }
    }
  }
  return issues;
}

function readLines(file: string): string[] {
  return fs.existsSync(file)
    ? fs
        .readFileSync(file, "utf8")
        .split(/\r?\n/)
        .map((l) => l.trim())
    : [];
}

export function walk(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((dirent) => {
    const full = path.join(dir, dirent.name);
    if (dirent.isSymbolicLink()) return [];
    if (dirent.isDirectory()) return walk(full);
    return fs.statSync(full).size <= MAX_HASH_BYTES ? [full] : [];
  });
}

export function hashFile(file: string): string {
  return createHash("sha256").update(fs.readFileSync(file)).digest("hex");
}

function rel(root: string, file: string): string {
  return path.relative(root, file).split(path.sep).join("/");
}
