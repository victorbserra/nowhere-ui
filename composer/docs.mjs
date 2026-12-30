// Writes the public reference: what search engines and AI agents read to know the library, and use it.
// node composer/docs.mjs <folder> [https://address-of-that-folder]
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { combo, comboCards, combos, kit, kits, loadCatalog } from "./catalog.mjs";
import { html } from "./code.mjs";
import { describe, VERSION } from "./compose.mjs";
import { explain } from "./edit.mjs";
import { schema } from "./schema.mjs";

const LEVELS = {
  layout: ["Layouts", "Where things go on a page"],
  element: ["Elements", "The small parts"],
  section: ["Sections", "Whole bands of a public site"],
  block: ["Blocks", "Groups that work together, most of them with data"],
  structure: ["Screens", "Complete screens, and the free page"],
};
const ABOUT = "Open library of React parts, made to be used by AI agents as well as by people. One file, nowhere.json, describes a site or an app. The Composer checks it, says exactly how to fix each problem, and writes plain React, TypeScript and Tailwind CSS that belongs to the project. The same file always gives the same code, and no AI runs inside.";
const WHY = [
  "A few choices are enough to begin: `nowhere-ui create <folder> --type shop --language pt`, or the tool plan_project. It says what it decided alone and what is missing.",
  "Every part says what it is for, when to avoid it, its options and a valid example, in a form a program can read.",
  "A wrong option is refused before any code is written. The message has the path, the reason and the fix.",
  "The code comes from tested files. An agent chooses and writes texts, and does not write buttons and tables again.",
  "Anything the library does not have can be written as a part of the project, and is then used and checked like the others.",
  "Public sites are written as HTML, with a Markdown copy of each page, structured data and llms.txt, so other agents can read them too.",
  "The result is a starting point: an agent goes on from it, with real texts, pictures and a server. It is not a finished site.",
  "Colors, letters and layout go in and out as one design.json, checked before it is applied (tools list_designs and apply_design).",
  "No runtime library: the files stay in the project, and only the ones it uses.",
];

const cell = (value) => String(value).replace(/\|/g, "\\|").replace(/\s+/g, " ");
const kind = ({ type, options, of, max }) => options ? options.map((option) => `\`${option}\``).join(", ") : type === "list" ? `list of ${typeof of === "string" ? of : `{ ${Object.entries(of).map(([key, rule]) => (rule.required ? key : `${key}?`)).join(", ")} }`}` : type === "parts" ? (max === 1 ? "one part" : max ? `up to ${max} parts` : "parts") : type;

/** Everything about a part, for a reader who has only this page. */
export function partMarkdown(part, words) {
  const rows = Object.entries(part.props ?? {}).map(([name, rule]) => `| \`${name}\` | ${cell(kind(rule))} | ${rule.required ? "yes" : rule.default !== undefined ? `no, \`${rule.default}\`` : "no"} | ${cell(rule.note ?? "")} |`);
  const features = Object.entries(part.features ?? {}).map(([id, { purpose, conflicts }]) => `- \`${id}\`: ${purpose}${conflicts ? `. Does not go with ${Object.entries(conflicts).map(([other, why]) => `\`${other}\` (${why})`).join(", ")}` : ""}`);
  return [
    `# ${part.id}`, `${part.purpose}.`,
    part.avoid ? `Avoid: ${part.avoid}.` : "",
    `Level: ${part.level}.${part.goesIn ? ` Goes in: ${part.goesIn.join(", ")}.` : " Used from code, or by other parts."}`,
    words.length ? `Also called: ${words.join(", ")}.` : "",
    rows.length ? `## Options\n\n| Name | Value | Required | Note |\n|---|---|---|---|\n${rows.join("\n")}` : "",
    features.length ? `## Features\n\n${features.join("\n")}` : "",
    part.example ? `## Example in nowhere.json\n\n\`\`\`json\n${JSON.stringify(part.example, null, 2)}\n\`\`\`` : "",
    `## In code\n\n\`\`\`tsx\n${part.import};\n\`\`\``,
    `Files: ${part.files.map((file) => `\`src/${file}\``).join(", ")}.\n\nPackages: ${part.packages.join(", ")}.`,
  ].filter(Boolean).join("\n\n") + "\n";
}

/** The shape other tools read to copy a part into a project: https://ui.shadcn.com/docs/registry */
function registryItem(part, catalog) {
  const { files, packages } = describe(part.id, catalog);
  return {
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    name: part.id, type: "registry:item", title: part.id, description: part.purpose,
    dependencies: packages.filter((name) => !["react", "react-dom"].includes(name)).map((name) => `${name}@${catalog.packages[name].version}`),
    // The tokens and the texts are what every part reads.
    files: [...new Set(["styles/theme.css", ...files])].map((path) => ({ path: `src/${path}`, type: "registry:file", target: `src/${path}`, content: catalog.files[path] })),
  };
}

/** The spec shown to who is starting. */
export const SMALLEST = { version: 1, kind: "site", name: "My company", site: { description: "What we do" }, screens: { home: { title: "My company", structure: "page", zones: { content: [{ use: "hero", title: "Furniture made to last", description: "Solid wood, made to order." }, { use: "grid", columns: 2, children: [{ use: "text", text: "Any part goes inside any layout." }, { use: "code", name: "my-idea" }] }] } } } };

export function docs(base = "") {
  const catalog = loadCatalog();
  const examples = kits().map(kit);
  const items = Object.values(catalog.items);
  const parts = items.map((item) => explain(item.id, catalog, examples));
  const at = (path) => (base ? new URL(path, base).href : path);
  const facts = { name: "Nowhere UI", version: VERSION, license: "MIT", madeFor: ["AI agents", "people"], description: ABOUT, why: WHY };
  const start = "```bash\nnowhere-ui create my-site --kit company-site\nnowhere-ui create my-app --data sales.csv\nnowhere-ui mcp --config\n```";
  const guide = `## Smallest spec\n\n\`\`\`json\n${JSON.stringify(SMALLEST, null, 2)}\n\`\`\`\n\n- \`kind\`: \`site\` for public pages written as HTML, \`app\` for systems, dashboards and assistants.\n- \`areas\` puts one inside the other: a part of a site with its own address and menu, public (\`"frame": "site"\`) or a system (\`"frame": "app"\`). Screens say theirs with \`area\`.\n- A screen with structure \`page\` is free: \`content\` is a tree of parts, each one \`{ "use": "id", ...options }\`.\n- The other structures are ready screens: ${items.filter(({ level, id }) => level === "structure" && !["page", "app-shell", "site-shell"].includes(id)).map(({ id }) => `\`${id}\``).join(", ")}.\n- \`parts\` describes parts of the project, written in \`src/parts\`. \`{ "use": "code", "name": "my-idea" }\` opens a file in \`src/code\`.\n- \`data\` names the sources: a CSV \`file\`, or the \`url\` of an API with \`refresh\` in seconds.`;
  const lists = (link) => Object.entries(LEVELS).map(([level, [title, about]]) => `## ${title}\n\n${about}.\n\n${parts.filter((part) => part.level === level).map((part) => `- ${link(part)}: ${part.purpose}`).join("\n")}`).join("\n\n");
  const files = {
    "llms.txt": `# Nowhere UI\n\n> ${ABOUT}\n\nVersion ${VERSION}, before the first release: not on npm yet. MIT license. ${items.length} parts.\n\n${WHY.map((line) => `- ${line}`).join("\n")}\n\n## Situations already solved\n\nEach one has a complete spec, the reason of each choice, what changes when the need is another, when not to use it and how to check. Reason from them, do not copy them.\n\n${comboCards().map(({ id, title, situation }) => `- [${title}](${at(`combos/${id}.json`)}): ${situation}`).join("\n")}\n\n## Start here\n\n- [Everything in one file](${at("llms-full.txt")}): options and examples of every part\n- [Catalog](${at("catalog.json")}): the same, as JSON\n- [Schema of nowhere.json](${at("nowhere.schema.json")}): JSON Schema 2020-12\n- [Registry](${at("registry.json")}): each part with its files, in the format of the shadcn registry\n${kits().map((id) => `- [Kit ${id}](${at(`kits/${id}.json`)}): a complete spec to start from`).join("\n")}\n\n${start}\n\n${guide}\n\n${lists((part) => `[${part.id}](${at(`parts/${part.id}.md`)})`)}\n`,
    "llms-full.txt": `# Nowhere UI ${VERSION}\n\n${ABOUT}\n\n${WHY.map((line) => `- ${line}`).join("\n")}\n\n${start}\n\n${guide}\n\n${parts.map((part) => partMarkdown(part, catalog.items[part.id].words ?? []).replace(/^(#+) /gm, "#$1 ")).join("\n")}`,
    "catalog.json": `${JSON.stringify({ ...facts, schema: at("nowhere.schema.json"), icons: catalog.icons, kits: kits(), packages: Object.fromEntries(Object.entries(catalog.packages).map(([name, { version, license }]) => [name, { version, license }])), parts: parts.map((part) => ({ ...part, words: catalog.items[part.id].words, page: at(`parts/${part.id}.html`) })) })}\n`,
    "nowhere.schema.json": `${JSON.stringify({ $id: at("nowhere.schema.json"), ...schema(catalog) })}\n`,
    "registry.json": `${JSON.stringify({ $schema: "https://ui.shadcn.com/schema/registry.json", name: "nowhere-ui", homepage: at("parts/index.html"), items: parts.map(({ id, purpose }) => ({ name: id, type: "registry:item", title: id, description: purpose })) })}\n`,
  };
  for (const id of combos()) files[`combos/${id}.json`] = `${JSON.stringify(combo(id), null, 2)}\n`;
  for (const id of kits()) files[`kits/${id}.json`] = `${JSON.stringify(kit(id), null, 2)}\n`;
  for (const part of parts) {
    files[`parts/${part.id}.md`] = partMarkdown(part, catalog.items[part.id].words ?? []);
    files[`r/${part.id}.json`] = `${JSON.stringify(registryItem(part, catalog))}\n`;
    files[`parts/${part.id}.html`] = page(part, catalog.items[part.id].words ?? [], at);
  }
  files["parts/index.html"] = shell({ title: "Parts of Nowhere UI", description: ABOUT, path: "parts/index.html", markdown: "llms.txt", at, facts: { "@type": "SoftwareSourceCode", name: "Nowhere UI", description: ABOUT, programmingLanguage: "TypeScript", runtimePlatform: "React", license: "https://spdx.org/licenses/MIT", version: VERSION },
    body: `<h1>Parts of Nowhere UI</h1><p>${html(ABOUT)}</p><ul>${WHY.map((line) => `<li>${html(line)}</li>`).join("")}</ul><p>For agents: <a href="../llms.txt">llms.txt</a>, <a href="../llms-full.txt">llms-full.txt</a>, <a href="../catalog.json">catalog.json</a>, <a href="../nowhere.schema.json">schema</a>, <a href="../registry.json">registry</a>.</p>${Object.entries(LEVELS).map(([level, [title, about]]) => `<h2>${title}</h2><p>${about}.</p><dl>${parts.filter((part) => part.level === level).map((part) => `<dt><a href="${part.id}.html">${part.id}</a></dt><dd>${html(part.purpose)}.</dd>`).join("")}</dl>`).join("")}` });
  if (base) files["sitemap.xml"] = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${["parts/index.html", ...parts.map(({ id }) => `parts/${id}.html`)].map((path) => `  <url><loc>${html(at(path))}</loc></url>`).join("\n")}\n</urlset>\n`;
  return files;
}

function page(part, words, at) {
  const rows = Object.entries(part.props ?? {}).map(([name, rule]) => `<tr><td><code>${name}</code></td><td>${html(kind(rule).replaceAll("`", ""))}</td><td>${rule.required ? "yes" : "no"}</td><td>${html(rule.note ?? "")}</td></tr>`).join("");
  const features = Object.entries(part.features ?? {}).map(([id, { purpose }]) => `<dt><code>${id}</code></dt><dd>${html(purpose)}.</dd>`).join("");
  return shell({
    title: `${part.id} | Nowhere UI`, description: `${part.purpose}.`, path: `parts/${part.id}.html`, markdown: `parts/${part.id}.md`, at,
    facts: { "@type": "TechArticle", headline: part.id, description: part.purpose, keywords: words, isPartOf: { "@type": "SoftwareSourceCode", name: "Nowhere UI" } },
    body: `<p><a href="index.html">All parts</a></p><h1>${part.id}</h1><p>${html(part.purpose)}.</p>${part.avoid ? `<p>Avoid: ${html(part.avoid)}.</p>` : ""}${part.goesIn ? `<p>Goes in: ${html(part.goesIn.join(", "))}.</p>` : ""}${rows ? `<h2>Options</h2><div class="wide"><table><thead><tr><th>Name</th><th>Value</th><th>Required</th><th>Note</th></tr></thead><tbody>${rows}</tbody></table></div>` : ""}${features ? `<h2>Features</h2><dl>${features}</dl>` : ""}${part.example ? `<h2>Example in nowhere.json</h2><pre tabindex="0">${html(JSON.stringify(part.example, null, 2))}</pre>` : ""}<h2>In code</h2><pre tabindex="0">${html(part.import)};</pre><p>Packages: ${html(part.packages.join(", "))}.</p>`,
  });
}

/** Plain HTML, that needs no script to be read. */
function shell({ title, description, path, markdown, body, facts, at }) {
  return `<!doctype html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${html(title)}</title><meta name="description" content="${html(description)}">${at("") ? `<link rel="canonical" href="${html(at(path))}">` : ""}
<link rel="alternate" type="text/markdown" href="${html(at("") ? at(markdown) : `../${markdown}`)}">
<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", ...facts }).replace(/</g, "\\u003c")}</script>
<style>:root{color-scheme:light dark}body{font:16px/1.6 system-ui,sans-serif;max-width:52rem;margin:0 auto;padding:2rem 1rem}h1,h2{line-height:1.2}a{color:light-dark(#1f6c9f,#8cc4ea)}dt{font-weight:600;margin-top:.75rem}dd{margin:0}.wide{overflow-x:auto}table{border-collapse:collapse;width:100%}th,td{text-align:left;vertical-align:top;padding:.5rem;border-bottom:1px solid light-dark(#ddd,#444)}pre{overflow-x:auto;padding:1rem;border:1px solid light-dark(#ddd,#444);border-radius:8px}</style>
</head><body><main>${body}</main></body></html>
`;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [folder, address] = process.argv.slice(2);
  if (!folder) throw new Error("Say where to write: node composer/docs.mjs <folder> [https://address-of-that-folder]");
  const files = docs(address ? address.replace(/\/?$/, "/") : "");
  // Only what this script writes, because the folder may have other things.
  for (const name of ["parts", "r", "kits", "combos"]) rmSync(join(folder, name), { recursive: true, force: true });
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(folder, path)), { recursive: true });
    writeFileSync(join(folder, path), text);
  }
  console.log(`${Object.keys(files).length} files written in ${folder}`);
}
