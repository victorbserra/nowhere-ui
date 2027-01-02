import {discoveryProblems} from "./discovery.mjs";
import { settings } from "./performance.mjs";
import { contrast, surfaces } from "./color.mjs";
import { checkContent, checkProps, isPublic, areaOf, pathsOf, rootOf, withParts } from "./page.mjs";

/** @typedef {{ path: string, message: string, fix?: string }} Problem */

const ID = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;
const FIELD = /^(?!__)[\p{L}_][\p{L}\p{N}_ -]*$/u;
/** Where a page or an area is. */
const PATH = /^\/([a-z0-9-]+(\/[a-z0-9-]+)*)?$/;
const INPUTS = ["email", "tel", "url", "long", "radio", "search"];
/** With options, these show all of them, or find one by typing. */
const PICKERS = ["radio", "search"];
export const FONTS = ["system", "modern", "editorial", "classic", "technical", "friendly"];
export const LOOKS = ["soft", "line", "bold"];
/** Where the menu goes and how the page ends. `app` is for the screens behind a sign-in. */
export const LAYOUT = { navigation: ["plain", "underline", "pill", "lift", "glow"], menu: ["top", "centered", "floating", "side", "button"], footer: ["columns", "line", "centered", "large"], app: ["side", "rail", "top", "floating"] };
export const COLORS = ["background", "foreground", "card", "subtle", "muted", "border"];
const HEX = /^#[0-9a-f]{6}$/i;
const GLOBALS = new Set(["Array", "Boolean", "Date", "Error", "Function", "JSON", "Map", "Math", "Number", "Object", "Page", "Promise", "Proxy", "Record", "Set", "String", "Symbol"]);
const RESERVED = new Set(["rowId", "constructor", "prototype"]);
const isObject = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
const own = (object, key) => isObject(object) && Object.hasOwn(object, key);

function distance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}

export function suggest(value, options) {
  const [best] = options.map((option) => [option, distance(String(value), option)]).sort((a, b) => a[1] - b[1]);
  return `${best && best[1] <= 2 ? `Did you mean "${best[0]}"? ` : ""}Use one of: ${options.join(", ") || "(none)"}`;
}

const pascal = (id) => id.split("-").map((part) => part[0].toUpperCase() + part.slice(1)).join("");
export const slug = (name) => name.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "app";

/** Checks a spec against the catalog. Returns every problem at once, each with a way to fix it. */
export function validate(spec, library) {
  const catalog = withParts(spec, library);
  /** @type {Problem[]} */
  const problems = [];
  const fail = (path, message, fix) => { problems.push({ path, message, ...(fix ? { fix } : {}) }); return false; };
  const object = (value, path, allowed, required = []) => {
    if (!isObject(value)) return fail(path, "Must be an object");
    for (const key of Object.keys(value)) if (allowed && !allowed.includes(key)) fail(`${path}.${key}`, "Unknown property", suggest(key, allowed));
    for (const key of required) if (!own(value, key)) fail(`${path}.${key}`, "Required");
    return true;
  };
  const oneOf = (value, path, options) => options.includes(value) || fail(path, `"${value}" does not exist here`, suggest(value, options));
  const text = (value, path) => (typeof value === "string" && value.trim() !== "") || fail(path, "Must be a text that is not empty");
  const list = (value, path) => Array.isArray(value) || fail(path, "Must be a list");
  const map = (value, path, each) => {
    if (value === undefined) return;
    if (!isObject(value)) return void fail(path, "Must be an object");
    for (const [key, item] of Object.entries(value)) each(key, item, `${path}.${key}`);
  };

  if (!object(spec, "spec", ["$schema", "version", "kind", "name", "site", "areas", "theme", "layout", "performance", "format", "features", "data", "parts", "screens", "components"], ["version", "name"])) return problems;
  if (own(spec, "version") && spec.version !== 1) fail("spec.version", "Must be 1");
  if (own(spec, "name")) text(spec.name, "spec.name");
  if (own(spec, "kind")) oneOf(spec.kind, "spec.kind", ["app", "site", "components"]);
  const isSite = spec.kind === "site";

  if (own(spec, "theme") && object(spec.theme, "spec.theme", ["primary", "radius", "density", "mode", "font", "look", "colors"])) {
    const { primary, radius, density, mode, font, look, colors } = spec.theme;
    if (colors !== undefined && object(colors, "spec.theme.colors", ["light", "dark"])) for (const [side, given] of Object.entries(colors)) {
      const at = `spec.theme.colors.${side}`;
      if (!["light", "dark"].includes(side) || !object(given, at, COLORS, ["background", "foreground"])) continue;
      const wrong = Object.entries(given).filter(([name, value]) => COLORS.includes(name) && !(typeof value === "string" && HEX.test(value)));
      for (const [name] of wrong) fail(`${at}.${name}`, "Must be a color like #1F6C9F");
      if (wrong.length || !given.background || !given.foreground) continue;
      // Asked here, because nobody checks a palette they pasted.
      const { background, foreground, card, muted } = surfaces(given, { repair: false });
      for (const [name, text, goal] of [["foreground", foreground, 7], ["muted", muted, 4.5]]) for (const under of [background, card]) {
        const found = contrast(text, under);
        if (found < goal) { fail(`${at}.${name}`, `${text} is hard to read over ${under}: the contrast is ${found.toFixed(1)}`, `Aim for ${goal} or more`); break; }
      }
    }
    if (font !== undefined) oneOf(font, "spec.theme.font", FONTS);
    if (primary !== undefined && !(typeof primary === "string" && /^#[0-9a-f]{6}$/i.test(primary))) fail("spec.theme.primary", "Must be a color like #1F6C9F");
    if (radius !== undefined && !(Number.isInteger(radius) && radius >= 0 && radius <= 24)) fail("spec.theme.radius", "Must be a whole number from 0 to 24");
    if (density !== undefined) oneOf(density, "spec.theme.density", ["comfortable", "compact"]);
    if (look !== undefined) oneOf(look, "spec.theme.look", LOOKS);
    if (mode !== undefined) oneOf(mode, "spec.theme.mode", ["system", "light", "dark"]);
  }
  if (own(spec, "layout") && object(spec.layout, "spec.layout", Object.keys(LAYOUT))) for (const [name, options] of Object.entries(LAYOUT)) if (spec.layout[name] !== undefined) oneOf(spec.layout[name], `spec.layout.${name}`, options);
  if (own(spec, "performance") && object(spec.performance, "spec.performance", Object.keys(settings))) {
    for (const [key, rule] of Object.entries(settings)) {
      if (!own(spec.performance, key)) continue;
      const value = spec.performance[key];
      if (rule.type === "boolean" ? typeof value !== "boolean" : !Number.isInteger(value) || value < rule.minimum || value > rule.maximum)
        fail("spec.performance." + key, rule.type === "boolean" ? "Expected true or false" : "Expected an integer between " + rule.minimum + " and " + rule.maximum);
    }
  }
  if (own(spec, "format") && object(spec.format, "spec.format", ["locale", "currency"])) {
    const { locale, currency } = spec.format;
    try { if (locale !== undefined && typeof locale !== "string") throw locale; new Intl.NumberFormat(locale); } catch { fail("spec.format.locale", "Must be a language tag like en-US or pt-BR"); }
    if (currency !== undefined && !(typeof currency === "string" && /^[A-Z]{3}$/.test(currency))) fail("spec.format.currency", "Must be a currency code like USD or BRL");
  }

  const FORM = ["required", "help", "options", "input"];
  const formField = (field, path) => {
    if (field.label !== undefined) text(field.label, `${path}.label`);
    if (field.help !== undefined) text(field.help, `${path}.help`);
    if (field.required !== undefined && typeof field.required !== "boolean") fail(`${path}.required`, "Must be true or false");
    if (field.input !== undefined) oneOf(field.input, `${path}.input`, INPUTS);
    if (field.options !== undefined && list(field.options, `${path}.options`)) {
      if (!field.options.length || field.options.length > 50) fail(`${path}.options`, "Use from 1 to 50 options");
      field.options.forEach((option, i) => { if (text(option, `${path}.options[${i}]`) && (option !== option.trim() || field.options.indexOf(option) !== i)) fail(`${path}.options[${i}]`, `"${option}" is repeated or has spaces around it`); });
      if (field.input !== undefined && !PICKERS.includes(field.input)) fail(`${path}.input`, "A field with options is picked, not typed", 'Use "radio", "search", or remove it');
    } else if (PICKERS.includes(field.input)) fail(`${path}.input`, `"${field.input}" needs options`);
    if (field.type !== "text") for (const key of ["options", "input"]) if (field[key] !== undefined) fail(`${path}.${key}`, `Only text fields have ${key}`);
  };

  const files = new Set();
  map(spec.data, "spec.data", (id, source, path) => {
    if (!ID.test(id)) fail(path, "Ids use lowercase letters, numbers and hyphens");
    if (!object(source, path, ["file", "url", "refresh", "fields"], ["fields"])) return;
    if (own(source, "file") === own(source, "url")) fail(path, "Needs exactly one of: file, url", '{ "file": "sales.csv" } or { "url": "/api/sales" }');
    if (own(source, "url")) {
      // Anyone can read the address in the page, so it must not carry a key.
      if (typeof source.url !== "string" || !/^(\/(?!\/)|https:\/\/|http:\/\/localhost[:/])[^\s?#@\\]*$/.test(source.url)) fail(`${path}.url`, "Must be an address of your server, without ? or a key", '"/api/sales" or "https://example.com/sales"');
      for (const [screenId, screen] of Object.entries(isObject(spec.screens) ? spec.screens : {})) if (["list-detail", "wizard"].includes(screen?.structure) && screen.data === id) {
        if (screen.zones?.task?.[0]?.use === "import-data") fail(`spec.screens.${screenId}.data`, `"${id}" comes from a server, and importing would send one request for each record`, "Import on your server, or use a file");
        if (screen.zones?.list?.[0]?.features?.includes?.("drag")) fail(`spec.screens.${screenId}.zones.list[0].features`, `"${id}" comes from a server, which has nowhere to keep the order`, "Remove drag, and sort by a field");
        if (isObject(source.fields) && own(source.fields, "id")) fail(`${path}.fields.id`, "The server gives the id of each record, so nobody fills it in", "Remove it. The list still uses it");
      }
    }
    if (source.refresh !== undefined && (!own(source, "url") || !(Number.isInteger(source.refresh) && source.refresh >= 5 && source.refresh <= 86400))) fail(`${path}.refresh`, "Seconds from 5 to 86400, only with url");
    if (own(source, "file")) {
      if (typeof source.file !== "string" || !/^[a-z0-9][a-z0-9_-]*\.csv$/i.test(source.file)) fail(`${path}.file`, "Must be a CSV file name like sales.csv, without folders");
      else if (files.has(source.file.toLowerCase())) fail(`${path}.file`, "Another data source already uses this file");
      else files.add(source.file.toLowerCase());
    }
    map(source.fields, `${path}.fields`, (name, field, fieldPath) => {
      if (!FIELD.test(name) || RESERVED.has(name)) fail(fieldPath, "This field name cannot be used", "Start with a letter. Use letters, numbers, spaces, _ or -");
      if (!object(field, fieldPath, ["type", "label", "format", ...FORM], ["type"])) return;
      if (own(field, "type")) oneOf(field.type, `${fieldPath}.type`, ["text", "number", "date"]);
      formField(field, fieldPath);
      if (field.format !== undefined && (field.type === "number" ? oneOf(field.format, `${fieldPath}.format`, ["number", "currency", "percent"]) : true) && field.type !== "number") fail(`${fieldPath}.format`, "Only number fields have a format");
    });
    if (isObject(source.fields) && !Object.keys(source.fields).length) fail(`${path}.fields`, "Needs at least one field");
  });

  const features = (chosen, id, path) => {
    if (!list(chosen, path)) return;
    const available = catalog.items[id].features ?? {};
    chosen.forEach((feature, index) => {
      if (!own(available, feature)) return void fail(`${path}[${index}]`, `"${feature}" is not a feature of ${id}`, suggest(feature, Object.keys(available)));
      if (chosen.indexOf(feature) !== index) fail(`${path}[${index}]`, `"${feature}" is repeated`);
      for (const [other, reason] of Object.entries(available[feature].conflicts ?? {})) if (chosen.indexOf(other) > index) fail(path, `"${feature}" and "${other}" cannot be used together: ${reason}`, "Remove one of them");
    });
  };
  if (spec.features !== undefined) features(spec.features, "app-shell", "spec.features");
  map(spec.components, "spec.components", (id, chosen, path) => {
    if (!own(library.items, id)) return void fail(path, `"${id}" does not exist`, suggest(id, Object.keys(library.items)));
    features(chosen, id, path);
  });

  function unique(values, at) {
    values.forEach((value, i) => { if (value !== undefined && values.indexOf(value) !== i) fail(`${at}[${i}]`, `"${value}" is repeated`); });
  }

  /** The checks of each block, for the fields of one data. */
  function blocksFor(source, dataId) {
    const names = (type) => Object.keys(source.fields).filter((name) => !type || source.fields[name]?.type === type);
    const field = (name, fieldPath, type) => names(type).includes(name) || fail(fieldPath, own(source.fields, name) ? `"${name}" is not a ${type} field` : `"${name}" is not a field of ${dataId}`, suggest(name, names(type)));
    const measure = (value, measurePath) => {
      if (!object(value, measurePath, ["label", "sum", "average", "count", "format"], ["label"])) return;
      if (own(value, "label")) text(value.label, `${measurePath}.label`);
      if (value.format !== undefined) oneOf(value.format, `${measurePath}.format`, ["number", "currency", "percent"]);
      const chosen = ["sum", "average", "count"].filter((key) => own(value, key));
      if (chosen.length !== 1) return void fail(measurePath, "Needs exactly one of: sum, average, count", '{ "label": "Orders", "count": true }');
      if (chosen[0] === "count") value.count === true || fail(`${measurePath}.count`, "Must be true");
      else field(value[chosen[0]], `${measurePath}.${chosen[0]}`, "number");
    };
    const blocks = {
      "filter-bar": (block, at) => {
        object(block, at, ["use", "period", "choices"]);
        if (block.period !== undefined) field(block.period, `${at}.period`, "date");
        if (block.choices !== undefined && list(block.choices, `${at}.choices`)) block.choices.forEach((name, i) => { field(name, `${at}.choices[${i}]`, "text"); if (block.choices.indexOf(name) !== i) fail(`${at}.choices[${i}]`, `"${name}" is repeated`); });
        if (block.period === undefined && !block.choices?.length) fail(at, "Needs a period or at least one choice");
      },
      "metric-row": (block, at) => {
        if (!object(block, at, ["use", "metrics"], ["metrics"]) || !own(block, "metrics") || !list(block.metrics, `${at}.metrics`)) return;
        if (block.metrics.length < 1 || block.metrics.length > 6) fail(`${at}.metrics`, "Use from 1 to 6 metrics");
        block.metrics.forEach((item, i) => measure(item, `${at}.metrics[${i}]`));
        unique(block.metrics.map((item) => item?.label), `${at}.metrics`);
      },
      "chart-card": (block, at) => {
        object(block, at, ["use", "title", "form", "group", "measure"], ["title", "form", "group", "measure"]);
        if (own(block, "title")) text(block.title, `${at}.title`);
        if (own(block, "form")) oneOf(block.form, `${at}.form`, Object.keys(catalog.items.chart.features));
        if (own(block, "measure")) measure(block.measure, `${at}.measure`);
        if (own(block, "group") && field(block.group, `${at}.group`) && own(block, "form")) {
          const type = source.fields[block.group]?.type;
          if (type === "number") fail(`${at}.group`, "Charts group by a date or text field");
          if (type === "text" && block.form !== "bar") fail(`${at}.form`, `"${block.form}" shows time, and "${block.group}" is text`, 'Use "bar", or group by a date field');
          if (type === "date" && block.form === "bar") fail(`${at}.form`, '"bar" compares named groups, and dates have an order', 'Use "column", "line" or "area"');
        }
      },
      "data-list": (block, at) => {
        object(block, at, ["use", "title", "columns", "features"], ["title", "columns"]);
        if (own(block, "title")) text(block.title, `${at}.title`);
        if (own(block, "columns") && list(block.columns, `${at}.columns`)) {
          if (!block.columns.length) fail(`${at}.columns`, "Needs at least one column");
          block.columns.forEach((name, i) => field(name, `${at}.columns[${i}]`));
          unique(block.columns, `${at}.columns`);
        }
        if (block.features !== undefined) features(block.features, "table", `${at}.features`);
      },
      "record-form": (block, at) => {
        if (!object(block, at, ["use", "title", "fields"], ["title", "fields"])) return;
        if (own(block, "title")) text(block.title, `${at}.title`);
        if (!own(block, "fields")) return;
        chosenFields(block.fields, `${at}.fields`);
        if (!Array.isArray(block.fields)) return;
        unique(block.fields, `${at}.fields`);
        allRequired(block.fields, `${at}.fields`);
      },
      "import-data": (block, at) => {
        object(block, at, ["use", "match"]);
        if (block.match !== undefined) field(block.match, `${at}.match`);
      },
      "step-form": (block, at) => {
        if (!object(block, at, ["use", "steps"], ["steps"]) || !own(block, "steps") || !list(block.steps, `${at}.steps`)) return;
        if (block.steps.length < 2 || block.steps.length > 8) fail(`${at}.steps`, "Use from 2 to 8 steps", "For a single step, use record-form");
        block.steps.forEach((step, i) => {
          const stepPath = `${at}.steps[${i}]`;
          if (!object(step, stepPath, ["title", "fields"], ["title", "fields"])) return;
          if (own(step, "title")) text(step.title, `${stepPath}.title`);
          if (own(step, "fields")) chosenFields(step.fields, `${stepPath}.fields`);
        });
        unique(block.steps.map((step) => step?.title), `${at}.steps`);
        const chosen = block.steps.flatMap((step) => (Array.isArray(step?.fields) ? step.fields : []));
        unique(chosen, `${at}.steps`);
        allRequired(chosen, `${at}.steps`);
      },
      "settings-group": (block, at) => {
        if (!object(block, at, ["use", "title", "description", "fields"], ["title", "fields"])) return;
        if (own(block, "title")) text(block.title, `${at}.title`);
        if (block.description !== undefined) text(block.description, `${at}.description`);
        if (isObject(block.fields) && !Object.keys(block.fields).length) fail(`${at}.fields`, "Needs at least one field");
        map(block.fields, `${at}.fields`, (name, item, itemPath) => {
          if (!FIELD.test(name) || RESERVED.has(name)) fail(itemPath, "This field name cannot be used", "Start with a letter. Use letters, numbers, spaces, _ or -");
          if (!object(item, itemPath, ["type", "label", "value", ...FORM], ["type", "label"])) return;
          if (own(item, "type")) oneOf(item.type, `${itemPath}.type`, ["text", "number", "date", "boolean"]);
          formField(item, itemPath);
          if (item.value !== undefined && typeof item.value !== (item.type === "date" ? "string" : item.type === "text" ? "string" : item.type)) fail(`${itemPath}.value`, `Must be a ${item.type}`);
        });
      },
      conversation: (block, at) => {
        if (!object(block, at, ["use", "greeting", "suggestions", "endpoint", "features"], ["greeting"])) return;
        if (own(block, "greeting")) text(block.greeting, `${at}.greeting`);
        if (block.suggestions !== undefined && list(block.suggestions, `${at}.suggestions`)) {
          if (block.suggestions.length > 4) fail(`${at}.suggestions`, "Use at most 4 suggestions");
          block.suggestions.forEach((item, i) => text(item, `${at}.suggestions[${i}]`));
          unique(block.suggestions, `${at}.suggestions`);
        }
        // Anyone can read the address in the page, so it must not carry a key.
        if (block.endpoint !== undefined && !(typeof block.endpoint === "string" && /^(\/(?!\/)|https:\/\/|http:\/\/localhost[:/])[^\s?#@\\]*$/.test(block.endpoint))) fail(`${at}.endpoint`, "Must be an address of your server, without ? or a key", '"/api/agent" or "https://example.com/agent"');
        if (block.features !== undefined) features(block.features, "message", `${at}.features`);
      },
      "tool-result": (block, at) => {
        object(block, at, ["use", "title"], ["title"]);
        if (own(block, "title")) text(block.title, `${at}.title`);
      },
      "sign-in": (block, at) => {
        object(block, at, ["use", "title", "description"], ["title"]);
        if (own(block, "title")) text(block.title, `${at}.title`);
        if (block.description !== undefined) text(block.description, `${at}.description`);
      },
      "sign-up": (block, at) => { if (object(block, at, ["use", "title", "description", "note"], ["title"])) for (const key of ["title", "description", "note"]) if (block[key] !== undefined) text(block[key], `${at}.${key}`); },
      recover: (block, at) => { if (object(block, at, ["use", "title", "description"], ["title"])) for (const key of ["title", "description"]) if (block[key] !== undefined) text(block[key], `${at}.${key}`); },
    };
    function chosenFields(value, at) {
      if (!list(value, at)) return;
      if (!value.length) fail(at, "Needs at least one field");
      value.forEach((name, i) => field(name, `${at}[${i}]`));
    }
    function allRequired(chosen, at) {
      for (const name of names()) if (source.fields[name]?.required && !chosen.includes(name)) fail(at, `"${name}" is required, but nobody could fill it in`, "Add it here, or make it optional");
    }
    return blocks;
  }

  /** A tree of parts of the page structure. */
  const content = (nodes, path) => checkContent(nodes, path, {
    spec, catalog, fail, object, oneOf, text, list, suggest,
    fields: (value, at) => blocksFor({ fields: {} })["settings-group"]({ title: "x", fields: value }, at.replace(/\.fields$/, "")),
    reads: (dataId, at, block, place) => {
      if (oneOf(dataId, at, isObject(spec.data) ? Object.keys(spec.data) : []) && isObject(spec.data[dataId]?.fields)) blocksFor(spec.data[dataId], dataId)[block.use](block, place);
    },
  });

  map(spec.parts, "spec.parts", (id, part, path) => {
    if (!ID.test(id)) fail(path, "Ids use lowercase letters, numbers and hyphens");
    else if (own(library.items, id)) fail(path, `The library already has "${id}"`, "Choose another name");
    else if (GLOBALS.has(pascal(id)) || Object.values(library.items).some((item) => item.export === pascal(id))) fail(path, `"${pascal(id)}" is already the name of something else in the code`, "Choose another name");
    if (!object(part, path, ["purpose", "avoid", "words", "props", "example"], ["purpose"])) return;
    for (const key of ["purpose", "avoid"]) if (part[key] !== undefined) text(part[key], `${path}.${key}`);
    if (part.words !== undefined && list(part.words, `${path}.words`)) part.words.forEach((word, i) => text(word, `${path}.words[${i}]`));
    if (part.props !== undefined) checkProps(part.props, `${path}.props`, { fail, object, text, oneOf });
  });
  // The checks below trust how the parts are described.
  if (problems.some(({ path }) => path.startsWith("spec.parts"))) return problems;
  for (const [id, part] of Object.entries(isObject(spec.parts) ? spec.parts : {})) if (part.example !== undefined) content([{ ...(isObject(part.example) ? part.example : {}), use: id }], `spec.parts.${id}.example`);

  const siteLinks = (links, path) => { if (list(links, path)) links.forEach((entry, i) => { if (object(entry, `${path}[${i}]`, ["text", "href"], ["text", "href"])) content([{ use: "link", ...entry }], `${path}[${i}]`); }); };
  if (own(spec, "site")) {
    if (!isSite) fail("spec.site", 'Only for "kind": "site"', "Remove it, or change the kind");
    else if (object(spec.site, "spec.site", ["url", "description", "logo", "image", "action", "footer", "note", "themeToggle", "discovery"])) {
      if (own(spec.site,"discovery")) for(const key of discoveryProblems(spec.site.discovery)) fail("spec.site.discovery."+key,"Invalid public service metadata. Check HTTPS URLs, required fields and credentials.");
      const { url, description, logo, image, action, footer, note, themeToggle } = spec.site;
      if (themeToggle !== undefined && typeof themeToggle !== "boolean") fail("spec.site.themeToggle", "Must be true or false");
      if (url !== undefined && !(typeof url === "string" && /^https?:\/\/[^\s/?#@"<>]+\/?$/.test(url) && URL.canParse(url))) fail("spec.site.url", "Must be the address of the site", '"https://example.com"');
      for (const [key, value] of Object.entries({ description, note })) if (value !== undefined) text(value, `spec.site.${key}`);
      for (const [key, value] of Object.entries({ logo, image })) if (value !== undefined && !(typeof value === "string" && /^(https:\/\/|\/(?!\/))[^\s\\"<>]+$/.test(value))) fail(`spec.site.${key}`, "Must be the address of a picture", '"/logo.svg", in the public folder');
      if (action !== undefined) siteLinks([action], "spec.site.action");
      if (footer !== undefined && list(footer, "spec.site.footer")) footer.forEach((group, i) => { if (object(group, `spec.site.footer[${i}]`, ["title", "links"], ["title", "links"])) { text(group.title, `spec.site.footer[${i}].title`); siteLinks(group.links, `spec.site.footer[${i}].links`); } });
    }
  }
  const roots = new Set(["/"]);
  if (own(spec, "areas") && !isSite) fail("spec.areas", 'Only for "kind": "site"', "A project with areas is a site that may have apps inside. Change the kind, and give the pages without an area the structure page");
  else map(spec.areas, "spec.areas", (id, area, path) => {
    if (!ID.test(id)) fail(path, "Ids use lowercase letters, numbers and hyphens");
    if (!object(area, path, ["title", "frame", "path", "menu"], ["title", "frame"])) return;
    if (own(area, "title")) text(area.title, `${path}.title`);
    if (own(area, "frame")) oneOf(area.frame, `${path}.frame`, ["site", "app"]);
    if (area.menu !== undefined && area.menu !== false) text(area.menu, `${path}.menu`);
    const root = rootOf(id, area);
    if (typeof root !== "string" || !PATH.test(root)) fail(`${path}.path`, "Must be a path like /shop", "Lowercase letters, numbers, hyphens and /");
    else if (roots.has(root)) fail(`${path}.path`, `Something else already starts at "${root}"`);
    roots.add(root);
    if (isObject(spec.screens) && !Object.values(spec.screens).some((screen) => screen?.area === id)) fail(path, "It has no screens", `Give a screen "area": "${id}"`);
  });
  const paths = new Set();
  const places = isSite ? pathsOf(spec) : {};
  map(spec.screens, "spec.screens", (id, screen, path) => {
    if (!ID.test(id)) fail(path, "Ids use lowercase letters, numbers and hyphens");
    if (!object(screen, path, ["title", "description", "brief", "structure", "icon", "data", "zones", ...(isSite ? ["path", "menu", "image", "area"] : [])], ["title", "structure", "zones"])) return;
    if (isSite) {
      if (own(screen, "area") && !(typeof screen.area === "string" && own(spec.areas, screen.area))) return void fail(`${path}.area`, "Must be the id of an area", suggest(screen.area, Object.keys(isObject(spec.areas) ? spec.areas : {})));
      const place = places[id];
      const area = areaOf(spec, screen);
      if (typeof place !== "string" || !PATH.test(place)) fail(`${path}.path`, "Must be a path like /services", "Lowercase letters, numbers, hyphens and /");
      else if (["/404", "/index", "/llms"].includes(place)) fail(`${path}.path`, `"${place}" is used by the site itself`);
      else if (paths.has(place)) fail(`${path}.path`, `Another page is already at "${place}"`);
      paths.add(place);
      if (area && typeof place === "string" && place !== rootOf(screen.area, area) && !place.startsWith(`${rootOf(screen.area, area)}/`)) fail(`${path}.path`, `Must start with "${rootOf(screen.area, area)}", where its area is`);
      if (screen.menu !== undefined && screen.menu !== false) text(screen.menu, `${path}.menu`);
      if (screen.image !== undefined && !(typeof screen.image === "string" && /^(https:\/\/|\/(?!\/))[^\s\\"<>]+$/.test(screen.image))) fail(`${path}.image`, "Must be the address of a picture");
      if (own(screen, "structure") && screen.structure !== "page" && isPublic(spec, screen)) return void fail(`${path}.structure`, `Public pages have the structure "page", not "${screen.structure}"`, 'Use "page", or put it in an area with "frame": "app"');
    }
    if (own(screen, "title")) text(screen.title, `${path}.title`);
    if (own(screen, "brief") && object(screen.brief, path + ".brief", ["goal", "access", "actions", "loading", "empty", "failure", "acceptance"])) {
      for (const [key, value] of Object.entries(screen.brief)) text(value, path + ".brief." + key);
    }
    if (screen.description !== undefined) text(screen.description, `${path}.description`);
    if (screen.icon !== undefined) oneOf(screen.icon, `${path}.icon`, catalog.icons);
    const structures = Object.keys(catalog.items).filter((key) => catalog.items[key].zones);
    const known = own(screen, "structure") && oneOf(screen.structure, `${path}.structure`, structures);
    const sources = isObject(spec.data) ? Object.keys(spec.data) : [];
    const reads = known && catalog.items[screen.structure].data;
    if (reads && !own(screen, "data")) fail(`${path}.data`, "Required");
    if (known && !reads && own(screen, "data")) fail(`${path}.data`, `"${screen.structure}" does not read data`, "Remove it");
    const source = own(screen, "data") && oneOf(screen.data, `${path}.data`, sources) && spec.data[screen.data];
    if (!known || (reads && (!source || !isObject(source.fields))) || !object(screen.zones, `${path}.zones`, Object.keys(catalog.items[screen.structure].zones))) return;

    const blocks = blocksFor(source, screen.data);
    for (const [zone, rule] of Object.entries(catalog.items[screen.structure].zones)) {
      const zonePath = `${path}.zones.${zone}`;
      if (rule.min && !(Array.isArray(screen.zones[zone]) && screen.zones[zone].length >= rule.min)) fail(zonePath, `Needs at least ${rule.min}`, `{ "use": "${rule.accepts[0] === "*" ? "text" : rule.accepts[0]}" }`);
      if (!own(screen.zones, zone) || !list(screen.zones[zone], zonePath)) continue;
      if (screen.zones[zone].length > rule.max) fail(zonePath, `Fits at most ${rule.max}`);
      if (rule.accepts[0] === "*") { content(screen.zones[zone], zonePath); continue; }
      screen.zones[zone].forEach((block, i) => {
        const at = `${zonePath}[${i}]`;
        if (!isObject(block)) return void fail(at, "Must be an object with \"use\"", `{ "use": "${rule.accepts[0]}" }`);
        if (oneOf(block.use, `${at}.use`, rule.accepts)) blocks[block.use](block, at);
      });
      if (zone === "groups") {
        // Two titles that differ only in accents or symbols would become the same id.
        const ids = screen.zones[zone].map((block) => (typeof block?.title === "string" ? slug(block.title) : undefined));
        unique(ids, zonePath);
      }
      if (zone === "charts") unique(screen.zones[zone].map((block) => block?.title), zonePath);
    }
  });

  const screens = isObject(spec.screens) ? Object.keys(spec.screens).length : 0;
  const components = isObject(spec.components) ? Object.keys(spec.components).length : 0;
  if (!screens && !components && spec.kind !== "components") fail("spec", "Nothing to build", "Add at least one screen or component");
  if (!screens && spec.features?.length) fail("spec.features", "These features need at least one screen");
  if (screens && spec.kind === "components") fail("spec.screens", 'Screens need "kind": "app" or "site"');
  if (isSite && !screens) fail("spec.screens", "A site needs at least one page");
  if (isSite && screens && !paths.has("/")) fail("spec.screens", 'No page is at "/"', "The first page without an area is, unless it has another path");
  if (isSite && spec.features?.length && !Object.values(isObject(spec.areas) ? spec.areas : {}).some((area) => area?.frame === "app")) fail("spec.features", "These are for apps", 'Remove them, or add an area with "frame": "app"');
  return problems;
}
