/**
 * pnpm content:check-build   (runs automatically at the end of `pnpm build`)
 *
 * Post-build checks on the production output (.next/, or .next-fixture/ for
 * automated-test fixture builds):
 *
 * 1. Leak scan — collects text that must never be public and fails if any of it
 *    appears anywhere in the build output (pre-rendered HTML, RSC payloads,
 *    metadata, client chunks, server bundles):
 *      - draft game titles and descriptions,
 *      - draft or placeholder legal/support text (discarded by the loader),
 *      - unverified contact addresses,
 *      - text from local-only folders (confidential/, private-assets/),
 *    and fails if any file from those folders appears byte-for-byte in the
 *    output or in public/.
 * 2. Integrity — every published game page and every registered permanent URL
 *    was pre-rendered (or is redirected); no draft game route was generated;
 *    no client source maps are published; no server trace references a
 *    local-only folder.
 *
 * A text scan is an additional safeguard, not proof of confidentiality: it only
 * finds fragments of 16+ characters and cannot recognise reworded or encoded
 * text. The primary protection is that confidential material is never placed
 * in content/ or public/ at all.
 */
import fs from "node:fs";
import path from "node:path";
import { DOCUMENT_FILES, contactFile } from "@/lib/content/schemas";
import { loadContent } from "@/lib/content/load";
import { markdownText, splitFrontmatter } from "@/lib/content/markdown";
import { hashFile, LOCAL_ONLY_DIRS, walk } from "@/lib/content/repository-checks";
import { buildDirName, resolveContentRoots } from "@/lib/content/roots";

const root = path.resolve(import.meta.dirname, "..");
const buildDir = path.join(root, buildDirName());
const { contentDir, publicDir, realSitePublicGames } = resolveContentRoots(root);
const MIN_LENGTH = 16;

if (!fs.existsSync(path.join(buildDir, "BUILD_ID"))) {
  console.error(`No production build found in ${path.relative(root, buildDir)}/. Run \`pnpm build\` first.`);
  process.exit(1);
}

const { repository } = loadContent({
  contentDir,
  publicDir,
  projectRoot: root,
  ignorePublicGameFolders: realSitePublicGames,
});
if (!repository) {
  console.error("Content is invalid. Run `pnpm content:validate`.");
  process.exit(1);
}

// ---------------------------------------------------------------------------
// 1. Collect non-public text
// ---------------------------------------------------------------------------

const secrets = new Map<string, string>(); // text -> origin
const add = (text: string | undefined, origin: string) => {
  for (const line of (text ?? "").split(/\r?\n/)) {
    const value = line.trim();
    if (value.length >= MIN_LENGTH) secrets.set(value, origin);
  }
};

for (const { game } of repository.games.filter((e) => e.game.publication === "draft")) {
  const origin = `draft game "${game.slug}"`;
  add(game.title, origin);
  add(game.subtitle, origin);
  add(game.shortDescription, origin);
  add(game.gameplay, origin);
  for (const f of game.features) add(f.description, origin);
  for (const q of game.faq) add(q.answer, origin);
  for (const chunk of game.fullDescription ? markdownText(game.fullDescription.source) : [])
    add(chunk, origin);
}

const documentFiles = [
  "company/privacy.md",
  "company/terms.md",
  ...repository.games.flatMap((e) => Object.keys(DOCUMENT_FILES).map((f) => `games/${e.game.slug}/${f}`)),
];
for (const relative of documentFiles) {
  const file = path.join(contentDir, relative);
  if (!fs.existsSync(file)) continue;
  const split = splitFrontmatter(fs.readFileSync(file, "utf8"));
  if (!split.ok) continue;
  const status = (split.data as { status?: unknown }).status;
  if (status === "approved") continue;
  for (const chunk of markdownText(split.body)) add(chunk, `${String(status)} document ${relative}`);
}

const contact = contactFile.safeParse(
  JSON.parse(fs.readFileSync(path.join(contentDir, "company/contact.json"), "utf8")),
);
if (contact.success) {
  for (const a of contact.data.addresses.filter((x) => !x.verified))
    secrets.set(a.email, "unverified contact address");
}

const localHashes = new Map<string, string>();
for (const dir of LOCAL_ONLY_DIRS) {
  for (const file of walk(path.join(root, dir))) {
    const relative = path.relative(root, file).split(path.sep).join("/");
    localHashes.set(hashFile(file), relative);
    if (/\.(md|txt|json|csv|ya?ml|html?)$/i.test(file) && fs.statSync(file).size <= 2 * 1024 * 1024) {
      add(fs.readFileSync(file, "utf8"), `local-only file ${relative}`);
    }
  }
}

// Draft text that is ALSO legitimately public (e.g. a sentence shared by a
// draft and a published game) cannot leak and is not searched for. Text from
// local-only folders and unverified addresses is ALWAYS searched: finding it in
// published content is exactly the leak this check exists to catch.
const publicCorpus = JSON.stringify({
  ...repository,
  games: repository.games.filter((e) => e.game.publication !== "draft"),
});
let shared = 0;
for (const [secret, origin] of [...secrets.entries()]) {
  if (origin.startsWith("local-only") || origin.startsWith("unverified")) continue;
  if (publicCorpus.includes(JSON.stringify(secret).slice(1, -1))) {
    secrets.delete(secret);
    shared += 1;
  }
}

// ---------------------------------------------------------------------------
// 2. Scan the build output and public/
// ---------------------------------------------------------------------------

function* walkOutput(dir: string): Generator<string> {
  for (const dirent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, dirent.name);
    if (dirent.isDirectory()) {
      if (dir === buildDir && (dirent.name === "cache" || dirent.name === "dev")) continue;
      yield* walkOutput(full);
    } else {
      yield full;
    }
  }
}

const TEXT_FILE = /\.(html|rsc|js|mjs|cjs|json|body|meta|txt|map|css|xml)$/;
let scanned = 0;
const problems: string[] = [];
const nftWithGameContent: string[] = [];

for (const file of walkOutput(buildDir)) {
  const relative = path.relative(root, file);
  if (localHashes.size > 0 && localHashes.has(hashFile(file))) {
    problems.push(`${relative}: identical to local-only file ${localHashes.get(hashFile(file))}`);
  }
  if (!TEXT_FILE.test(file) && path.extname(file) !== "") continue;
  const text = fs.readFileSync(file, "utf8");
  scanned += 1;
  if (file.endsWith(".nft.json")) {
    const traced = (JSON.parse(text) as { files?: string[] }).files ?? [];
    const resolved = traced.map((f) =>
      path
        .relative(root, path.resolve(path.dirname(file), f))
        .split(path.sep)
        .join("/"),
    );
    if (resolved.some((f) => f.startsWith("content/games/"))) nftWithGameContent.push(relative);
    for (const dir of [...LOCAL_ONLY_DIRS, "tests", "templates"]) {
      const hit = resolved.find((f) => f === dir || f.startsWith(`${dir}/`));
      if (hit) problems.push(`${relative}: server trace includes ${hit} (local-only or test folder)`);
    }
  }
  for (const [secret, origin] of secrets) {
    if (text.includes(secret))
      problems.push(`${relative}: contains text from ${origin}: "${secret.slice(0, 60)}"`);
  }
}
for (const file of walk(publicDir)) {
  const match = localHashes.get(hashFile(file));
  if (match) problems.push(`${path.relative(root, file)}: identical to local-only file ${match}`);
}

// ---------------------------------------------------------------------------
// 3. Integrity
// ---------------------------------------------------------------------------

const manifest = JSON.parse(fs.readFileSync(path.join(buildDir, "prerender-manifest.json"), "utf8")) as {
  routes: Record<string, unknown>;
};
const prerendered = new Set(Object.keys(manifest.routes));
const redirected = new Set(repository.redirects.map((r) => r.source));

for (const { game } of repository.games) {
  const page = `/games/${game.slug}`;
  if (game.publication === "published" && !prerendered.has(page))
    problems.push(`${page}: published game page was not pre-rendered`);
  if (game.publication === "draft") {
    for (const route of prerendered) {
      if (route === page || route.startsWith(`${page}/`))
        problems.push(`${route}: a draft game route was generated`);
    }
  }
}
for (const route of repository.permanentRoutes) {
  if (!prerendered.has(route.path) && !redirected.has(route.path)) {
    problems.push(`${route.path}: permanent URL was neither pre-rendered nor redirected`);
  }
}
const sourceMaps = [...walk(path.join(buildDir, "static"))].filter((f) => f.endsWith(".map"));
if (sourceMaps.length > 0) problems.push(`${sourceMaps.length} client source map(s) published in static/`);

console.log(
  `Build output check (${path.relative(root, buildDir)}) - ${scanned} files scanned for ${secrets.size} non-public text fragment(s), ` +
    `${localHashes.size} local-only file hash(es); ${prerendered.size} pre-rendered routes checked` +
    (shared > 0 ? ` (${shared} draft fragment(s) skipped because the same text is also public).` : "."),
);
if (nftWithGameContent.length > 0) {
  console.log(
    `Note: ${nftWithGameContent.length} server trace file(s) include content/ (server-side only, never served).`,
  );
}
if (problems.length > 0) {
  console.error(`\nFAILED:\n${problems.join("\n")}`);
  process.exit(1);
}
console.log(
  "PASSED: no draft, placeholder, unverified or local-only content in the build output; routes complete.",
);
