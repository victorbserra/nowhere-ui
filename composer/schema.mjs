import {options as discoveryOptions} from "./discovery.mjs";
import { settings as speedSettings } from "./performance.mjs";
import { placeable, withParts } from "./page.mjs";
import { COLORS, FONTS, LAYOUT, LOOKS } from "./validate.mjs";

/**
 * JSON Schema of nowhere.json, for editors and AI clients. It has every option.
 * Rules that look at more than one place, such as a field that must exist, are only in `validate`.
 */
export function schema(library, spec) {
  const catalog = withParts(spec, library);
  const text = { type: "string", minLength: 1 };
  const id = { type: "string", pattern: "^[a-z][a-z0-9]*(-[a-z0-9]+)*$" };
  const field = { ...text, description: "Name of a field of the data of this screen" };
  const choice = (...options) => ({ enum: options });
  const list = (items, minItems = 1, maxItems) => ({ type: "array", items, minItems, ...(maxItems ? { maxItems } : {}) });
  const object = (properties, required = [], more = {}) => ({ type: "object", properties, required, additionalProperties: false, ...more });
  const map = (values, names) => ({ type: "object", additionalProperties: values, ...(names ? { propertyNames: names } : {}) });
  const features = (item) => ({ type: "array", uniqueItems: true, items: { oneOf: Object.entries(catalog.items[item].features).map(([name, { purpose, conflicts }]) => ({ const: name, description: `${purpose}${conflicts ? `. Not with: ${Object.keys(conflicts).join(", ")}` : ""}` })) } });
  const block = (use, properties, required) => object({ use: { const: use }, ...properties }, ["use", ...required], { description: catalog.items[use].purpose });
  const formats = choice("number", "currency", "percent");
  const control = {
    label: text, help: text, required: { type: "boolean" },
    options: { ...list(text, 1, 50), uniqueItems: true, description: "Only for text. Shows a list to pick from" },
    input: { ...choice("email", "tel", "url", "long", "radio", "search"), description: "Only for text. long has more than one line. With options: radio shows all of them, search finds one by typing" },
  };
  const measure = { oneOf: [["sum", field], ["average", field], ["count", { const: true }]].map(([name, value]) => object({ label: text, format: formats, [name]: value }, ["label", name])) };

  const blocks = {
    "filter-bar": block("filter-bar", { period: { ...field, description: "A date field" }, choices: { ...list(field, 0), description: "Text fields" } }, []),
    "metric-row": block("metric-row", { metrics: list(measure, 1, 6) }, ["metrics"]),
    "chart-card": block("chart-card", { title: text, form: { ...choice(...Object.keys(catalog.items.chart.features)), description: "bar for a text group, column, line or area for a date group" }, group: field, measure }, ["title", "form", "group", "measure"]),
    "data-list": block("data-list", { title: text, columns: { ...list(field), uniqueItems: true }, features: features("table") }, ["title", "columns"]),
    "record-form": block("record-form", { title: { ...text, description: "What one record is called" }, fields: { ...list(field), uniqueItems: true, description: "Every required field must be here" } }, ["title", "fields"]),
    "import-data": block("import-data", { match: { ...field, description: "A row with the same value here changes the record instead of adding one" } }, []),
    "step-form": block("step-form", { steps: list(object({ title: text, fields: list(field) }, ["title", "fields"]), 2, 8) }, ["steps"]),
    "settings-group": block("settings-group", { title: text, description: text, fields: { ...map(object({ type: choice("text", "number", "date", "boolean"), value: { type: ["string", "number", "boolean"], description: "What it starts with" }, ...control }, ["type", "label"])), minProperties: 1 } }, ["title", "fields"]),
    "sign-in": block("sign-in", { title: text, description: text }, ["title"]),
    "sign-up": block("sign-up", { title: text, description: text, note: { ...text, description: "Said below the button, such as what the person accepts" } }, ["title"]),
    recover: block("recover", { title: text, description: text }, ["title"]),
    conversation: block("conversation", { greeting: text, suggestions: { ...list(text, 0, 4), uniqueItems: true }, endpoint: { type: "string", description: "Address of your AG-UI server, without a key. Without it, the answers are samples" }, features: features("message") }, ["greeting"]),
    "tool-result": block("tool-result", { title: text }, ["title"]),
  };
  const address = { type: "string", pattern: "^(https://|http://|mailto:|tel:|/(?!/)|#)", description: "/page, #id, https://..., mailto: or tel:" };
  const picture = { type: "string", pattern: "^(https://|/(?!/)|data:image/)" };
  const settings = blocks["settings-group"].properties.fields;
  const nodes = (min, max) => list({ $ref: "#/$defs/node" }, min, max);
  /** One prop of a part, as its entry in the catalog describes it. */
  const prop = (def) => {
    const { type, of, options, min, max, note } = def;
    const shape = {
      text: { ...(def.empty ? { type: "string" } : text), ...(def.pattern ? { pattern: def.pattern } : {}) }, number: { type: "number", ...(min !== undefined ? { minimum: min } : {}), ...(max !== undefined ? { maximum: max } : {}) },
      boolean: { type: "boolean" }, choice: { enum: options }, link: address, image: picture, icon: { $ref: "#/$defs/icon-name" }, date: { type: "string", pattern: "^\\d{4}-\\d{2}-\\d{2}$" }, anchor: { type: "string", pattern: "^[a-z][a-z0-9-]*$" }, file: id,
      endpoint: { type: "string" }, fields: settings, parts: type === "parts" ? nodes(1, max) : undefined,
      list: type === "list" ? list(of === "text" ? text : of === "number" ? { type: "number" } : of === "texts" ? { type: "array", items: { type: "string" } } : of === "cell" ? { type: ["string", "boolean"] } : shaped(of), min ?? 0, max) : undefined,
    }[type];
    return { ...shape, ...(note ? { description: note } : {}), ...(def.default !== undefined ? { default: def.default } : {}) };
  };
  const shaped = (props, first = {}) => object({ ...first, ...Object.fromEntries(Object.entries(props).map(([name, def]) => [name, prop(def)])) }, [...Object.keys(first), ...Object.keys(props).filter((name) => props[name].required)]);
  const free = Object.values(catalog.items).filter(placeable);
  const placed = Object.fromEntries(free.map((item) => {
    if (!item.reads) return [item.id, { ...shaped(item.props, { use: { const: item.id } }), description: item.purpose }];
    const { use, ...others } = blocks[item.id].properties;
    return [`${item.id}-of-data`, { ...blocks[item.id], properties: { use, data: { ...id, description: "Id of an entry of data" }, ...others }, required: [...blocks[item.id].required, "data"] }];
  }));
  const linkOf = object({ text, href: address }, ["text", "href"]);
  const structures = Object.values(catalog.items).filter(({ zones }) => zones);
  const screen = ({ id: structure, purpose, data, zones }) => object({
    title: text, description: text, structure: { const: structure },
    brief: object({ goal: text, access: text, actions: text, loading: text, empty: text, failure: text, acceptance: text }, [], { description: "Design notes for implementation and testing, never executed" }),
    path: { type: "string", pattern: "^/", description: "Only in a site. Default: / for the first page, then /id. In an area, the same after its path" }, menu: { oneOf: [text, { const: false }], description: "Only in a site. Another name in the menu, or false to leave it out" }, image: { ...picture, description: "Only in a site. Shown when someone shares the page" }, area: { ...id, description: "Only in a site: the id of an entry of areas. Without it, the page is in the main one" },
    icon: { $ref: "#/$defs/icon-name", description: "In the side navigation of an app. Each structure has one of its own" },
    ...(data ? { data: { ...id, description: "Id of an entry of data" } } : {}),
    zones: object(Object.fromEntries(Object.entries(zones).map(([zone, { accepts, min = 0, max }]) => [zone, accepts[0] === "*" ? nodes(min, max) : list(accepts.length === 1 ? { $ref: `#/$defs/${accepts[0]}` } : { oneOf: accepts.map((name) => ({ $ref: `#/$defs/${name}` })) }, min, max)])), Object.keys(zones).filter((zone) => zones[zone].min)),
  }, ["title", "structure", "zones", ...(data ? ["data"] : [])], { description: purpose });

  const color = { type: "string", pattern: "^#[0-9a-fA-F]{6}$" };
  const palette = object(Object.fromEntries(COLORS.map((name) => [name, color])), ["background", "foreground"], { description: "background and foreground are enough. The others come from them, readable" });

  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    title: "nowhere.json",
    ...object({
      $schema: { type: "string" },
      version: { const: 1 },
      kind: { ...choice("app", "site", "components"), description: "app: screens behind a navigation. site: public pages, each one ready as HTML. components: only copies parts into a project that already exists" },
      name: text,
      theme: object({ primary: { type: "string", pattern: "^#[0-9a-fA-F]{6}$" }, radius: { type: "integer", minimum: 0, maximum: 24 }, density: choice("comfortable", "compact"), mode: choice("system", "light", "dark"), look: { ...choice(...LOOKS), description: "soft: light shadows, the default. line: thin borders and no shadow. bold: thick borders and hard shadows" }, font: { ...choice(...FONTS), description: "modern: Inter. editorial: Fraunces and Inter. classic: Source Serif. technical: Space Grotesk and Inter. friendly: Manrope" }, colors: object({ light: palette, dark: palette }, [], { description: "The colors of the page. Without them, they come from primary" }) }),
      layout: object({ navigation: { ...choice(...LAYOUT.navigation), description: "Active, hover and focus treatment of navigation links" }, menu: { ...choice(...LAYOUT.menu), description: "In a site. top: name on the left, links on the right. centered: name in the middle. floating: a bar that stands out from the page. side: a column on the left. button: everything behind one button" }, footer: { ...choice(...LAYOUT.footer), description: "In a site. columns: groups of links. line: one line. centered: name and links in the middle. large: the name in big letters, on a dark surface" }, app: { ...choice(...LAYOUT.app), description: "In the screens of an app. side: a column with names. rail: a narrow column, with the name under each icon. top: tabs at the top. floating: a column that stands out from the page" } }),
      site: object({ discovery: object(discoveryOptions), url: { type: "string", pattern: "^https?://" }, description: { ...text, description: "One sentence, for search engines and AI agents" }, logo: picture, image: { ...picture, description: "Shown when someone shares a page" }, action: linkOf, footer: list(object({ title: text, links: list(linkOf) }, ["title", "links"]), 0), note: { ...text, description: "Last line of every page" }, themeToggle: { type: "boolean", description: "Lets visitors choose light or dark, at the end of the page" } }, [], { description: "Only for kind site" }),
      areas: { ...map(object({ title: text, frame: { ...choice("site", "app"), description: "site: public pages, with the menu of the site and one of its own. app: screens behind a side navigation, with any structure" }, path: { type: "string", pattern: "^/", description: "Where it starts. Default: /id" }, menu: { oneOf: [text, { const: false }], description: "Another name in the main menu, or false to leave it out" } }, ["title", "frame"]), id), description: "Only for kind site: parts of it with their own address and menu, like a shop or a customer portal. Screens say which one they are in, with area" },
      performance: object(speedSettings),
      format: object({ locale: { type: "string", description: "en-US, pt-BR..." }, currency: { type: "string", pattern: "^[A-Z]{3}$" } }),
      features: { ...features("app-shell"), description: "Extras of the whole app" },
      data: map(object({ file: { type: "string", pattern: "^[A-Za-z0-9][A-Za-z0-9_-]*\\.[cC][sS][vV]$", description: "Kept in public/data. Give file or url" }, url: { type: "string", description: "Address of your server that answers with a JSON list, without a key. With list-detail or a wizard, it also receives the changes" }, refresh: { type: "integer", minimum: 5, maximum: 86400, description: "Only with url: how many seconds an answer is good for" }, fields: { ...map(object({ type: choice("text", "number", "date"), format: { ...formats, description: "Only for number" }, ...control }, ["type"])), minProperties: 1 } }, ["fields"]), id),
      parts: { ...map(object({ purpose: text, avoid: text, words: list(text, 0), example: { type: "object" }, props: map(object({ type: choice("text", "number", "boolean", "choice", "link", "image", "icon", "date", "anchor", "parts", "list"), required: { type: "boolean" }, note: text, options: { type: "array" }, default: {}, min: { type: "number" }, max: { type: "number" }, of: { description: "For list: text, number, or the props of each item" } }, ["type"])) }, ["purpose"]), id), description: "Parts of this project. The code is in src/parts/<id>.tsx" },
      screens: map({ oneOf: structures.map(({ id: name }) => ({ $ref: `#/$defs/${name}` })) }, id),
      components: { type: "object", description: "Loose parts, with the features each one gets", additionalProperties: false, properties: Object.fromEntries(Object.values(library.items).map(({ id: name, purpose, features: own }) => [name, own ? { ...features(name), description: purpose } : { type: "array", maxItems: 0, description: purpose }])) },
    }, ["version", "name"]),
    $defs: {
      node: { type: "object", required: ["use"], oneOf: [...Object.keys(placed).map((name) => ({ $ref: `#/$defs/${name}` })), ...(spec ? [] : [{ type: "object", properties: { use: { type: "string", not: { enum: Object.keys(library.items) } } }, required: ["use"], description: "A part of the project, from parts" }])] },
      "icon-name": { enum: catalog.icons }, ...placed, ...blocks, ...Object.fromEntries(structures.map((item) => [item.id, screen(item)])) },
  };
}

/** The part of the schema about one block or structure. */
export const schemaOf = (id, catalog, spec) => schema(catalog, spec).$defs[id];
