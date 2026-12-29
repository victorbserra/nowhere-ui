import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { createCatalog } from "./compose.mjs";

const root = fileURLToPath(new URL("../catalog", import.meta.url));
const read = (path) => readFileSync(path, "utf8").replace(/\r\n/g, "\n");
const json = (...path) => JSON.parse(read(join(root, ...path)));

export const DEFAULT_KIT = "sales-dashboard";
export const kits = () => readdirSync(join(root, "kits"));
export const kit = (id) => {
  if (!kits().includes(id)) throw new Error(`There is no kit "${id}". Use one of: ${kits().join(", ")}`);
  return json("kits", id, "nowhere.json");
};

export const combos = () => readdirSync(join(root, "combos")).map((name) => name.replace(".json", ""));
/** A situation solved from end to end, with the reasons. `model` is a complete spec. */
export const combo = (id) => {
  if (!combos().includes(id)) throw new Error(`There is no combo "${id}". Use one of: ${combos().join(", ")}`);
  const { kit: from, words: _, ...rest } = json("combos", `${id}.json`);
  return { id, ...rest, model: from ? kit(from) : rest.model };
};
export const comboCards = () => combos().map((id) => { const { title, situation, words, varies, avoid } = json("combos", `${id}.json`); return { id, title, situation, words, varies: varies.map(({ when }) => when), avoid }; });

export function loadCatalog() {
  const src = join(root, "src");
  const files = Object.fromEntries(readdirSync(src, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile()).map((entry) => {
    const path = join(entry.parentPath, entry.name);
    return [relative(src, path).replaceAll("\\", "/"), read(path)];
  }));
  const samples = Object.fromEntries(kits().flatMap((id) => readdirSync(join(root, "kits", id)).filter((name) => name.endsWith(".csv")).map((name) => [name, read(join(root, "kits", id, name))])));
  const locales = Object.fromEntries(readdirSync(join(root, "locales")).map((name) => [name.replace(".json", ""), json("locales", name)]));
  return createCatalog({ items: json("items.json"), packages: json("packages.json"), files, locales, samples });
}
