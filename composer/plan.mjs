import { applyDesign } from "./design.mjs";
import { addModule, missing, MODULES, placeModule } from "./modules.mjs";
import { hrefOf } from "./page.mjs";
import { LANGUAGES, textOf } from "./texts.mjs";
import { slug, suggest } from "./validate.mjs";

/**
 * From a few choices to a complete spec, without AI: the same choices always give the same project.
 * It writes nothing by itself that a module could write. What nobody chose is filled in, and said in `assumed`.
 */

/** Where a project starts. It is only a shortcut: `modules` replaces what it brings. */
export const TYPES = {
  site: { kind: "site", purpose: "Say who you are and what you do, and be found", modules: ["pages", "contact"] },
  shop: { kind: "site", purpose: "Sell products, and follow the orders inside", modules: ["pages", "contact", "catalog", "cart", "orders", "account"] },
  tool: { kind: "site", purpose: "A public page where people send something and your AI answers", modules: ["pages"] },
  system: { kind: "app", purpose: "Screens for a team to keep and change records", modules: ["records", "import", "dashboard", "account"] },
  dashboard: { kind: "app", purpose: "Follow numbers and charts of your data", modules: ["dashboard"] },
  assistant: { kind: "app", purpose: "A conversation with an AI agent, with approval before it acts", modules: ["assistant"] },
};

/** What a column can be, in the words of the person, and how the spec says it. */
export const FIELDS = {
  text: { type: "text" }, long: { type: "text", input: "long" }, email: { type: "text", input: "email" }, phone: { type: "text", input: "tel" }, link: { type: "text", input: "url" },
  options: { type: "text" }, number: { type: "number" }, money: { type: "number", format: "currency" }, percent: { type: "number", format: "percent" }, date: { type: "date" },
};

/** Where most people who speak a language are: the format of numbers and dates, and the money. */
export const LOCALES = { en: ["en-US", "USD"], pt: ["pt-BR", "BRL"], it: ["it-IT", "EUR"], es: ["es-ES", "EUR"] };
const DATA = Object.keys(MODULES).filter((id) => MODULES[id].data);
/** Contact comes before the shop, so a product can lead to it. Your data comes before the modules that bring their own. */
const FIRST = ["pages", "contact", "blog", "catalog", "cart"];
const LAST = Object.keys(MODULES).filter((id) => !FIRST.includes(id) && !DATA.includes(id) && id !== "account").concat("account");

function fieldsOf(columns, name) {
  const fields = {};
  for (const { label, type = "text", options, required } of columns) {
    if (!label?.trim()) throw new Error(`Every column of "${name}" needs a name`);
    if (!Object.hasOwn(FIELDS, type)) throw new Error(`"${type}" is not a kind of column. ${suggest(type, Object.keys(FIELDS))}`);
    const choices = [...new Set((options ?? []).map((one) => one.trim()).filter(Boolean))];
    if (type === "options" && !choices.length) throw new Error(`"${label}" needs its options`);
    let key = slug(label).replaceAll("-", "_");
    // The server gives the id, and a name in code cannot start with a number.
    if (!/^[a-z]/.test(key) || ["id", "constructor", "prototype"].includes(key)) key = `field_${key}`;
    if (Object.hasOwn(fields, key)) throw new Error(`"${name}" has two columns named "${label}"`);
    fields[key] = { ...FIELDS[type], label: label.trim(), ...(type === "options" ? { options: choices } : {}), ...(required ? { required: true } : {}) };
  }
  if (!Object.keys(fields).length) throw new Error(`"${name}" needs at least one column`);
  return fields;
}

/** The first page of a site. It leads to the main thing the site does. */
function home(spec, type, catalog) {
  // Bands of modules that were put on the first page.
  const bands = spec.screens.home.zones.content;
  const say = (name) => textOf(name, spec);
  const button = (text, href, tone) => ({ use: "button", text, href, size: "lg", ...(tone ? { tone } : {}) });
  const screenWith = (use) => Object.keys(spec.screens).find((id) => JSON.stringify(spec.screens[id].zones).includes(`"use":"${use}"`));
  const goals = [...(MODULES.catalog.has(spec, catalog) ? [button(say("all"), bands.some(({ use }) => use === "products") ? "#shop" : hrefOf(spec, screenWith("products")))] : []), ...(spec.screens.contact ? [button(say("contact"), hrefOf(spec, "contact"))] : bands.some(({ use }) => use === "contact") ? [button(say("contact"), "#contact")] : [])];
  if (goals.length) goals[0].tone = "primary";
  spec.screens.home.zones.content = [
    { use: "hero", title: say("about"), description: say(type === "tool" ? "toolText" : "aboutText"), backdrop: "glow", ...(type !== "tool" && goals.length ? { actions: goals } : {}) },
    ...(type === "tool" ? [{ use: "section", id: "tool", title: say("tool"), space: "small", width: "normal", children: [{ use: "ask-form", endpoint: "/api/answer", answer: "answer", note: say("toolNote"), submitLabel: say("send"), fields: { text: { type: "text", input: "long", label: say("yourText"), required: true } } }] }] : []),
    { use: "features", title: say("whyUs"), look: "cards", tone: "subtle", items: [{ title: say("strong"), text: say("strongText"), icon: "star" }, { title: say("proof"), text: say("proofText"), icon: "check" }, { title: say("easy"), text: say("easyText"), icon: "heart" }] },
    ...bands,
    ...(spec.screens.contact ? [{ use: "call-to-action", title: say("talk"), description: say("contactLine"), actions: [{ use: "button", text: say("write"), href: "/contact", tone: "primary" }] }] : []),
  ];
  if (goals.length) spec.site = { ...spec.site, action: { text: goals[0].text, href: goals[0].href.replace(/^#/, "/#") } };
}

/**
 * @param {{ type: string, name: string, language?: string, currency?: string, modules?: string[], theme?: object, layout?: object, opening?: object, places?: Record<string, string>, data?: { name?: string, columns?: object[], id?: string, source?: object }[] }} choices
 * `places`: where a module is in a site, such as { catalog: "home" }. `layout` and `opening`: see design.mjs.
 * `data`: a name and its columns, or what `readCsv` gives back.
 */
export function plan({ type, name, language = "en", currency, modules, theme, layout, opening, places = {}, data = [] }, catalog) {
  if (!Object.hasOwn(TYPES, type)) throw new Error(`"${type}" is not a type of project. ${suggest(type, Object.keys(TYPES))}`);
  if (!LANGUAGES.includes(language)) throw new Error(`"${language}" is not a language here. ${suggest(language, LANGUAGES)}`);
  if (!name?.trim()) throw new Error("The project needs a name");
  const { kind, modules: usual } = TYPES[type];
  const site = kind === "site";
  const chosen = new Set(modules ?? usual);
  for (const id of chosen) {
    if (!Object.hasOwn(MODULES, id)) throw new Error(`"${id}" is not a module. ${suggest(id, Object.keys(MODULES))}`);
    if (!site && MODULES[id].only === "site") throw new Error(`"${id}" is for public sites, and "${type}" is an app. Choose the type site or shop: the screens of the team go inside it`);
  }

  const assumed = [];
  const assume = (code, what, why, about = []) => assumed.push({ code, what, why, ...(about.length ? { about } : {}) });
  const [locale, usualCurrency] = LOCALES[language];
  if (!currency) assume("currency", `Money is in ${usualCurrency}`, "It is the most common one for the language", [usualCurrency]);
  // Data nobody looks at would be of no use.
  if (data.length && !DATA.some((id) => chosen.has(id))) { chosen.add("records"); assume("records", "A screen to find and change your data", "You gave data, and no screen was going to show it"); }
  for (const id of chosen) for (const before of MODULES[id].after ?? []) if (!chosen.has(before)) { chosen.add(before); assume("depends", `"${before}" came along with "${id}"`, "One does not work without the other", [before, id]); }
  if (site && ["orders", "roles", ...DATA, "assistant"].some((id) => chosen.has(id)) && !chosen.has("account")) { chosen.add("account"); assume("door", "A way to sign in", "The screens of the team would be open to anyone who knows the address"); }

  let spec = {
    version: 1, ...(site ? { kind } : {}), name: name.trim(), theme: { primary: "#1F6C9F", radius: 8, density: "comfortable", mode: "system", ...theme }, format: { locale, currency: currency ?? usualCurrency },
    ...(site ? {} : { features: ["command", "toast"] }),
    screens: site ? { home: { title: name.trim(), menu: textOf("home", { format: { locale } }), description: textOf("aboutText", { format: { locale } }), structure: "page", zones: { content: [] } } } : {},
  };
  const own = [];
  for (const one of data) {
    const label = one.name?.trim() || one.id;
    if (!label) throw new Error("Each data needs a name, such as Customers");
    const wanted = one.id ?? slug(label);
    const id = /^[a-z]/.test(wanted) ? wanted : `data-${wanted}`;
    if (Object.hasOwn(spec.data ?? {}, id)) throw new Error(`There are two data named "${label}"`);
    spec.data = { ...spec.data, [id]: one.source ?? { file: `${id}.csv`, fields: fieldsOf(one.columns ?? [], label) } };
    own.push(id);
  }

  const add = (id, options) => { spec = addModule(spec, id, catalog, options).spec; };
  const each = (ids) => { for (const id of ids) if (chosen.has(id) && !MODULES[id].has(spec, catalog)) add(id); };
  const lists = DATA.filter((id) => chosen.has(id));
  /** The screens that show data: one of each kind, for each data. */
  const show = (sources) => { for (const source of sources) for (const id of lists) if (!Object.values(spec.screens).some((screen) => screen.data === source && screen.structure === { records: "list-detail", import: "wizard", dashboard: "dashboard" }[id])) add(id, { data: source }); };
  each(FIRST);
  if (own.length) show(own);
  else if (lists.length && chosen.has("orders") && !chosen.has("records")) { add("orders"); show(Object.keys(spec.data)); }
  else if (lists.length) {
    add(lists[0]);
    show(Object.keys(spec.data));
    assume("customers", "The records are customers", "You did not say what you keep. Change the columns to yours");
  }
  each(LAST);
  if (site) for (const [id, place] of Object.entries(places)) if (chosen.has(id)) spec = placeModule(spec, id, place, catalog);
  if (site) home(spec, type, catalog);
  if (layout || opening) spec = applyDesign(spec, { layout, opening });
  return { spec, assumed, missing: missing(spec, catalog), data: Object.fromEntries(Object.entries(spec.data ?? {}).filter(([, { file }]) => file).map(([, { file, fields }]) => [file, `${Object.keys(fields).join(",")}\n`])) };
}

/** What is still open, for the AI or the person that goes on from here. */
export function nextSteps({ spec, assumed = [] }, catalog) {
  const TITLES = { blocks: "It does not work without this", soon: "Somebody will miss this", idea: "Ideas" };
  const found = missing(spec, catalog);
  const groups = Object.entries(TITLES).map(([weight, title]) => [title, found.filter((one) => one.weight === weight)]).filter(([, items]) => items.length);
  return `# Next steps

This project was planned with Nowhere UI. \`nowhere.json\` says what it has. Change it there first, and then write code for the rest.

Rules for an AI that goes on from here:

- Ask the person what only they know, one question at a time. Never invent names, prices, numbers or testimonials.
- Do the items in order. After each one, run \`npm run build\` and look at the screen.
${assumed.length ? `\n## Decided for you\n\nNobody chose these. Confirm them before going far.\n\n${assumed.map(({ what, why }) => `- ${what}. ${why}.`).join("\n")}\n` : ""}${groups.map(([title, items]) => `\n## ${title}\n\n${items.map(({ what, why, who, where }) => `- [ ] ${what}. ${why}. ${who === "owner" ? "Ask the person." : "You can do it."}${where ? ` (\`${where}\`)` : ""}`).join("\n")}\n`).join("")}`;
}
