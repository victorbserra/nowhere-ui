import { slug } from "./validate.mjs";

export const js = (value) => JSON.stringify(value);
/** A JSX attribute, in quotes when the text allows it. */
export const attr = (name, value) => (/^[^"&{}<>\\\n\r]*$/.test(value) ? `${name}="${value}"` : `${name}={${js(value)}}`);
export const key = (name) => (/^[A-Za-z_]\w*$/.test(name) ? name : js(name));
export const pascal = (id) => id.split("-").map((part) => part[0].toUpperCase() + part.slice(1)).join("");
export const html = (value) => value.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

export class Imports {
  constructor() { this.byPath = new Map(); }
  add(path, ...names) {
    const set = this.byPath.get(path) ?? new Set();
    names.forEach((name) => set.add(name));
    this.byPath.set(path, set);
  }
  /** Call it by name: a minifier can move an implicit toString() to before the last add(). */
  write() {
    const bare = (name) => name.replace(/^type /, "");
    return [...this.byPath].sort(([a], [b]) => Number(a.startsWith("@/")) - Number(b.startsWith("@/")) || (a < b ? -1 : 1))
      .map(([path, names]) => `import { ${[...names].sort((a, b) => (bare(a) < bare(b) ? -1 : 1)).join(", ")} } from "${path}";`).join("\n");
  }
}

export const by = ({ sum, average }) => (sum !== undefined ? `{ sum: ${js(sum)} }` : average !== undefined ? `{ average: ${js(average)} }` : "{ count: true }");

export function importer(catalog) {
  const imports = new Imports();
  const module = (file) => `@/${file.replace(/\.tsx$/, "")}`;
  return {
    imports,
    use: (item, ...extra) => { const { file, export: name } = catalog.items[item]; imports.add(module(file), name, ...extra); return name; },
    feature: (item, name) => { const { file, export: symbol } = catalog.items[item].features[name]; imports.add(module(file), symbol); return symbol; },
    data: (...names) => imports.add("@/lib/data", ...names),
  };
}

export const fieldTypes = (fields, name = "FIELDS") => `const ${name}: Record<string, FieldType> = { ${Object.entries(fields).map(([name, { type }]) => `${key(name)}: ${js(type)}`).join(", ")} };`;
export const pageHeader = (screen, actions) => `<PageHeader ${attr("title", screen.title)}${screen.description ? ` ${attr("description", screen.description)}` : ""}${actions ? ` actions={${actions}}` : ""} />`;
export const failed = (structure) => ['  if (state.status === "error") {', `    return <${structure} header={header} notice={<Alert tone="danger" title={t("errorTitle")} action={<Button size="sm" onClick={retry}>{t("retry")}</Button>}>{state.message}</Alert>} />;`, "  }"];
export const INVALID = `notice={state.status === "ready" && state.invalid > 0 && <Alert tone="warning" title={t("invalidValues", { n: state.invalid })} />}`;
/** Name of what is kept in the browser. Projects opened on the same address must not share it. */
export const storeOf = (spec, id) => js(`${slug(spec.name)}/${id}`);

/** Data that some screen can change. Every screen that reads it must see the changes. */
export const isEditable = (spec, id) => Object.values(spec.screens).some(({ structure, data }) => ["list-detail", "wizard"].includes(structure) && data === id);
/** A site has pages at many depths, so its files are found from the root. */
const fileAt = (spec, file) => `${spec.kind === "site" ? "/" : ""}data/${file}`;
/** The hook that reads some data: from a file, from the changes kept in the browser, or from a server. */
export function reader(id, spec, { imports, data }, fields = "FIELDS", wait = false) {
  const { file, url, refresh } = spec.data[id];
  if (url && isEditable(spec, id)) {
    imports.add("@/lib/server-records", "useServerRecords");
    const options = [...(refresh ? [`refresh: ${refresh}`] : []), ...(wait ? ["wait: true"] : [])];
    return `useServerRecords(${js(url)}, ${fields}${options.length ? `, { ${options.join(", ")} }` : ""})`;
  }
  if (url) { imports.add("@/lib/remote", "useRemote"); return `useRemote(${js(url)}, ${fields}${refresh ? `, ${refresh}` : ""})`; }
  if (!isEditable(spec, id)) { data("useCsv"); return `useCsv(${js(fileAt(spec, file))}, ${fields})`; }
  imports.add("@/lib/records", "useRecords");
  return `useRecords(${storeOf(spec, id)}, ${js(fileAt(spec, file))}, ${fields})`;
}
export const source = (screen, spec, tools, changes = [], wait) => `  const { ${["state", "retry", ...changes].join(", ")} } = ${reader(screen.data, spec, tools, undefined, wait)};`;

export function filterBar(filters, label, { data }, { all = "all", value = "filters", set = "setFilters" } = {}) {
  if (filters.period) data("latest");
  if (filters.choices?.length) data("optionsOf");
  const props = [
    `value={${value}}`, `onValueChange={${set}}`,
    ...(filters.period ? [`today={latest(${all}, ${js(filters.period)})}`] : ["period={false}"]),
    ...(filters.choices?.length ? [`choices={[${filters.choices.map((name) => `{ id: ${js(name)}, label: ${js(label(name))}, options: optionsOf(${all}, ${js(name)}) }`).join(", ")}]}`] : []),
  ];
  return `<FilterBar ${props.join(" ")} />`;
}

/** `rows` and the others are the names of the variables of the screen. */
export function metricRow({ metrics }, { data, use }, { rows = "rows", before, loading = "loading" } = {}) {
  use("metric-row"); data("measure");
  return `<MetricRow\n          loading={${loading}}\n          metrics={[\n${metrics.map((item) => `            { label: ${js(item.label)}, value: measure(${rows}, ${by(item)}), ${item.format ? `format: ${js(item.format)}, ` : ""}${before ? `previous: ${before} && measure(${before}, ${by(item)}) ` : ""}},`.replace(/, },$/, " },")).join("\n")}\n          ]}\n        />`;
}
export function chartCard(chart, fields, { data, use, feature }, { rows = "rows", loading = "loading" } = {}, keyed) {
  use("chart-card");
  const dated = fields[chart.group].type === "date";
  data(dated ? "byMonth" : "byGroup");
  const points = dated
    ? `byMonth(${rows}, ${js(chart.group)}, ${by(chart.measure)}).map(({ month, value }) => ({ label: formatDate(\`\${month}-01\`, { month: "short", year: "numeric" }), value }))`
    : `byGroup(${rows}, ${js(chart.group)}, ${by(chart.measure)})`;
  return `<ChartCard${keyed ? ` ${attr("key", chart.title)}` : ""} ${attr("title", chart.title)} form={${feature("chart", chart.form)}} loading={${loading}} ${attr("measure", chart.measure.label)}${chart.measure.format ? ` format=${js(chart.measure.format)}` : ""} data={${points}} />`;
}

/** Constants and props of a data-list. */
export function dataList(table, fields, label, { imports, use, feature }, extra, { rows = "rows", all = "all", state = "state", prefix = "" } = {}) {
  use("data-list");
  imports.add("@/ui/table/table", "type TableColumn");
  const format = (name) => (fields[name].type === "number" ? fields[name].format ?? "number" : fields[name].type);
  const constants = [`const ${prefix}COLUMNS: TableColumn<DataRow>[] = [\n${table.columns.map((name) => `  { id: ${js(name)}, label: ${js(label(name))}, format: ${js(format(name))} },`).join("\n")}\n];`];
  if (table.features?.length) constants.push(`const ${prefix}FEATURES = [${table.features.map((name) => feature("table", name)).join(", ")}];`);
  const props = [
    attr("title", table.title), attr("label", table.title), `columns={${prefix}COLUMNS}`, `rows={${rows}}`, "getRowId={(row) => row.rowId}",
    ...(table.features?.length ? [`features={${prefix}FEATURES}`] : []), ...extra, `status={${state}.status}`, `filtered={${all}.length > 0}`,
  ];
  return { constants, element: `<DataList\n${props.map((prop) => `          ${prop}`).join("\n")}\n        />` };
}

/** Above this many options, a list that is read becomes one that is searched. */
const LONG = 12;
/** Which control a field gets in a form. The number of options decides, unless the spec says. */
export const controlOf = ({ type, options, input }) => (type === "date" ? "date" : type === "boolean" ? "toggle" : options ? (input === "radio" || input === "search" ? input : options.length > LONG ? "search" : "choice") : input === "long" ? "long" : undefined);
export function formFields(constant, entries, tools) {
  tools.imports.add("@/ui/form/form", "type FormField");
  return `const ${constant}: FormField[] = [\n${fieldLines(entries, tools.feature).map((line) => `  ${line},`).join("\n")}\n];`;
}
export function fieldLines(entries, feature) {
  return entries.map(([name, field]) => {
    const control = feature && controlOf(field);
    const parts = [
      `id: ${js(name)}`, `label: ${js(field.label ?? name)}`,
      ...(field.type !== "text" ? [`type: ${js(field.type)}`] : []),
      ...(field.input && !["long", "radio", "search"].includes(field.input) ? [`input: ${js(field.input)}`] : []),
      ...(field.required ? ["required: true"] : []),
      ...(field.help ? [`help: ${js(field.help)}`] : []),
      ...(field.value !== undefined ? [`value: ${js(field.value)}`] : []),
      ...(field.options ? [`options: ${js(field.options)}`] : []),
      ...(control ? [`control: ${feature("form", control)}`] : []),
    ];
    return `{ ${parts.join(", ")} }`;
  });
}

