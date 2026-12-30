import { attr, chartCard, dataList, fieldTypes, filterBar, formFields, importer, js, key, metricRow, pascal, reader } from "./code.mjs";

/** Everything about screens made of a free tree of parts, and about parts of your own. */

/** Parts that a spec can put anywhere. The others need code around them. */
export const placeable = (item) => Boolean(item.props || item.reads);
const isObject = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
const camel = (id) => { const name = pascal(id); return name[0].toLowerCase() + name.slice(1); };
const upper = (id) => id.toUpperCase().replace(/-/g, "_");

// --- Parts of your own -----------------------------------------------------

const own = (id, entry) => ({ id, level: "own", file: `parts/${id}.tsx`, export: pascal(id), ...entry, props: entry.props ?? {} });

/** The catalog, with the parts the project has. */
export function withParts(spec, catalog) {
  const parts = isObject(spec?.parts) ? Object.entries(spec.parts).filter(([, entry]) => isObject(entry)) : [];
  if (!parts.length) return catalog;
  return { ...catalog, items: { ...catalog.items, ...Object.fromEntries(parts.map(([id, entry]) => [id, own(id, entry)])) } };
}

function typeOf(def) {
  if (def.type === "number") return "number";
  if (def.type === "boolean") return "boolean";
  if (def.type === "choice") return def.options.map(js).join(" | ");
  if (def.type === "icon" || def.type === "parts") return "ReactNode";
  if (def.type === "list") return def.of === "text" ? "string[]" : def.of === "number" ? "number[]" : `{ ${Object.entries(def.of).map(([name, inner]) => `${key(name)}${inner.required ? "" : "?"}: ${typeOf(inner)}`).join("; ")} }[]`;
  return "string";
}

/** What the file of an own part, or of a code slot, has the first time. After that the file belongs to the person. */
export function starterOf(path, items) {
  const [folder, file] = path.split("/");
  const id = file.replace(/\.tsx$/, "");
  if (folder === "code") return `/** Your code. Nowhere UI made this file once, and will not touch it again. */\nexport function ${pascal(id)}Code() {\n  return <p className="text-muted-foreground">Write src/code/${id}.tsx</p>;\n}\n`;
  const { export: name, purpose, props } = items[id];
  const entries = Object.entries(props);
  const nodes = entries.filter(([, def]) => typeOf(def) === "ReactNode").map(([prop]) => prop);
  const texts = entries.filter(([, def]) => def.type === "text").map(([prop]) => prop);
  const taken = entries.filter(([prop]) => nodes.includes(prop) || texts.includes(prop)).map(([prop]) => prop);
  const doc = `/** ${purpose.replace(/\*\//g, "")} */\n`;
  if (!entries.length) return `${doc}export function ${name}() {\n  return <div className="panel rounded-lg p-5 text-foreground">Write src/parts/${id}.tsx</div>;\n}\n`;
  return `${nodes.length ? 'import type { ReactNode } from "react";\n\n' : ""}export interface ${name}Props {\n${entries.map(([prop, def]) => `${def.note ? `  /** ${def.note.replace(/\*\//g, "")} */\n` : ""}  ${prop}${def.required ? "" : "?"}: ${typeOf(def)};`).join("\n")}\n}\n\n${doc}export function ${name}(${taken.length ? `{ ${taken.join(", ")} }` : "_props"}: ${name}Props) {\n  return (\n    <div className="panel rounded-lg p-5 text-foreground">\n${taken.map((prop) => (nodes.includes(prop) ? `      {${prop}}` : `      <p>{${prop}}</p>`)).join("\n") || `      Write src/parts/${id}.tsx`}\n    </div>\n  );\n}\n`;
}

/** The rules of the library, for code it did not write. Only what a text can tell for sure. */
export function review(path, source, expected) {
  const notes = [];
  const say = (note) => notes.push(`${path}: ${note}`);
  if (!new RegExp(`export\\s+(?:default\\s+)?(?:const|function|class)\\s+${expected}\\b`).test(source)) say(`it must export ${expected}`);
  if (/(?:className|class)=[^>]*\[#[0-9a-f]{3,8}\]|(?:color|background)\w*:\s*["']#[0-9a-f]{3,8}/i.test(source)) say("a fixed color does not follow the theme or dark mode. Use bg-card, text-foreground, text-primary...");
  if (/<img\b(?![^>]*\balt=)[^>]*>/.test(source)) say("a picture has no alt");
  if (/<(?:div|span|li|p)\b[^>]*\bonClick=/.test(source)) say("a click on something that is not a button does not work with the keyboard. Use Button");
  if (/dangerouslySetInnerHTML/.test(source)) say("dangerouslySetInnerHTML runs any HTML it gets. Make sure it never comes from a person");
  return notes;
}

// --- Checking --------------------------------------------------------------

const LINK = /^(https:\/\/|http:\/\/|mailto:|tel:|\/(?!\/)|#)[^\s\\"<>]*$/i;
const TYPES = ["text", "number", "boolean", "choice", "link", "image", "icon", "date", "anchor", "parts", "list"];
const ANCHOR = /^[a-z][a-z0-9-]*$/;

/** Checks how the props of an own part are described. */
export function checkProps(props, path, { fail, object, text, oneOf }) {
  if (!isObject(props)) return void fail(path, "Must be an object");
  for (const [name, def] of Object.entries(props)) {
    const at = `${path}.${name}`;
    if (!/^[a-z][A-Za-z0-9]*$/.test(name) || ["key", "ref", "use"].includes(name)) fail(at, "This name cannot be used", "Use a name like title or buttonText");
    if (!object(def, at, ["type", "required", "note", "options", "default", "min", "max", "of"], ["type"]) || !oneOf(def.type, `${at}.type`, TYPES)) continue;
    if (def.note !== undefined) text(def.note, `${at}.note`);
    if (def.required !== undefined && typeof def.required !== "boolean") fail(`${at}.required`, "Must be true or false");
    for (const limit of ["min", "max"]) if (def[limit] !== undefined && !Number.isFinite(def[limit])) fail(`${at}.${limit}`, "Must be a number");
    if (def.type === "choice" && !(Array.isArray(def.options) && def.options.length && def.options.every((option) => ["string", "number"].includes(typeof option)))) fail(`${at}.options`, "Needs a list of texts or numbers");
    if (def.type === "list" && !["text", "number"].includes(def.of)) {
      if (isObject(def.of) && Object.keys(def.of).length) checkProps(def.of, `${at}.of`, { fail, object, text, oneOf });
      else fail(`${at}.of`, 'Must be "text", "number", or an object with the props of each item');
    }
  }
}

/** Checks a tree of parts. `tools` are the helpers of `validate`. */
export function checkContent(nodes, path, tools) {
  const { spec, catalog, fail, object, oneOf, text, list, reads, fields, suggest } = tools;
  const names = Object.keys(catalog.items).filter((id) => placeable(catalog.items[id]));
  const filters = new Set();
  const pages = spec.kind === "site" && isObject(spec.screens) ? Object.values(pathsOf(spec)) : undefined;

  const link = (value, at) => {
    if (typeof value !== "string" || !LINK.test(value)) return void fail(at, "Must be an address", '"/about", "#contact", "https://example.com", "mailto:hello@example.com" or "tel:+123"');
    const place = value.split(/[?#]/)[0];
    if (pages && value.startsWith("/") && !/\.[a-z0-9]+$/i.test(place) && !place.startsWith("/api/") && !pages.includes(place.length > 1 ? place.replace(/\/$/, "") : place)) fail(at, `There is no page at "${place}"`, suggest(place, pages));
    if (!pages && value.startsWith("#/") && isObject(spec.screens) && !Object.hasOwn(spec.screens, value.slice(2))) fail(at, `There is no screen "${value.slice(2)}"`, suggest(value.slice(2), Object.keys(spec.screens)));
  };

  function check(def, value, at, depth) {
    switch (def.type) {
      case "text":
        if (def.empty && value === "") return;
        if (text(value, at) && def.pattern && !new RegExp(def.pattern).test(value)) fail(at, "This does not look right", def.note);
        return;
      case "number":
        if (!Number.isFinite(value)) fail(at, "Must be a number");
        else if (value < (def.min ?? -Infinity) || value > (def.max ?? Infinity)) fail(at, `Must be ${def.min !== undefined ? `at least ${def.min}` : ""}${def.min !== undefined && def.max !== undefined ? " and " : ""}${def.max !== undefined ? `at most ${def.max}` : ""}`);
        return;
      case "boolean": if (typeof value !== "boolean") fail(at, "Must be true or false"); return;
      case "choice": oneOf(value, at, def.options); return;
      case "link": link(value, at); return;
      case "image": if (typeof value !== "string" || !/^(https:\/\/|\/(?!\/)|data:image\/(png|jpeg|webp|avif);base64,)[^\s\\"<>]+$/.test(value)) fail(at, "Must be the address of a picture", '"/team.jpg", in the public folder, or "https://..."'); return;
      case "icon": oneOf(value, at, catalog.icons); return;
      case "date": if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(value))) fail(at, "Must be a day like 2026-01-31"); return;
      case "anchor": if (typeof value !== "string" || !ANCHOR.test(value)) fail(at, "Use lowercase letters, numbers and hyphens"); return;
      case "file": if (typeof value !== "string" || !/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(value)) fail(at, "Use lowercase letters, numbers and hyphens"); return;
      case "endpoint": if (typeof value !== "string" || !/^(\/(?!\/)|https:\/\/|http:\/\/localhost[:/])[^\s?#@\\]*$/.test(value)) fail(at, "Must be an address of your server, without ? or a key", '"/api/contact"'); return;
      case "fields": fields(value, at); return;
      case "parts": walk(value, at, depth + 1, def); return;
      case "list":
        if (!list(value, at)) return;
        if (value.length < (def.min ?? 0) || value.length > (def.max ?? Infinity)) fail(at, `Use from ${def.min ?? 0} to ${def.max}`);
        value.forEach((item, i) => {
          const place = `${at}[${i}]`;
          if (def.of === "text") text(item, place);
          else if (def.of === "number") { if (!Number.isFinite(item)) fail(place, "Must be a number"); }
          else if (def.of === "texts") { if (list(item, place)) item.forEach((cell, j) => { if (typeof cell !== "string") fail(`${place}[${j}]`, "Must be a text"); }); }
          else if (def.of === "cell") { if (!["string", "boolean"].includes(typeof item)) fail(place, "Must be a text, true or false"); }
          else if (object(item, place, Object.keys(def.of), Object.keys(def.of).filter((name) => def.of[name].required))) for (const [name, inner] of Object.entries(def.of)) if (item[name] !== undefined) check(inner, item[name], `${place}.${name}`, depth);
        });
        // The first text of an item is its name, and two equal names would mix them up.
        if (isObject(def.of) || def.of === "text") {
          const [first] = isObject(def.of) ? Object.keys(def.of).filter((name) => def.of[name].required && ["text", "link"].includes(def.of[name].type)) : [];
          const seen = value.map((item) => (def.of === "text" ? item : first && item?.[first]));
          seen.forEach((name, i) => { if (typeof name === "string" && seen.indexOf(name) !== i) fail(`${at}[${i}]${first ? `.${first}` : ""}`, `"${name}" is repeated`); });
        }
    }
  }

  function walk(value, at, depth, { max, min = 1 } = {}) {
    if (!list(value, at)) return;
    if (depth > 12) return void fail(at, "Too deep", "Use fewer parts inside parts");
    if (value.length < min) fail(at, `Needs at least ${min}`);
    if (max && value.length > max) fail(at, `Fits at most ${max}`, max === 1 ? "Put them in a stack or a row" : undefined);
    value.forEach((node, i) => {
      const place = `${at}[${i}]`;
      if (!isObject(node)) return void fail(place, 'Must be an object with "use"', '{ "use": "text", "text": "Hello" }');
      if (typeof node.use === "string" && Object.hasOwn(catalog.items, node.use) && !names.includes(node.use)) return void fail(`${place}.use`, `"${node.use}" needs code around it, so it cannot be placed here`, '{ "use": "code", "name": "my-idea" } gives you a file where you can use it');
      if (!oneOf(node.use, `${place}.use`, names)) return;
      const item = catalog.items[node.use];
      if (item.reads) {
        const { data, ...block } = node;
        if (data === undefined) return void fail(`${place}.data`, "Required", "Say which data it shows");
        reads(data, `${place}.data`, block, place);
        if (node.use === "filter-bar") { if (filters.has(data)) fail(place, `"${data}" already has a filter-bar on this page`); filters.add(data); }
        if (node.use === "data-list" && Array.isArray(node.features) && node.features.includes("drag")) fail(`${place}.features`, "drag keeps an order, which needs a dashboard or a list-detail", "Remove it");
        return;
      }
      const { use, ...given } = node;
      const props = Object.entries(item.props);
      if (!object(given, place, Object.keys(item.props), props.filter(([, def]) => def.required).map(([name]) => name))) return;
      for (const [name, def] of props) if (given[name] !== undefined) check(def, given[name], `${place}.${name}`, depth);
      if (given.trigger || use === "tooltip") {
        const [name, inner] = use === "tooltip" ? ["children", given.children] : ["trigger", given.trigger];
        const accepted = use === "hover-card" ? ["link"] : use === "tooltip" ? ["button", "link"] : ["button"];
        if (Array.isArray(inner) && inner[0]?.use !== undefined && !accepted.includes(inner[0].use)) fail(`${place}.${name}[0].use`, `Must be a ${accepted.join(" or a ")}`);
      }
    });
  }
  walk(nodes, path, 0, { min: 0 });
}

/** The area a screen is in, when it is not in the main one. */
export const areaOf = (spec, screen) => (isObject(spec.areas) && typeof screen.area === "string" && Object.hasOwn(spec.areas, screen.area) && isObject(spec.areas[screen.area]) ? spec.areas[screen.area] : undefined);
export const rootOf = (id, area) => area.path ?? `/${id}`;
/** Pages anyone can read, ready as HTML. The other ones are screens of an app. */
export const isPublic = (spec, screen) => spec.kind === "site" && areaOf(spec, screen)?.frame !== "app";

/** Address of each page of a site. The first page of an area is where it starts. */
export function pathsOf(spec) {
  const started = new Set();
  return Object.fromEntries(Object.entries(isObject(spec.screens) ? spec.screens : {}).filter(([, screen]) => isObject(screen)).map(([id, screen]) => {
    const area = areaOf(spec, screen);
    const root = area ? rootOf(screen.area, area) : "";
    const first = !started.has(root);
    started.add(root);
    return [id, screen.path ?? (first ? root || "/" : `${root}/${id}`)];
  }));
}

/** The page at "/". */
export const homeOf = (spec) => Object.entries(spec.kind === "site" ? pathsOf(spec) : {}).find(([, path]) => path === "/")?.[0];

/** What to write in a link to a screen. */
export const hrefOf = (spec, id) => (spec.kind === "site" ? pathsOf(spec)[id] : `#/${id}`);

// --- Walking ---------------------------------------------------------------

/** Every part of a tree, with the parts that hold it. */
export function* each(nodes, catalog, parents = []) {
  for (const node of nodes ?? []) {
    yield { node, parents };
    const inside = [...parents, node];
    const visit = function* (def, value) {
      if (value === undefined) return;
      if (def.type === "parts") yield* each(value, catalog, inside);
      else if (def.type === "list" && isObject(def.of)) for (const item of value) for (const [name, inner] of Object.entries(def.of)) yield* visit(inner, item[name]);
    };
    for (const [name, def] of Object.entries(catalog.items[node.use].props ?? {})) yield* visit(def, node[name]);
  }
}

/** What is allowed, but a careful designer would change. */
export function advice(spec, catalog) {
  const notes = [];
  for (const [id, screen] of Object.entries(spec.screens ?? {})) {
    if (screen.structure !== "page") continue;
    const all = [...each(screen.zones.content, catalog)];
    const say = (note) => notes.push(`screens.${id}: ${note}`);
    const count = (test) => all.filter(({ node }) => test(node)).length;
    const titles = count((node) => ["hero", "page-header", "product-detail"].includes(node.use) || (node.use === "heading" && node.level === 1));
    if (titles > 1) say("it has more than one main title. Keep one hero, page-header, product-detail or heading of level 1");
    if (!titles) say("it has no main title. Start with a hero, a page-header or a heading of level 1");
    if (all.some(({ node, parents }) => node.use === "button" && !node.href && !["dialog", "menu", "drawer", "popover", "tooltip"].includes(parents.at(-1)?.use))) say("a button goes nowhere. Give it an href, or put it in the trigger of a drawer or a menu");
    const holders = all.filter(({ node }) => node.use === "button" && node.tone === "primary").map(({ parents }) => parents.at(-1));
    if (new Set(holders).size < holders.length) say("two primary buttons side by side compete. Leave one");
    const anchors = new Set(all.map(({ node }) => node.id).filter(Boolean));
    for (const { node } of all) for (const value of [node.href]) if (/^#[a-z]/.test(value ?? "") && !anchors.has(value.slice(1))) say(`the link "${value}" points to an id that this screen does not have`);
    if (all.some(({ node, parents }) => node.use === "cell" && parents.at(-1)?.use !== "grid")) say("a cell only works directly inside a grid");
    if (all.some(({ node, parents }) => ["section", "hero"].includes(node.use) && parents.length)) say("a section inside another part loses its full width. Put it directly on the page");
    if (count((node) => node.use === "marquee") > 1) say("more than one thing moves. Keep one");
    if (isPublic(spec, screen) && !screen.description) say("it has no description. Search engines and AI agents show it");
  }
  if (spec.kind === "site" && !spec.site?.url) notes.push("site.url is missing, so there is no sitemap and no address for shared links. Set it when you know the domain");
  return notes;
}

// --- Writing ---------------------------------------------------------------

/** The code of a screen made of a free tree. */
export function pageScreen(id, screen, spec, catalog) {
  const tools = importer(catalog);
  const { imports, use, data } = tools;
  const top = [];
  const body = [];
  const locale = new Set();
  const nodes = screen.zones.content;
  const all = [...each(nodes, catalog)].map(({ node }) => node);

  // One reading of each data, shared by every part that shows it.
  const sources = {};
  for (const dataId of new Set(all.map((node) => node.data).filter(Boolean))) {
    const { fields } = spec.data[dataId];
    const uses = all.filter((node) => node.data === dataId);
    const filter = uses.find((node) => node.use === "filter-bar");
    const has = (name) => uses.some((node) => node.use === name);
    const shows = uses.some((node) => node.use !== "filter-bar");
    const name = camel(dataId);
    const compare = Boolean(filter?.period && has("metric-row"));
    const vars = sources[dataId] = { fields, label: (field) => fields[field].label ?? field, state: `${name}Data.state`, all: `${name}All`, rows: filter ? `${name}Rows` : `${name}All`, before: compare ? `${name}Before` : undefined, loading: `${name}Data.state.status === "loading"`, value: `${name}Filters`, set: `set${pascal(dataId)}Filters`, tables: 0 };
    data("type FieldType", "type DataRow");
    use("alert"); use("button");
    locale.add("t");
    if (!top.length) top.push("const NO_ROWS: DataRow[] = [];");
    top.push(fieldTypes(fields, `${upper(dataId)}_FIELDS`));
    body.push(`  const ${name}Data = ${reader(dataId, spec, tools, `${upper(dataId)}_FIELDS`)};`, `  const ${vars.all} = ${vars.state}.status === "ready" ? ${vars.state}.rows : NO_ROWS;`);
    if (filter) {
      imports.add("react", "useState");
      use("filter-bar", "type FilterValues", ...(shows ? ["filterRows"] : []));
      body.push(`  const [${vars.value}, ${vars.set}] = useState<FilterValues>({ period: {}, choices: {} });`);
      const by = filter.period ? `, ${js(filter.period)}` : "";
      if (shows) { imports.add("react", "useMemo"); body.push(`  const ${vars.rows} = useMemo(() => filterRows(${vars.all}, ${vars.value}${by}), [${vars.all}, ${vars.value}]);`); }
      if (compare) { imports.add("@/ui/period/period", "previousPeriod"); body.push(`  const ${vars.before} = useMemo(() => {`, `    const previous = previousPeriod(${vars.value}.period);`, `    return previous && filterRows(${vars.all}, { ...${vars.value}, period: previous }${by});`, `  }, [${vars.all}, ${vars.value}]);`); }
    }
  }
  const troubles = Object.values(sources).map(({ state }) => `      {${state}.status === "error" && <Alert tone="danger" title={t("errorTitle")} action={<Button size="sm" onClick={${state.replace(/\.state$/, "")}.retry}>{t("retry")}</Button>}>{${state}.message}</Alert>}\n      {${state}.status === "ready" && ${state}.invalid > 0 && <Alert tone="warning" title={t("invalidValues", { n: ${state}.invalid })} />}`);

  let forms = 0;
  const pad = (depth) => "  ".repeat(depth);
  const words = (value) => (/^[^{}<>&"'\\\n\r]+$/.test(value) && value.trim() === value ? value : `{${js(value)}}`);

  /** The value of a prop, as JavaScript. */
  function literal(def, value, depth) {
    if (def.type === "icon") { const name = `${pascal(value)}Icon`; imports.add("@/lib/icons", name); return `<${name} />`; }
    if (def.type === "parts") return several(value, depth);
    if (def.type === "fields") { const name = `FORM_${++forms}`; top.push(formFields(name, Object.entries(value), tools)); return name; }
    if (def.type === "list" && isObject(def.of)) return `[\n${value.map((item) => `${pad(depth + 1)}{ ${Object.entries(def.of).filter(([name]) => item[name] !== undefined).map(([name, inner]) => `${key(name)}: ${literal(inner, item[name], depth + 1)}`).join(", ")} },`).join("\n")}\n${pad(depth)}]`;
    return js(value);
  }
  function several(list, depth) {
    if (list.length === 1) return write(list[0], depth);
    return `<>\n${list.map((node) => pad(depth + 1) + write(node, depth + 1)).join("\n")}\n${pad(depth)}</>`;
  }
  const same = (def, value) => def.default !== undefined ? def.default === value : def.type === "boolean" && value === false;

  function write(node, depth) {
    const item = catalog.items[node.use];
    if (item.reads) {
      const source = sources[node.data];
      const indent = (text) => text.replace(/\n {8}/g, `\n${pad(depth)}`);
      if (node.use === "filter-bar") return filterBar(node, source.label, tools, source);
      if (node.use === "metric-row") return indent(metricRow(node, tools, source));
      if (node.use === "chart-card") { if (source.fields[node.group].type === "date") locale.add("formatDate"); return chartCard(node, source.fields, tools, source); }
      const { constants, element } = dataList(node, source.fields, source.label, tools, [], { ...source, prefix: `${upper(node.data)}_${++source.tables}_` });
      top.push(...constants);
      return indent(element);
    }
    const tag = use(node.use);
    if (node.use === "code") {
      const name = `${pascal(node.name)}Code`;
      imports.add(`@/code/${node.name}`, name);
      return `<Code name=${js(node.name)}><${name} /></Code>`;
    }
    const props = [];
    let children, wrap, before = "", after = "";
    for (const [name, def] of Object.entries(item.props)) {
      const value = node[name];
      if (value === undefined || same(def, value)) continue;
      if (def.as === "children") children = words(value);
      else if (def.as === "link") { props.push("asChild"); wrap = value; }
      else if (def.as === "before") before = literal(def, value, depth);
      else if (def.as === "after") after = literal(def, value, depth);
      else if (def.type === "parts" && name === "children") children = `\n${value.map((child) => pad(depth + 1) + write(child, depth + 1)).join("\n")}\n${pad(depth)}`;
      else if (value === true) props.push(name);
      else if (typeof value === "string" && !["icon", "fields"].includes(def.type)) props.push(attr(name, value));
      else props.push(`${name}={${literal(def, value, depth)}}`);
    }
    children = `${before}${children ?? ""}${after}`;
    if (wrap !== undefined) children = `<a ${attr("href", wrap)}>${children}</a>`;
    const open = `<${tag}${props.map((prop) => ` ${prop}`).join("")}`;
    const element = children ? `${open}>${children}</${tag}>` : `${open} />`;
    return item.wrap ? `<${item.wrap}>${element}</${item.wrap}>` : element;
  }

  const site = isPublic(spec, screen);
  if (!site) use("page");
  const tag = site ? "" : "Page";
  const content = nodes.map((node) => `      ${write(node, 3)}`);
  if (locale.size) { imports.add("@/lib/locale", "useLocale"); body.unshift(`  const { ${[...locale].join(", ")} } = useLocale();`); }
  return `${imports.write()}\n\n${top.length ? `${top.join("\n")}\n\n` : ""}export function ${pascal(id)}Screen() {\n${body.length ? `${body.join("\n")}\n\n` : ""}  return (\n    <${tag}>\n${[...troubles, ...content].join("\n")}\n    </${tag}>\n  );\n}\n`;
}

// --- Taking a ready screen apart -------------------------------------------

/** Turns a dashboard into the same screen made of loose parts, which can then be moved, removed or mixed with any other. */
export function takeApart(spec, id) {
  const screen = spec.screens?.[id];
  if (!screen) throw new Error(`There is no screen "${id}"`);
  if (screen.structure === "page") throw new Error(`"${id}" is already made of loose parts`);
  if (screen.structure !== "dashboard") throw new Error(`"${id}" is a ${screen.structure}. Its parts share what the person is doing, so only a dashboard can be taken apart. To change more than the spec allows, edit src/screens/${id}.tsx: it is yours and will be kept.`);
  const { filters = [], metrics = [], charts = [], table = [] } = screen.zones;
  const data = (block) => ({ use: block.use, data: screen.data, ...block });
  const content = [
    { use: "page-header", title: screen.title, ...(screen.description ? { description: screen.description } : {}) },
    ...filters.map(data), ...metrics.map(data),
    ...(charts.length ? [charts.length === 1 ? data(charts[0]) : { use: "grid", columns: 2, children: charts.map(data) }] : []),
    ...table.map((block) => ({ ...data(block), ...(block.features ? { features: block.features.filter((name) => name !== "drag") } : {}) })),
  ];
  const { data: _, zones: _zones, ...rest } = screen;
  return { ...spec, screens: { ...spec.screens, [id]: { ...rest, structure: "page", zones: { content } } } };
}
