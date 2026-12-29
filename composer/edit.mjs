import { isCode } from "./csv.mjs";
import { describe } from "./compose.mjs";
import { each, placeable, withParts, isPublic } from "./page.mjs";
import { slug, suggest } from "./validate.mjs";

// --- Finding parts ---------------------------------------------------------

const NOISE = new Set("a an and are be by can do for from have how i in into is it let lets like make me my need needs of on one or people person show so some something that the their them they this to user users want way when which with".split(" "));
const stem = (word) => word.replace(/(ies)$/, "y").replace(/([^s])s$/, "$1").replace(/(ing|ed)$/, "");
const words = (text) => text.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((word) => word && !NOISE.has(word)).map(stem);

/** Finds parts by what they do. Without a query, returns all of them. */
export function search(query, library, { level, spec } = {}) {
  const catalog = withParts(spec, library);
  const wanted = [...new Set(words(query ?? ""))];
  return Object.values(catalog.items)
    .filter((item) => !level || item.level === level)
    .map((item) => {
      const { id, purpose, words: also = [], features = {} } = item;
      const named = words(id);
      const known = also.flatMap(words);
      const said = words(purpose);
      const found = Object.entries(features).filter(([name, feature]) => { const own = words(`${name} ${feature.purpose}`); return wanted.some((word) => own.includes(word)); }).map(([name]) => name);
      const inFeatures = words(Object.entries(features).map(([name, feature]) => `${name} ${feature.purpose}`).join(" "));
      const score = wanted.reduce((sum, word) => sum + (named.includes(word) ? 5 : known.includes(word) ? 4 : said.includes(word) ? 2 : inFeatures.includes(word) ? 2 : 0), 0);
      return { score: level || !score ? score : score + (item.level === "own" ? 1 : 0), part: { id, level: item.level, purpose, ...(placeable(item) ? { anywhere: true } : {}), ...(item.avoid ? { avoid: item.avoid } : {}), ...(Object.keys(features).length ? { features: Object.keys(features) } : {}), ...(found.length ? { matching: found } : {}) } };
    })
    .filter(({ score }) => !wanted.length || score > 0)
    .sort((a, b) => b.score - a.score)
    .map(({ part }) => part);
}

/** The combos closest to a situation, best first. When nothing is close, says so by returning none. */
export function findCombos(query, cards, limit = 3) {
  const wanted = [...new Set(words(query))];
  return cards.map(({ words: also, ...card }) => {
    const [named, said, changes] = [words(`${card.title} ${also.join(" ")}`), words(card.situation), words(card.varies.join(" "))];
    return { card, score: wanted.reduce((sum, word) => sum + (named.includes(word) ? 4 : said.includes(word) ? 2 : changes.includes(word) ? 1 : 0), 0) };
  }).filter(({ score }) => score > 1).sort((a, b) => b.score - a.score).slice(0, limit).map(({ card }) => card);
}

/** Everything about one part. `kits` are complete specs, where the examples come from. */
export function explain(id, library, kits = [], spec) {
  const catalog = withParts(spec, library);
  if (!Object.hasOwn(catalog.items, id)) throw new Error(`"${id}" does not exist. ${suggest(id, Object.keys(catalog.items))}`);
  const { file, export: name, words: _, features = {}, ...item } = catalog.items[id];
  const zones = Object.values(catalog.items).flatMap((other) => Object.entries(other.zones ?? {}).filter(([, { accepts }]) => accepts.includes(id)).map(([zone]) => `${other.id}.${zone}`));
  const screens = kits.flatMap((kit) => Object.values(kit.screens ?? {}));
  const loose = screens.filter(({ structure }) => structure === "page").flatMap((screen) => [...each(screen.zones.content, library)].map(({ node }) => node));
  const example = item.example ?? (item.zones ? screens.find(({ structure }) => structure === id) : screens.flatMap((screen) => Object.values(screen.zones).flat()).find(({ use }) => use === id) ?? loose.find(({ use }) => use === id));
  return {
    ...item,
    ...(Object.keys(features).length ? { features: Object.fromEntries(Object.entries(features).map(([key, { purpose, conflicts }]) => [key, { purpose, ...(conflicts ? { conflicts } : {}) }])) } : {}),
    ...(placeable(item) || zones.length ? { goesIn: [...(placeable(item) ? ["anywhere in a page"] : []), ...zones] } : {}),
    ...(example ? { example } : {}),
    import: `import { ${name} } from "@/${file.replace(/\.tsx$/, "")}"`,
    ...describe(id, catalog),
  };
}

// --- Changing a spec -------------------------------------------------------

const UNSAFE = ["__proto__", "constructor", "prototype"];

/** Paths are the ones the problems use, for example: screens.sales.zones.charts[0].form */
function parsePath(path) {
  const steps = [...String(path).matchAll(/([^.[\]]+)|\[(\d+)\]/g)].map(([, name, index]) => (index === undefined ? name : Number(index)));
  const written = steps.map((step, i) => (typeof step === "number" ? `[${step}]` : `${i ? "." : ""}${step}`)).join("");
  if (!steps.length || written !== path) throw new Error(`"${path}" is not a path. Write it like screens.sales.zones.charts[0].form`);
  if (steps.some((step) => UNSAFE.includes(step))) throw new Error(`"${path}" is not allowed`);
  return steps[0] === "spec" ? steps.slice(1) : steps;
}

/**
 * Applies small changes to a copy of the spec, in order.
 * set: writes a value. remove: takes it out. insert: adds to a list, at [n] or at the end. move: changes the place in a list.
 * @param {{ op: "set" | "remove" | "insert" | "move", path: string, value?: unknown, to?: number }[]} changes
 */
export function edit(spec, changes) {
  const next = structuredClone(spec);
  for (const { op, path, value, to } of changes) {
    const steps = parsePath(path);
    const fail = (why) => { throw new Error(`Cannot ${op} "${path}": ${why}`); };
    if (!steps.length) fail("tell me which part of the spec");
    let node = next;
    /** The name of a place in a list may also come as text: charts.0 */
    const place = (step) => (Array.isArray(node) && /^\d+$/.test(step) ? Number(step) : step);
    const has = (step) => (Array.isArray(node) ? typeof step === "number" && step < node.length : Object.hasOwn(node, step));
    const check = (step) => { if (Array.isArray(node) !== (typeof step === "number")) fail(Array.isArray(node) ? `"${step}" should be a position, such as [0]` : `[${step}] needs a list`); };
    const isInner = (inner) => typeof inner === "object" && inner !== null;
    for (const raw of steps.slice(0, -1)) {
      const step = place(raw);
      check(step);
      if (!has(step)) {
        if (op !== "set" || Array.isArray(node)) fail(`there is no "${step}". ${Array.isArray(node) ? `The list has ${node.length}` : suggest(step, Object.keys(node))}`);
        node[step] = {};
      }
      if (!isInner(node[step])) fail(`"${step}" has nothing inside`);
      node = node[step];
    }
    const last = place(steps.at(-1));
    check(last);
    if (op === "set") {
      if (value === undefined) fail("it needs a value");
      if (Array.isArray(node) && last > node.length) fail(`the list has ${node.length}`);
      node[last] = structuredClone(value);
    } else if (op === "insert") {
      if (value === undefined) fail("it needs a value");
      if (Array.isArray(node)) { if (last > node.length) fail(`the list has ${node.length}`); node.splice(last, 0, structuredClone(value)); }
      else if (!has(last)) node[last] = [structuredClone(value)];
      else if (Array.isArray(node[last])) node[last].push(structuredClone(value));
      else fail("it is not a list");
    } else if (op === "remove" || op === "move") {
      if (!has(last)) fail(`there is no "${last}". ${Array.isArray(node) ? `The list has ${node.length}` : suggest(last, Object.keys(node))}`);
      if (op === "remove") { if (Array.isArray(node)) node.splice(last, 1); else delete node[last]; }
      else {
        if (!Array.isArray(node)) fail("only items of a list have a place");
        if (!Number.isInteger(to) || to < 0 || to >= node.length) fail(`"to" must be from 0 to ${node.length - 1}`);
        node.splice(to, 0, ...node.splice(last, 1));
      }
    } else throw new Error(`"${op}" is not an operation. Use one of: set, remove, insert, move`);
  }
  return next;
}

// --- Starting a screen -----------------------------------------------------

const title = (id) => { const text = id.replace(/[-_]+/g, " "); return text[0].toUpperCase() + text.slice(1); };

/** Titles of a new screen, in the languages the catalog has labels for. */
const TEXT = {
  en: { byMonth: (what) => `${what} by month`, by: (what, group) => `${what} by ${group}`, average: (what) => `Average ${what}`, all: (what) => `All ${what}`, records: "Records", count: "Count", record: "Record", general: "General", name: "Name", signIn: "Sign in", greeting: "How can I help?", result: "Result", wizard: (what) => `Import ${what}`, settings: "Settings", assistant: "Assistant", page: "Page", start: "Write what this page is about", again: { dashboard: "overview", "list-detail": "records" } },
  pt: { byMonth: (what) => `${what} por mês`, by: (what, group) => `${what} por ${group}`, average: (what) => `Média de ${what}`, all: (what) => `Lista de ${what}`, records: "Registros", count: "Quantidade", record: "Registro", general: "Geral", name: "Nome", signIn: "Entrar", greeting: "Como posso ajudar?", result: "Resultado", wizard: (what) => `Importar ${what}`, settings: "Configurações", assistant: "Assistente", page: "Página", start: "Escreva sobre o que é esta página", again: { dashboard: "resumo", "list-detail": "registros" } },
  it: { byMonth: (what) => `${what} per mese`, by: (what, group) => `${what} per ${group}`, average: (what) => `Media di ${what}`, all: (what) => `Elenco: ${what}`, records: "Schede", count: "Quantità", record: "Scheda", general: "Generale", name: "Nome", signIn: "Accedi", greeting: "Come posso aiutarti?", result: "Risultato", wizard: (what) => `Importa ${what}`, settings: "Impostazioni", assistant: "Assistente", page: "Pagina", start: "Scrivete di cosa parla questa pagina", again: { dashboard: "riepilogo", "list-detail": "schede" } },
  es: { byMonth: (what) => `${what} por mes`, by: (what, group) => `${what} por ${group}`, average: (what) => `Media de ${what}`, all: (what) => `Lista de ${what}`, records: "Registros", count: "Cantidad", record: "Registro", general: "General", name: "Nombre", signIn: "Entrar", greeting: "¿En qué puedo ayudarte?", result: "Resultado", wizard: (what) => `Importar ${what}`, settings: "Ajustes", assistant: "Asistente", page: "Página", start: "Escribe de qué trata esta página", again: { dashboard: "resumen", "list-detail": "registros" } },
};

const starters = {
  dashboard(fields, name, say) {
    const of = (type) => Object.keys(fields).filter((field) => fields[field].type === type);
    const label = (field) => fields[field].label ?? title(field);
    const [day] = of("date");
    const groups = of("text").filter((field) => fields[field].options);
    const amounts = of("number").filter((field) => !isCode(field));
    // Money says more than how many.
    const amount = amounts.find((field) => fields[field].format === "currency") ?? amounts[0];
    const measure = amount ? { label: label(amount), sum: amount, ...(fields[amount].format ? { format: fields[amount].format } : {}) } : { label: name, count: true };
    const charts = [
      ...(day ? [{ use: "chart-card", title: say.byMonth(measure.label), form: "column", group: day, measure }] : []),
      ...groups.slice(0, 2).map((group) => ({ use: "chart-card", title: say.by(measure.label, label(group).toLowerCase()), form: "bar", group, measure })),
    ];
    return {
      ...(day || groups.length ? { filters: [{ use: "filter-bar", ...(day ? { period: day } : {}), ...(groups.length ? { choices: groups.slice(0, 3) } : {}) }] } : {}),
      metrics: [{ use: "metric-row", metrics: [...(amount ? [measure] : []), { label: amount && measure.label === say.records ? say.count : say.records, count: true }, ...(amount ? [{ ...measure, label: say.average(measure.label.toLowerCase()), sum: undefined, average: amount }] : [])] }],
      ...(charts.length ? { charts } : {}),
      table: [{ use: "data-list", title: say.all(name.toLowerCase()), columns: Object.keys(fields).slice(0, 7), features: ["filter", "sort", "paginate", "export"] }],
    };
  },
  "list-detail"(fields, name, say) {
    const choices = Object.keys(fields).filter((field) => fields[field].options).slice(0, 3);
    return {
      ...(choices.length ? { filters: [{ use: "filter-bar", choices }] } : {}),
      list: [{ use: "data-list", title: say.all(name.toLowerCase()), columns: Object.keys(fields).slice(0, 5), features: ["filter", "sort", "select", "paginate", "export"] }],
      detail: [{ use: "record-form", title: say.record, fields: Object.keys(fields) }],
    };
  },
  wizard: () => ({ task: [{ use: "import-data" }] }),
  settings: (_fields, _name, say) => ({ groups: [{ use: "settings-group", title: say.general, fields: { name: { type: "text", label: say.name } } }] }),
  page: (_fields, _name, say, heading, site) => ({ content: [site ? { use: "hero", title: heading, description: say.start } : { use: "page-header", title: heading, description: say.start }] }),
  auth: (_fields, _name, say) => ({ form: [{ use: "sign-in", title: say.signIn }] }),
  assistant: (_fields, _name, say) => ({ conversation: [{ use: "conversation", greeting: say.greeting, features: ["markdown"] }], result: [{ use: "tool-result", title: say.result }] }),
};

/** Adds a screen that already works, made from the fields of its data. */
export function addScreen(spec, { structure, data, id, title: heading, area }, catalog) {
  const options = Object.keys(catalog.items).filter((key) => catalog.items[key].zones);
  if (!options.includes(structure)) throw new Error(`"${structure}" is not a structure. ${suggest(structure, options)}`);
  const reads = catalog.items[structure].data;
  const sources = Object.keys(spec.data ?? {});
  const chosen = reads ? data ?? (sources.length === 1 ? sources[0] : undefined) : undefined;
  if (reads && !sources.includes(chosen)) throw new Error(`"${structure}" needs data. ${sources.length ? suggest(data ?? "", sources) : "Give it a CSV file."}`);
  if (!reads && data) throw new Error(`"${structure}" does not read data`);
  const say = TEXT[String(spec.format?.locale ?? "en").split("-")[0].toLowerCase()] ?? TEXT.en;
  const screens = spec.screens ?? {};
  const subject = reads ? title(chosen) : "";
  let name = heading ?? { wizard: say.wizard(subject.toLowerCase()), settings: say.settings, auth: say.signIn, assistant: say.assistant, page: say.page }[structure] ?? subject;
  // Two entries with the same name in the navigation help nobody.
  if (!heading && say.again[structure] && Object.values(screens).some((screen) => screen.title === name)) name = `${name}: ${say.again[structure]}`;
  let key = id ?? slug(name);
  if (!id) {
    if (!/^[a-z]/.test(key)) key = `screen-${key}`;
    const first = key;
    for (let n = 2; Object.hasOwn(screens, key); n++) key = `${first}-${n}`;
  } else if (Object.hasOwn(screens, id)) throw new Error(`There is already a screen "${id}"`);
  const zones = JSON.parse(JSON.stringify(starters[structure](reads ? spec.data[chosen].fields : {}, subject, say, name, isPublic(spec, { area }))));
  return { spec: { ...spec, screens: { ...screens, [key]: { title: name, structure, ...(area ? { area } : {}), ...(reads ? { data: chosen } : {}), zones } } }, id: key };
}
