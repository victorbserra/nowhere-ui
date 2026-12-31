import { compose } from "./compose.mjs";

import items from "../catalog/items.json" with { type: "json" };
export const nextParts = ["deferred-panel", ...Object.values(items).flatMap(group => Object.keys(group))];

export function nextBundle(catalog, parts, prefix = "") {
  if (!Array.isArray(parts) || !parts.length || parts.some(id => !nextParts.includes(id))) throw new Error("Choose supported Next.js parts");
  if (!["", "src/"].includes(prefix)) throw new Error("Unsupported source directory");
  const unique = [...new Set(parts)];
  const components = Object.fromEntries(unique.filter(id => id !== "deferred-panel").map(id => [id, []]));
  const base = prefix + "components/nowhere/";
  const files = {};
  const dependencies = {};
  const entries = {};
  if (Object.keys(components).length) {
    const output = compose({ version: 1, kind: "components", name: "Next", components }, catalog);
    for (const [path, source] of Object.entries(output.files)) {
      if (path === "LICENSES.md") files[base + "licenses/" + (unique.length>6 ? "catalog" : Object.keys(components).sort().join("_")) + ".md"] = source;
      if (!path.startsWith("src/") || path.startsWith("src/styles/")) continue;
      const local = path.slice(4);
      const up = "../".repeat(local.split("/").length - 1) || "./";
      files[base + local] = source.replaceAll('"@/', '"' + up);
    }
    for (const [name, info] of Object.entries(output.packages)) {
      if (name !== "react" && name !== "react-dom") dependencies[name] = info.version;
    }
    for (const id of Object.keys(components)) entries[id] = base + catalog.items[id].file;
  }
  if (unique.includes("deferred-panel")) {
    const path = "lib/use-deferred-panel.ts";
    entries["deferred-panel"] = base + path;
    files[base + path] = catalog.files[path];
  }
  for (const path of new Set(Object.values(entries))) {
    if (!files[path]) throw new Error("Missing entry " + path);
    files[path] = '"use client";\n\n' + files[path];
  }
  return { files, entries, dependencies, guidance: "Keep layouts on the server. Import entries directly. Use event handlers and hooks inside a client boundary. Keep host CSS and map theme tokens before use. Check installed dependency versions." };
}
