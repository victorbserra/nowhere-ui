import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { expect, test } from "vitest";
import { loadCatalog } from "../composer/catalog.mjs";
import { nextBundle, nextParts } from "../composer/next.mjs";

test("each Next.js selection produces self-contained client entries", () => {
  const catalog = loadCatalog();
  for (const part of nextParts) {
    const { files, entries } = nextBundle(catalog, [part], "src/");
    expect(files[entries[part]].startsWith('"use client";')).toBe(true);
    for (const [name, source] of Object.entries(files)) {
      expect(name.startsWith("src/components/nowhere/")).toBe(true);
      expect(source).not.toContain('"@/');
    }
  }
});
test("Next CLI previews and applies without overwriting host files", () => {
  const cwd = mkdtempSync(join(tmpdir(), "adapter-"));
  const cli = (...args: string[]) => JSON.parse(execFileSync(process.execPath,
    [resolve("composer/cli.mjs"), "next", ...args, "--json"], { cwd, encoding: "utf8", stdio: "pipe" }));
  try {
    mkdirSync(join(cwd, "src/pages"), { recursive: true });
    writeFileSync(join(cwd, "package.json"), JSON.stringify({ dependencies: { react: "19", next: "16" } }));
    writeFileSync(join(cwd, "tsconfig.json"), "{}");
    expect(cli("inspect").routes).toEqual(["src/pages"]);
    expect(cli("apply", "button", "--preview").written).toEqual([]);
    const result = cli("apply", "button");
    expect(result.written).toContain(result.entries.button);
    expect(cli("apply", "button").written).toEqual([]);
    expect(cli("apply", "checkbox").written.length).toBeGreaterThan(0);
    const entry = join(cwd, result.entries.button);
    writeFileSync(entry, "keep");
    expect(cli("plan", "button").conflicts).toContain(result.entries.button);
    expect(() => cli("apply", "button")).toThrow();
    expect(readFileSync(entry, "utf8")).toBe("keep");
  } finally { rmSync(cwd, { recursive: true, force: true }); }
}, 60000);
