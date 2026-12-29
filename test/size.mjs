// Builds two real projects and fails when a page asks for more code than it should before it can be used:
//   npm run size
import { execSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { kit, loadCatalog } from "../composer/catalog.mjs";
import { compose } from "../composer/compose.mjs";

/** KB of scripts and styles after gzip, for each page. Raise one only when what it brings is worth it. */
const LIMITS = {
  "company-with-shop": { "index.html": 126, "shop/index.html": 129, "office/index.html": 325 },
  customers: { "index.html": 165 },
};
const catalog = loadCatalog();
let over = 0;
for (const [name, pages] of Object.entries(LIMITS)) {
  const root = fileURLToPath(new URL(`../.tmp/size/${name}`, import.meta.url));
  rmSync(root, { recursive: true, force: true });
  const { files, once } = compose(kit(name), catalog);
  for (const [path, text] of Object.entries({ ...files, ...once })) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  execSync("npm run build", { cwd: root, stdio: ["ignore", "ignore", "inherit"] });
  for (const [page, limit] of Object.entries(pages)) {
    const html = readFileSync(join(root, "dist", page), "utf8");
    const assets = new Set([...html.matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g)].map(([, path]) => path));
    const size = [...assets].reduce((sum, path) => sum + gzipSync(readFileSync(join(root, "dist", path))).length, 0) / 1024;
    if (size > limit) over++;
    console.log(`${size > limit ? "OVER" : "ok  "} ${name}/${page}: ${size.toFixed(1)} of ${limit} KB, ${assets.size} files`);
  }
}
process.exitCode = over ? 1 : 0;
