// @vitest-environment node
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { fileURLToPath, pathToFileURL } from "node:url";
import { join } from "node:path";
import { build } from "vite";
import { expect, test } from "vitest";
import { kit, kits, loadCatalog } from "../composer/catalog.mjs";
import { compose } from "../composer/compose.mjs";
import { plan, TYPES } from "../composer/plan.mjs";

/** The Playground runs the Composer minified. It once lost the import of the menu icons that way. */
test("the minified Composer writes the same files", async () => {
  const outDir = mkdtempSync(join(tmpdir(), "nowhere-ui-"));
  try {
    await build({
      configFile: false, logLevel: "error", publicDir: false,
      build: { outDir, minify: true, lib: { entry: fileURLToPath(new URL("../composer/compose.mjs", import.meta.url)), formats: ["es"], fileName: () => "composer.mjs" } },
    });
    const minified = (await import(/* @vite-ignore */ pathToFileURL(join(outDir, "composer.mjs")).href)) as { compose: typeof compose };
    const catalog = loadCatalog();
    const specs = [...Object.keys(TYPES).map((type) => plan({ type, name: "Acme", language: "pt" }, catalog).spec), ...kits().map((id) => kit(id))];
    for (const spec of specs) expect(minified.compose(spec, catalog).files).toEqual(compose(spec, catalog).files);
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});
