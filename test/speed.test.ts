import addFormats from "ajv-formats";
import { execFile } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { expect, test } from "vitest";
import Ajv from "ajv/dist/2020.js";
import { kit, loadCatalog } from "../composer/catalog.mjs";
import { compose, validate } from "../composer/compose.mjs";
import { schema } from "../composer/schema.mjs";

const catalog = loadCatalog();
const site = kit("company-site");

test("performance validation agrees with the published schema and the generated code", () => {
  const accepts = addFormats(new Ajv({ strict: false }), ["uri"]).compile(schema(catalog));
  for (const performance of [{ timeoutMs: 499 }, { readAttempts: 5 }, { serverTiming: "yes" }, { unknown: true }]) {
    const spec = { ...site, performance };
    expect(accepts(spec)).toBe(false);
    expect(validate(spec, catalog).length).toBeGreaterThan(0);
  }
  const spec = { ...site, performance: { prefetch: false, preloadFonts: false, readAttempts: 1, shareReads: false } };
  expect(accepts(spec)).toBe(true);
  const { files } = compose(spec, catalog);
  expect(files["server/timing.mjs"]).toBeUndefined();
  expect(files["src/lib/performance.ts"]).toContain('"prefetch": false');
  expect(JSON.parse(files["src/pages.json"]).preloadFonts).toBe(false);
  expect(files["SPEED.md"]).toContain("npm run speed");
});

test("the generated CLI measures real responses with and without server timings", async () => {
  const { files } = compose({ ...site, performance: { serverTiming: true } }, catalog);
  const root = mkdtempSync(join(tmpdir(), "speed-"));
  const script = join(root, "measure.mjs");
  writeFileSync(script, files["scripts/measure.mjs"]);
  const source = "data:text/javascript;base64," + Buffer.from(files["server/timing.mjs"]).toString("base64");
  const { startTiming } = await import(/* @vite-ignore */ source);
  let calls = 0;
  const server = createServer(async (req, res) => {
    calls++;
    const timer = startTiming();
    await timer.measure("db", () => Promise.resolve());
    if (req.url === "/test") timer.finish(res);
    res.end("ok");
  });
  try {
    await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("Missing port");
    for (const path of ["/test", "/public"]) {
      const result = await promisify(execFile)(process.execPath, [script, "http://127.0.0.1:" + address.port + path, "10"]);
      const { first, summary } = JSON.parse(result.stdout);
      expect(first.bytes).toBe(2);
      expect(summary.total.samples).toBe(10);
      expect(summary.db?.samples).toBe(path === "/test" ? 10 : undefined);
      expect(summary.backend?.samples).toBe(path === "/test" ? 10 : undefined);
    }
    expect(calls).toBe(22);
  } finally {
    server.closeAllConnections();
    server.close();
    rmSync(root, { recursive: true, force: true });
  }
});
