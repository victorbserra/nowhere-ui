import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { afterAll, expect, test } from "vitest";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = mkdtempSync(join(tmpdir(), "local-review-"));
const cli = fileURLToPath(new URL("../composer/cli.mjs", import.meta.url));
const run = () => JSON.parse(execFileSync(process.execPath, [cli, "audit", "--json"], { cwd: root, encoding: "utf8" }));
afterAll(() => rmSync(root, { recursive: true, force: true }));

test("audits static syntax, skips tests and never executes the host", () => {
  const app = join(root, "src/app");
  mkdirSync(app, { recursive: true });
  const code = `"use client";
import Photo from "next/image";
import { View } from "./panel";
throw Error("never-return-this");
const lazy = import("./panel");
// <button />
const text = "<img />";
export const Demo = () => <>
  <Photo fill alt="" src="/photo.jpg" />
  <img className="h-24 w-24" alt="" src={url} />
  <img src={url} />
  <button><Icon aria-hidden="true" /></button>
  <button aria-label="Close" />
  {rows.map((row, i) => <div key={i}><input /><input /></div>)}
  {tips.map((tip, index) => <li key={index}>{tip}</li>)}
</>;`;
  writeFileSync(join(app, "layout.tsx"), code);
  writeFileSync(join(app, "layout.test.tsx"), code);
  const result = run();
  expect(result.status).toBe("scanned");
  expect(result.scanned).toBe(1);
  expect(result.counts).toEqual({ "image-alt": 1, "image-space": 1, "image-sizes": 1, "button-name": 1,
    "list-index": 1, "client-layout": 1, "mixed-import": 1 });
  expect(JSON.stringify(result)).not.toContain("never-return-this");
  expect(result.findings.find((f: {rule:string}) => f.rule === "button-name").line).toBe(12);
  expect(readFileSync(join(app, "layout.tsx"), "utf8")).toBe(code);
});

test("reports missing coverage without leaking parser output", () => {
  const cwd = join(root, "components");
  mkdirSync(cwd);
  writeFileSync(join(cwd, "bad.tsx"), "invalid private syntax");
  writeFileSync(join(cwd, "large.js"), " ".repeat(524289));
  const report = run();
  expect(report.status).toBe("incomplete");
  expect(report.skipped).toHaveLength(2);
  expect(JSON.stringify(report)).not.toContain("private syntax");
});
