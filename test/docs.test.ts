import { expect, test } from "vitest";
import { kits, loadCatalog } from "../composer/catalog.mjs";
import { validate } from "../composer/compose.mjs";
import { docs, SMALLEST } from "../composer/docs.mjs";

const catalog = loadCatalog();
const files = docs();
const ids = Object.keys(catalog.items);

test("every part has a page for people, one for agents, and its files", () => {
  for (const id of ids) {
    expect(files[`parts/${id}.md`], id).toContain(catalog.items[id].purpose);
    expect(files[`parts/${id}.html`], id).toContain(`<h1>${id}</h1>`);
    const item = JSON.parse(files[`r/${id}.json`]);
    // Whoever copies a part gets everything it imports.
    const paths = item.files.map((file: any) => file.path.replace(/^src\//, "").replace(/\.tsx?$/, ""));
    for (const file of item.files) {
      expect(file.content, file.path).toBeTypeOf("string");
      for (const [, path] of file.content.matchAll(/from "@\/([^"]+)"/g)) expect(paths, `${id}: ${file.path}`).toContain(path);
    }
    for (const name of item.dependencies) expect(name).toMatch(/^@?[^@]+@\d+\.\d+\.\d+$/);
  }
  expect(JSON.parse(files["registry.json"]).items).toHaveLength(ids.length);
});

test("the links work in any folder, and are complete when the address is known", () => {
  for (const [, link] of files["llms.txt"].matchAll(/\]\(([^)]+)\)/g)) expect(files, link).toHaveProperty([link]);
  for (const [path, text] of Object.entries(files)) if (path.endsWith(".html")) for (const [, link] of text.matchAll(/<a href="([^"]+)"/g)) expect(files, `${path}: ${link}`).toHaveProperty([new URL(link, `https://x.test/${path}`).pathname.slice(1)]);
  const published = docs("https://example.com/ui/");
  expect(published["llms.txt"]).toContain("(https://example.com/ui/parts/hero.md)");
  expect(published["sitemap.xml"].match(/<loc>/g)).toHaveLength(ids.length + 1);
  expect(files).not.toHaveProperty("sitemap.xml");
});

test("what is taught is valid", () => {
  expect(validate(SMALLEST, catalog)).toEqual([]);
  expect(files["llms-full.txt"]).toContain(JSON.stringify(SMALLEST, null, 2));
  for (const id of kits()) expect(validate(JSON.parse(files[`kits/${id}.json`]), catalog)).toEqual([]);
});

test("the page of a part cannot carry code", () => {
  const html = files["parts/video.html"] + files["parts/code-block.html"];
  expect(html.match(/<script(?! type="application\/ld\+json")/)).toBeNull();
});
