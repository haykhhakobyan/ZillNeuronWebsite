/**
 * pnpm content:schema
 *
 * Regenerates schemas/content/*.schema.json from the Zod schemas so editors
 * can offer completion and inline validation for content JSON files. Run it
 * after changing src/lib/content/schemas.ts; `pnpm content:validate` fails
 * while the generated files are stale.
 */
import path from "node:path";
import { writeJsonSchemas } from "@/lib/content/json-schemas";

const root = path.resolve(import.meta.dirname, "..");
for (const file of writeJsonSchemas(root)) console.log(`wrote ${file}`);
