/**
 * Source-controlled redirects (content/settings/redirects.json).
 *
 * This module is imported by next.config.ts, so it uses relative imports only.
 * It parses the file shape; cross-checks (route collisions, loops, unknown
 * destinations) run in the full content validation (`pnpm content:validate`),
 * which runs before every build.
 */
import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import { resolveContentRoots } from "./roots";
import { checkHref, internalPathOf } from "./url-rules";

const redirectPath = z.string().superRefine((value, ctx) => {
  const check = checkHref(value);
  if (!check.ok) ctx.addIssue({ code: "custom", message: `${check.reason}|FIX|${check.fix}` });
  else if (check.kind !== "internal" || value.includes("#")) {
    ctx.addIssue({ code: "custom", message: 'Redirects use internal paths only, e.g. "/games/old-name".' });
  } else if (internalPathOf(value) !== value) {
    ctx.addIssue({ code: "custom", message: "Remove the trailing slash." });
  }
});

export const redirectsFileSchema = z.strictObject({
  $schema: z
    .string()
    .regex(/^(?:\.\.\/)+schemas\/content\/[a-z-]+\.schema\.json$/)
    .optional()
    .meta({ description: "Editor hint: path to the generated JSON Schema. Not used by the website." }),
  redirects: z.array(
    z.strictObject({
      source: redirectPath,
      destination: redirectPath,
      permanent: z.boolean(),
    }),
  ),
});

export type RedirectsFile = z.infer<typeof redirectsFileSchema>;

export const REDIRECTS_FILE = "content/settings/redirects.json";

/** Read and parse redirects for next.config.ts. Throws on an invalid file. */
export function readRedirectsForNextConfig(projectRoot: string): RedirectsFile["redirects"] {
  const file = path.join(resolveContentRoots(projectRoot).contentDir, "settings", "redirects.json");
  const parsed = redirectsFileSchema.safeParse(JSON.parse(fs.readFileSync(file, "utf8").replace(/^﻿/, "")));
  if (!parsed.success) {
    throw new Error(`${REDIRECTS_FILE} is invalid. Run "pnpm content:validate" for details.`);
  }
  return parsed.data.redirects;
}
