import {discoveryFiles} from "./discovery.mjs";
import { attr, html, Imports, js, pascal } from "./code.mjs";
import { LAYOUT } from "./validate.mjs";
import { areaOf, each, isPublic, pathsOf, rootOf } from "./page.mjs";

/** Everything only a public site has: addresses, pages ready as HTML, and what search engines and AI agents read. */

const clean = (value) => JSON.parse(JSON.stringify(value));
const isObject = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
export const pagesOf = (spec) => { const paths = pathsOf(spec); return Object.entries(spec.screens).map(([id, screen]) => ({ id, screen, path: paths[id] })); };
/** What search engines and agents get: not the screens of an app. */
const publicPages = (spec) => pagesOf(spec).filter(({ screen }) => isPublic(spec, screen));
const titleOf = (spec, { screen, path }) => (path === "/" ? screen.title : `${screen.title} | ${isPublic(spec, screen) ? spec.name : areaOf(spec, screen).title}`);
const fileOf = (path) => (path === "/" ? "index" : path.slice(1));

export function siteApp(spec) {
  const pages = pagesOf(spec);
  const { site = {}, areas = {} } = spec;
  const imports = new Imports();
  imports.add("react", "type ComponentType", "type ReactNode");
  imports.add("@/locale", "settings");
  imports.add("@/lib/locale", "LocaleProvider", "useLocale");
  imports.add("@/structures/site-shell", "SiteShell");
  imports.add("@/sections/hero", "Hero");
  imports.add("@/ui/button/button", "Button");
  const linksOf = (list) => list.filter(({ screen }) => screen.menu !== false).map(({ screen, path }) => ({ text: screen.menu ?? screen.title, href: path }));
  const links = [
    ...linksOf(pages.filter(({ screen }) => !screen.area)),
    ...Object.entries(areas).filter(([, { menu }]) => menu !== false).map(([id, area]) => ({ text: area.menu ?? area.title, href: rootOf(id, area) })),
  ];
  const sections = Object.entries(areas).filter(([, { frame }]) => frame === "site").map(([id, area]) => ({ title: area.title, path: rootOf(id, area), links: linksOf(pages.filter(({ screen }) => screen.area === id)) })).filter(({ links: own }) => own.length > 1);
  const props = [
    attr("name", spec.name), ...(site.logo ? [attr("logo", site.logo)] : []), "links={LINKS}", "current={current}",
    ...["menu", "footer"].filter((name) => spec.layout?.[name] && spec.layout[name] !== LAYOUT[name][0]).map((name) => attr(name === "menu" ? "menu" : "ending", spec.layout[name])),
    ...(sections.length ? ["section={SECTIONS.find(({ path }) => current === path || current.startsWith(`${path}/`))}"] : []),
    ...(site.action ? [`action={${js(site.action)}}`] : []), ...(site.footer?.length ? ["footer={FOOTER}"] : []), ...(site.note ? [attr("note", site.note)] : []),
  ];
  const cart = pages.find(({ screen }) => isPublic(spec, screen) && JSON.stringify(screen.zones).includes('"use":"cart-view"'));
  if (cart) { imports.add("@/blocks/cart-button", "CartButton"); props.push(`tools={<CartButton href=${js(cart.path)} />}`); }
  if (site.themeToggle) { imports.add("@/ui/theme-toggle/theme-toggle", "ThemeToggle"); props.push("options={<ThemeToggle />}"); }
  const signIn = pages.some(({ screen }) => screen.structure === "auth");
  const entry = (page) => {
    const { id, screen, path } = page;
    const file = `import(${js(`@/screens/${id}`)})`;
    const name = `${pascal(id)}Screen`;
    const title = js(titleOf(spec, page));
    const load = screen.structure === "auth" ? `${file}.then((file) => ({ title: ${title}, Screen: file.${name}, Frame: Bare }))`
      : isPublic(spec, screen) ? `${file}.then((file) => ({ title: ${title}, Screen: file.${name} }))`
      : `Promise.all([${file}, import(${js(`@/areas/${screen.area}`)})]).then(([file, area]) => ({ title: ${title}, Screen: file.${name}, Frame: area.${pascal(screen.area)}Area }))`;
    return `  ${js(path)}: () => ${load},`;
  };
  return `${imports.write()}

type Frame = ComponentType<{ current: string; children: ReactNode }>;
export interface Page {
  title: string;
  Screen: ComponentType;
  /** What goes around the screen. Without it, the frame of the site. */
  Frame?: Frame;
}
${signIn ? "\nconst Bare: Frame = ({ children }) => <>{children}</>;\n" : ""}
/** Each page is a file of its own: visitors only download the one they open. */
const PAGES: Record<string, () => Promise<Page>> = {
${pages.map(entry).join("\n")}
};
const LINKS = ${JSON.stringify(links, null, 2)};
${sections.length ? `/** Areas with a menu of their own. */\nconst SECTIONS = ${JSON.stringify(sections, null, 2)};\n` : ""}${site.footer?.length ? `const FOOTER = ${JSON.stringify(site.footer, null, 2)};\n` : ""}
const Site: Frame = ({ current, children }) => <SiteShell ${props.join(" ")}>{children}</SiteShell>;

function NotFound() {
  const { t } = useLocale();
  return <Hero title={t("notFound")} description={t("notFoundDescription")} actions={<Button asChild tone="primary"><a href="/">{t("goHome")}</a></Button>} />;
}

const clean = (path: string) => (path.length > 1 ? path.replace(/\\/$/, "") : path);

/** The page at an address, or nothing when there is none. */
export const load = async (path: string) => (Object.hasOwn(PAGES, clean(path)) ? PAGES[clean(path)]() : undefined);

export function App({ path, page }: { path: string; page?: Page }) {
  const { Frame = Site, Screen = NotFound } = page ?? {};
  return (
    <LocaleProvider {...settings}>
      <Frame current={clean(path)}><Screen key={path} /></Frame>
    </LocaleProvider>
  );
}
`;
}

// --- What machines read ----------------------------------------------------

/** The words of a page as Markdown. Agents read this instead of guessing from the HTML. */
export function toMarkdown(screen, catalog) {
  const lines = [];
  const put = (text) => { if (text) lines.push(text); };
  const flat = (text) => String(text).replace(/\s+/g, " ").trim();
  const linked = (text, href) => (href ? `[${flat(text)}](${href})` : flat(text));
  function write(node) {
    const item = catalog.items[node.use];
    if (node.use === "prose") return put(node.text);
    if (node.use === "code") return;
    if (item.reads) return put(node.title ? `${node.title}: live data, shown on the page.` : "");
    if (node.use === "heading") return put(`${"#".repeat(node.level ?? 2)} ${flat(node.text)}`);
    if (node.title) put(`${["hero", "page-header", "product-detail"].includes(node.use) ? "#" : "##"} ${flat(node.title)}`);
    if (node.href && node.text) return put(linked(node.text, node.href));
    for (const [name, def] of Object.entries(item.props)) {
      const value = node[name];
      if (value === undefined || name === "title" || ["choice", "boolean", "anchor", "image", "icon", "file", "fields"].includes(def.type)) continue;
      if (def.type === "text") put(name === "alt" ? (value ? `Picture: ${flat(value)}` : "") : String(value));
      else if (def.type === "number") put(`${flat(node.label ?? name)}: ${value}`);
      else if (def.type === "parts") value.forEach(write);
      else if (def.type === "list") {
        if (def.of === "text") put(value.map((text) => `- ${flat(text)}`).join("\n"));
        else if (def.of === "texts") put(value.map((row) => `- ${row.map(flat).join(" | ")}`).join("\n"));
        else if (isObject(def.of)) put(value.map((entry) => {
          const texts = Object.entries(def.of).filter(([key, inner]) => ["text", "number", "date"].includes(inner.type) && entry[key] !== undefined && !["linkText", "action"].includes(key)).map(([key]) => entry[key]);
          const more = Object.entries(def.of).filter(([key, inner]) => inner.type === "list" && Array.isArray(entry[key])).map(([key]) => entry[key].map((inner) => (isObject(inner) ? flat(inner.title ?? "") : inner === true ? "yes" : inner === false ? "no" : flat(inner))).join(", "));
          return `- ${[linked(texts[0], entry.href), ...texts.slice(1).map(flat), ...more].filter(Boolean).join(". ")}`;
        }).join("\n"));
      }
    }
  }
  screen.zones.content.forEach(write);
  return `${lines.join("\n\n")}\n`;
}

/** Facts in the vocabulary of schema.org. Only what is written on the page. */
function facts(spec, { screen, path }, catalog) {
  const { site = {} } = spec;
  const at = (where) => (site.url ? new URL(where, site.url).href : undefined);
  const nodes = [...each(screen.zones.content, catalog)].map(({ node }) => node);
  const questions = nodes.filter(({ use }) => use === "faq").flatMap(({ items }) => items);
  const contact = publicPages(spec).flatMap(({ screen: { zones } }) => [...each(zones.content, catalog)].map(({ node }) => node)).find(({ use }) => use === "contact");
  return clean([
    { "@type": "WebPage", name: screen.title, description: screen.description, url: at(path), inLanguage: spec.format?.locale ?? "en-US" },
    ...(path === "/" ? [{ "@type": "Organization", name: spec.name, description: site.description, url: at("/"), logo: site.logo && at(site.logo), email: contact?.email, telephone: contact?.phone, address: contact?.address }] : []),
    ...(questions.length ? [{ "@type": "FAQPage", mainEntity: questions.map(({ question, answer }) => ({ "@type": "Question", name: question, acceptedAnswer: { "@type": "Answer", text: answer } })) }] : []),
  ]);
}

const xml = (text) => html(text);
export function publicFiles(spec, catalog) {
  const { site = {} } = spec;
  const pages = publicPages(spec);
  const at = (path) => (site.url ? new URL(path, site.url).href : path);
  const files = {
    "AGENT-READINESS.md": [
      "# Agent readiness",
      "",
      "Review this file with your coding agent before release. Keep it outside the public directory.",
      "Record a URL, HTTP status and evidence for each check. Mark unsupported services as not applicable.",
      "Never include tokens, account data or private pages in public discovery files.",
      "",
      "## Quick wins",
      "- [ ] robots.txt — inspect /robots.txt after hosting rules are applied.",
      site.url ? "- [ ] Sitemap — compare /sitemap.xml with canonical public URLs." : "- [ ] Sitemap — set site.url to the HTTPS origin, regenerate and verify /sitemap.xml.",
      "- [ ] AI crawler rules — agree on permitted uses with the site owner before configuring individual agents.",
      "- [ ] Content Signals — check the policy actually served at the edge.",
      "- [ ] Markdown negotiation — with discovery configured see agent-edge.mjs for optional static hosting middleware. On the deployed site request the same URL as text/html and text/markdown. Verify Content-Type, Vary: Accept and cache separation.",
      "",
      "## Technical groundwork",
      "- [ ] API catalog — list only deployed public services and validate the linked descriptions.",
      "- [ ] Link headers — validate the HTTP Link relations for this origin.",
      "- [ ] Auth.md — document the actual login and authorization flow for agents.",
      "",
      "## Advanced integration",
      "- [ ] OAuth discovery — verify the issuer and authorization metadata.",
      "- [ ] OAuth Protected Resource — verify the resource identifier and scopes.",
      "- [ ] A2A Agent Card — test the advertised agent endpoint with a harmless request.",
      "- [ ] Skills Index — resolve each published skill and check access rules.",
      "- [ ] MCP Server Card — verify the transport and actual tools exposed to each role.",
      "- [ ] Web Bot Auth — verify signed requests at the hosting layer.",
      "- [ ] WebMCP — test the registered tools in the browser and require confirmation for writes.",
      "- [ ] Review additional checks shown for your site type at https://isitagentready.com/.",
      "",
      "## Generated content",
      "Compare public/llms.txt and the Markdown files with the visible site. Confirm private routes are absent.",
      "Test missing pages, canonical redirects, languages, and query parameters on the live domain.",
      ""
    ].join("\n"),
    "public/llms.txt": `# ${spec.name}\n\n${site.description ? `> ${site.description}\n\n` : ""}## Pages\n\n${pages.map(({ screen, path }) => `- [${screen.title}](${at(`/${fileOf(path)}.md`)})${screen.description ? `: ${screen.description}` : ""}`).join("\n")}\n`,
    "public/robots.txt": `User-agent: *\nAllow: /\n${site.url ? `\nSitemap: ${at("/sitemap.xml")}\n` : ""}`,
  };
  for (const { screen, path } of pages) files[`public/${fileOf(path)}.md`] = toMarkdown(screen, catalog);
  if (site.url) files["public/sitemap.xml"] = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map(({ path }) => `  <url><loc>${xml(at(path))}</loc></url>`).join("\n")}\n</urlset>\n`;
  discoveryFiles(site.discovery,files,pages.map(({path,screen})=>({path,title:screen.title})));
  return files;
}

/** Writes each page as HTML after the build, so it shows before any script runs. */
export function siteFiles(spec, catalog) {
  const { site = {} } = spec;
  const LATIN = new Intl.Locale(spec.format?.locale ?? "en-US").maximize().script === "Latn";
  const pages = pagesOf(spec).map((page) => clean({
    path: page.path, title: titleOf(spec, page), files: [`src/screens/${page.id}.tsx`, ...(isPublic(spec, page.screen) || page.screen.structure === "auth" ? [] : [`src/areas/${page.screen.area}.tsx`])],
    ...(isPublic(spec, page.screen) ? { description: page.screen.description, image: page.screen.image ?? site.image, markdown: `/${fileOf(page.path)}.md`, facts: facts(spec, page, catalog) } : {}),
  }));
  return {
    "src/pages.json": `${JSON.stringify({ name: spec.name, url: site.url, latin: LATIN, preloadFonts: spec.performance?.preloadFonts ?? true, preloadModules: spec.performance?.preloadModules ?? true, pages }, null, 2)}\n`,
    "src/prerender.tsx": 'import { StrictMode } from "react";\nimport { renderToString } from "react-dom/server";\nimport { App, load } from "@/App";\n\n/** Used by scripts/prerender.mjs, after the build. */\nexport const render = async (path: string) => renderToString(<StrictMode><App path={path} page={await load(path)} /></StrictMode>);\n',
    "scripts/prerender.mjs": PRERENDER,
  };
}

const PRERENDER = `// Writes every page as HTML, with what search engines, social networks and AI agents read.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const { render } = await import("../.ssr/prerender.js");
const { name, url, latin, preloadFonts, preloadModules, pages } = JSON.parse(readFileSync(join(root, "src/pages.json"), "utf8"));
const template = readFileSync(join(root, "dist/index.html"), "utf8");
const safe = (text) => String(text).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const at = (path) => (url ? new URL(path, url).href : path);

const manifest = JSON.parse(readFileSync(join(root, "dist/.vite/manifest.json"), "utf8"));
/** A file and everything it needs. Without this list, the browser finds each level only after reading the one before. */
function needs(key, found = new Set()) {
  const chunk = manifest[key];
  if (!chunk || found.has(chunk.file)) return found;
  found.add(chunk.file);
  chunk.imports?.forEach((name) => needs(name, found));
  return found;
}
const base = needs("index.html");
// The letters most pages start with. The other alphabets come when a text needs them.
const letters = latin && preloadFonts ? (manifest["index.html"].assets ?? []).filter((file) => /-latin-(wght|opsz|standard|full)-normal-/.test(file)) : [];

/** Screens of an app depend on who is there, so their HTML starts empty. */
async function write(file, page, path) {
  const meta = (key, name, content) => (content ? \`<meta \${key}="\${name}" content="\${safe(content)}" />\` : "");
  const head = [
    \`<title>\${safe(page.title)}</title>\`,
    meta("name", "description", page.description),
    ...(page.facts ? [
      url ? \`<link rel="canonical" href="\${safe(at(page.path))}" />\` : "",
      \`<link rel="alternate" type="text/markdown" href="\${safe(page.markdown)}" />\`,
      meta("property", "og:type", "website"), meta("property", "og:site_name", name), meta("property", "og:title", page.title), meta("property", "og:description", page.description),
      url ? meta("property", "og:url", at(page.path)) : "", page.image ? meta("property", "og:image", at(page.image)) : "",
      meta("name", "twitter:card", page.image ? "summary_large_image" : "summary"),
      \`<script type="application/ld+json">\${JSON.stringify({ "@context": "https://schema.org", "@graph": page.facts }).replace(/</g, "\\\\u003c")}</script>\`,
    ] : [meta("name", "robots", "noindex")]),
    ...letters.map((font) => \`<link rel="preload" as="font" type="font/woff2" crossorigin href="/\${font}" />\`),
    ...[...new Set((preloadModules ? page.files ?? [] : []).flatMap((key) => [...needs(key)]))].filter((name) => !base.has(name)).map((name) => \`<link rel="modulepreload" crossorigin href="/\${name}" />\`),
  ].filter(Boolean).join("\\n    ");
  const app = page.files && !page.facts;
  const body = app ? "" : await render(path);
  // Functions, because a text with $& would be read as a pattern.
  const text = template.replace(/<title>.*?<\\/title>/s, () => head).replace('<div id="root"></div>', (empty) => (app ? empty : \`<div id="root" data-path="\${safe(path)}">\${body}</div>\`));
  const target = join(root, "dist", file);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, text);
}

for (const page of pages) await write(page.path === "/" ? "index.html" : \`\${page.path.slice(1)}/index.html\`, page, page.path);
await write("404.html", { title: name }, "/404");
rmSync(join(root, ".ssr"), { recursive: true });
rmSync(join(root, "dist/.vite"), { recursive: true });
console.log(\`\${pages.length} pages written as HTML\`);
`;
