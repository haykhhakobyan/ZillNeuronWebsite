import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { checkRepository } from "@/lib/content/repository-checks";
import { resolveContentRoots } from "@/lib/content/roots";

const root = process.cwd();
let temp: string;

beforeEach(() => {
  temp = fs.mkdtempSync(path.join(os.tmpdir(), "zn-repo-"));
  fs.cpSync(path.join(root, "schemas"), path.join(temp, "schemas"), { recursive: true });
  fs.cpSync(path.join(root, ".vscode"), path.join(temp, ".vscode"), { recursive: true });
  for (const file of [".gitignore", ".vercelignore"])
    fs.copyFileSync(path.join(root, file), path.join(temp, file));
});
afterEach(() => {
  fs.rmSync(temp, { recursive: true, force: true });
  vi.unstubAllEnvs();
});

const codes = () => checkRepository(temp).map((i) => `${i.severity} ${i.code} ${i.file}`);

describe("local confidential workspace", () => {
  it("the real project ignores local-only folders for Git and Vercel uploads", () => {
    expect(checkRepository(root).filter((i) => i.severity === "error")).toEqual([]);
  });

  it("fails when a local-only folder is not git-ignored or not excluded from Vercel uploads", () => {
    fs.writeFileSync(path.join(temp, ".gitignore"), "node_modules\n");
    fs.writeFileSync(path.join(temp, ".vercelignore"), "");
    const list = codes().join("\n");
    expect(list).toContain("error local-dir-not-ignored .gitignore");
    expect(list).toContain("error local-dir-not-ignored .vercelignore");
  });

  it("fails when a confidential file is copied into public/ or content/", () => {
    fs.mkdirSync(path.join(temp, "confidential/next-project"), { recursive: true });
    fs.writeFileSync(
      path.join(temp, "confidential/next-project/key-art.png"),
      "CANARY-CONFIDENTIAL-ART-BYTES",
    );
    fs.mkdirSync(path.join(temp, "public/games/x"), { recursive: true });
    fs.writeFileSync(path.join(temp, "public/games/x/hero.png"), "CANARY-CONFIDENTIAL-ART-BYTES");
    expect(codes()).toContain("error confidential-copy public/games/x/hero.png");
  });

  it("warns when the VS Code schema mappings are missing", () => {
    fs.rmSync(path.join(temp, ".vscode/settings.json"));
    expect(codes()).toContain("warning vscode-settings .vscode/settings.json");
  });
});

describe("automated-test fixture site switch", () => {
  it("uses the real content by default", () => {
    vi.stubEnv("ZN_FIXTURE_SITE", "");
    expect(resolveContentRoots(root)).toMatchObject({
      contentDir: path.join(root, "content"),
      fixture: null,
    });
  });

  it("only accepts existing fixture names (no paths)", () => {
    vi.stubEnv("ZN_FIXTURE_SITE", "publishing");
    expect(resolveContentRoots(root).contentDir).toBe(
      path.join(root, "tests/fixtures/sites/publishing/content"),
    );
    for (const bad of ["../../content", "/etc", "missing-fixture", "Publishing"]) {
      vi.stubEnv("ZN_FIXTURE_SITE", bad);
      expect(() => resolveContentRoots(root)).toThrow();
    }
  });
});

describe("confidential text", () => {
  it("fails when text from a local-only note is pasted into content/", () => {
    fs.mkdirSync(path.join(temp, "confidential"), { recursive: true });
    fs.writeFileSync(
      path.join(temp, "confidential/notes.md"),
      "CANARY codename and secret mechanics of the next game\n",
    );
    fs.mkdirSync(path.join(temp, "content/games/x"), { recursive: true });
    fs.writeFileSync(
      path.join(temp, "content/games/x/game.json"),
      '{ "gameplay": "CANARY codename and secret mechanics of the next game" }',
    );
    expect(codes()).toContain("error confidential-text content/games/x/game.json");
  });
});
