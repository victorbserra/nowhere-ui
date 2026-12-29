import { readdirSync, readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { kit, loadCatalog } from "../composer/catalog.mjs";
import { compose, contrast, describe as describePart, validate } from "../composer/compose.mjs";

const catalog = loadCatalog();
const base = () => structuredClone(kit("sales-dashboard"));
const withFeatures = (features: string[]) => { const spec = base(); spec.screens.sales.zones.table[0].features = features; return spec; };
const allFeatures = catalog.items.table.features!;
const tableFeatures = Object.keys(allFeatures);

test("every part of the catalog has its files and packages", () => {
  for (const [id, item] of Object.entries<any>(catalog.items)) {
    expect(() => describePart(id, catalog, Object.keys(item.features ?? {})), id).not.toThrow();
    for (const part of [item, ...Object.values<any>(item.features ?? {})]) expect(catalog.files[part.file], id).toMatch(new RegExp(`export (const|function|class) ${part.export}\\b`));
  }
});

test("every file of the library belongs to a part of the catalog", () => {
  const reached = new Set(Object.entries<any>(catalog.items).flatMap(([id, item]) => describePart(id, catalog, Object.keys(item.features ?? {})).files));
  // The data helpers are only used by generated screens.
  expect(Object.keys(catalog.files).filter((file) => !reached.has(file)).sort()).toEqual(["lib/icons.ts", "lib/lazy.ts", "lib/navigate.ts", "lib/records.ts", "lib/sample-agent.ts", "lib/session.ts", "lib/settings.ts", "styles/theme.css"]);
});

test("conflicts are declared on both sides", () => {
  for (const [id, feature] of Object.entries(allFeatures)) for (const other of Object.keys(feature.conflicts ?? {})) expect(allFeatures[other].conflicts, other).toHaveProperty(id);
});

test("only open licenses", () => {
  for (const [name, { license }] of Object.entries<any>(catalog.packages)) expect(["MIT", "Apache-2.0", "ISC", "BSD-3-Clause", ...(name.startsWith("@fontsource-variable/") ? ["OFL-1.1"] : [])], name).toContain(license);
});

test("same spec, same files", () => expect(compose(base(), catalog)).toEqual(compose(base(), loadCatalog())));

test("a feature that is off leaves no file, import or package", () => {
  const without = compose(withFeatures([]), catalog);
  for (const id of tableFeatures) expect(Object.keys(without.files)).not.toContain(`src/ui/table/${id}.tsx`);
  expect(without.packages).not.toHaveProperty("@dnd-kit/core");
  expect(without.packages).not.toHaveProperty("@tanstack/react-virtual");
  expect(compose(withFeatures(["drag"]), catalog).packages).toHaveProperty("@dnd-kit/core");
  expect(compose(withFeatures(["virtualize"]), catalog).packages).toHaveProperty("@tanstack/react-virtual");

  const spec = base();
  delete spec.screens.sales.zones.filters;
  delete spec.screens.sales.zones.charts;
  // The list of columns opens in a popover too.
  spec.screens.sales.zones.table[0].features = ["sort"];
  const { files, packages } = compose(spec, catalog);
  expect(Object.keys(files)).not.toContain("src/ui/popover/popover.tsx");
  expect(packages).not.toHaveProperty("recharts");
  expect(packages).not.toHaveProperty("react-day-picker");
});

test("every pair of features either composes or explains the conflict", () => {
  for (const a of tableFeatures) for (const b of tableFeatures) {
    if (a === b) continue;
    const reason = allFeatures[a].conflicts?.[b];
    const problems = validate(withFeatures([a, b]), catalog);
    if (reason) expect(problems[0].message).toContain(reason);
    else expect(problems, `${a} + ${b}`).toEqual([]);
  }
});

test.each([
  ["unknown feature, with a suggestion", (s: any) => (s.screens.sales.zones.table[0].features = ["sorte"]), "features[0]", 'Did you mean "sort"?'],
  ["field that does not exist", (s: any) => (s.screens.sales.zones.table[0].columns = ["amout"]), "columns[0]", 'Did you mean "amount"?'],
  ["sum of a text", (s: any) => (s.screens.sales.zones.metrics[0].metrics[0].sum = "region"), "metrics[0].sum", "amount"],
  ["time chart of a text", (s: any) => (s.screens.sales.zones.charts[1].form = "line"), "charts[1].form", "bar"],
  ["block in the wrong zone", (s: any) => (s.screens.sales.zones.filters[0] = { use: "data-list" }), "filters[0].use", "filter-bar"],
  ["file outside the project", (s: any) => (s.data.sales.file = "../../secret.csv"), "data.sales.file", undefined],
  ["screen name as a path", (s: any) => (s.screens["../x"] = s.screens.sales), "screens.../x", undefined],
  ["color that carries CSS", (s: any) => (s.theme.primary = "red;}body{display:none"), "theme.primary", undefined],
  ["name of an object member", (s: any) => (s.screens.sales.zones.table[0].features = ["constructor"]), "features[0]", "sort"],
  ["two measures at once", (s: any) => (s.screens.sales.zones.metrics[0].metrics[0].count = true), "metrics[0]", "count"],
])("refuses: %s", (_name, change, path, fix) => {
  const spec = base();
  change(spec);
  const problem = validate(spec, catalog).find((item) => item.path.includes(path))!;
  expect(problem).toBeDefined();
  if (fix) expect(problem.fix).toContain(fix);
});

test("never throws on garbage, only reports", () => {
  const broken = [null, 3, "x", [], {}, { version: 1, name: "x", screens: { a: null } }, { version: 1, name: "x", data: { a: { file: 1, fields: null } }, screens: { a: { title: "", structure: "dashboard", data: "a", zones: { charts: [null, 3, {}] } } } }];
  for (const spec of broken) expect(validate(spec, catalog).length).toBeGreaterThan(0);
  // Every value of a valid spec, replaced by the wrong type.
  const walk = (node: any, visit: (parent: any, key: string) => void) => { for (const key of Object.keys(node)) { visit(node, key); if (node[key] && typeof node[key] === "object") walk(node[key], visit); } };
  for (const spec of [base(), kit("customers"), kit("assistant")]) for (const wrong of [null, 7, "??", "", [], {}, [null], ["USD"], true]) walk(spec, (parent, key) => { const value = parent[key]; parent[key] = wrong; expect(() => { if (!validate(spec, catalog).length) compose(spec, catalog); }, `${key} = ${JSON.stringify(wrong)}`).not.toThrow(); parent[key] = value; });
});

const people = () => structuredClone(kit("customers"));

test.each([
  ["required field that nobody can fill in", (s: any) => s.screens.customers.zones.detail[0].fields.shift(), "detail[0].fields"],
  ["list without a form", (s: any) => delete s.screens.customers.zones.detail, "zones.detail"],
  ["options on a number", (s: any) => (s.data.customers.fields.credit.options = ["1"]), "credit.options"],
  ["repeated option", (s: any) => s.data.customers.fields.status.options.push("Lead"), "status.options[3]"],
  ["default of the wrong type", (s: any) => (s.screens.settings.zones.groups[1].fields.newCustomers.value = "yes"), "newCustomers.value"],
  ["settings that would share an id", (s: any) => (s.screens.settings.zones.groups[1].title = "Cómpany!"), "zones.groups[1]"],
  ["data on a screen that reads none", (s: any) => (s.screens.settings.data = "customers"), "settings.data"],
  ["match by a field that does not exist", (s: any) => (s.screens.import.zones.task[0].match = "mail"), "task[0].match"],
  ["required field missing from the steps", (s: any) => s.screens.register.zones.task[0].steps[0].fields.shift(), "task[0].steps"],
  ["same field in two steps", (s: any) => s.screens.register.zones.task[0].steps[1].fields.push("name"), "task[0].steps"],
  ["a single step", (s: any) => s.screens.register.zones.task[0].steps.pop(), "task[0].steps"],
  ["password in a data file", (s: any) => (s.data.customers.fields.email.input = "password"), "email.input"],
])("refuses: %s", (_name, change, path) => {
  const spec = people();
  change(spec);
  expect(validate(spec, catalog).map((item) => item.path).join()).toContain(path);
});

test("a form only brings the controls it uses", () => {
  const spec = people();
  spec.screens = { "sign-in": spec.screens["sign-in"] };
  const { files, packages } = compose(spec, catalog);
  expect(Object.keys(files).filter((file) => file.startsWith("src/ui/form/"))).toEqual(["src/ui/form/form.tsx"]);
  expect(packages).not.toHaveProperty("react-day-picker");
  expect(Object.keys(files)).not.toContain("src/structures/app-shell.tsx");
});

test("generated screens only import React and the catalog, which is all the preview can load", () => {
  for (const id of ["assistant", "customers", "sales-dashboard"]) {
    const { files } = compose(kit(id), catalog);
    for (const [path, source] of Object.entries(files)) if (path.startsWith("src/screens/") || path === "src/App.tsx") expect([...source.matchAll(/from "([^"]+)"/g)].map((match) => match[1]).filter((name) => name !== "react" && !name.startsWith("@/"))).toEqual([]);
  }
});

test.each(["//evil.example", "http://example.com/a", "https://example.com/a?key=1", "https://user:pass@example.com", "javascript:alert(1)", "/a b", 3])("refuses the agent address %s", (endpoint) => {
  const spec = structuredClone(kit("assistant"));
  spec.screens.assistant.zones.conversation[0].endpoint = endpoint;
  expect(validate(spec, catalog).map((item) => item.path).join()).toContain("endpoint");
});

test("an assistant with an address leaves the sample answers and unused Markdown out", () => {
  const spec = structuredClone(kit("assistant"));
  expect(Object.keys(compose(spec, catalog).files)).toContain("src/lib/sample-agent.ts");
  Object.assign(spec.screens.assistant.zones.conversation[0], { endpoint: "/api/agent", features: [] });
  const { files, packages } = compose(spec, catalog);
  expect(Object.keys(files)).not.toContain("src/lib/sample-agent.ts");
  expect(packages).not.toHaveProperty("react-markdown");
});

test("extras of the app only enter when they are asked for", () => {
  const names = { command: "cmdk", toast: "sonner", resize: "react-resizable-panels", motion: "motion" };
  const spec = { ...kit("customers"), features: [] as string[] };
  for (const name of Object.values(names)) expect(compose(spec, catalog).packages).not.toHaveProperty(name);
  for (const [feature, name] of Object.entries(names)) {
    const { packages } = compose({ ...spec, features: [feature] }, catalog);
    expect(Object.values(names).filter((other) => other in packages), feature).toEqual([name]);
  }
  expect(validate({ ...spec, features: ["comand"] }, catalog)[0]).toMatchObject({ path: "spec.features[0]", fix: expect.stringContaining('Did you mean "command"') });
});

test("every element has a story, or an example that is checked and drawn", () => {
  const stories = readdirSync("stories").map((file) => readFileSync(`stories/${file}`, "utf8")).join("\n");
  for (const { id, level, export: name, example } of Object.values(catalog.items) as any[]) if (level === "element" && !example) {
    const story = id.split("-").map((part: string) => part[0].toUpperCase() + part.slice(1)).join("");
    expect(stories, name).toContain(`export const ${story} = `);
  }
});

test("a dashboard sees what another screen changes", () => {
  const spec = people();
  spec.screens.board = { title: "Board", structure: "dashboard", data: "customers", zones: { metrics: [{ use: "metric-row", metrics: [{ label: "Customers", count: true }] }] } };
  expect(compose(spec, catalog).files["src/screens/board.tsx"]).toContain("useRecords(");
  expect(compose(base(), catalog).files["src/screens/sales.tsx"]).toContain("useCsv(");
});

test("texts of the spec cannot become code", () => {
  const evil = '"}/><script>alert(1)</script>{`${x}`}\\ \n';
  const spec = base();
  spec.name = evil;
  spec.screens.sales.title = evil;
  spec.screens.sales.zones.charts[0].title = evil;
  spec.screens.sales.zones.table[0].title = evil;
  spec.data.sales.fields.amount.label = evil;
  const { files } = compose(spec, catalog);
  expect(files["index.html"]).not.toContain("<script>alert");
  expect(files["src/screens/sales.tsx"]).toContain(`<PageHeader title={${JSON.stringify(evil)}}`);
  expect(JSON.parse(files["package.json"]).name).toMatch(/^[a-z0-9-]+$/);
});

test("brand color stays readable in light and dark", () => {
  for (const primary of ["#1F6C9F", "#000000", "#FFFFFF", "#FFE600", "#0000FF", "#7A1F1F", "#777777"]) {
    const spec = base();
    spec.theme.primary = primary;
    const { files, warnings } = compose(spec, catalog);
    const value = (name: string) => files["src/styles/brand.css"].match(new RegExp(`${name}: (#\\w+)`))![1];
    expect(contrast(value("--brand"), value("--brand-foreground")), primary).toBeGreaterThanOrEqual(4.5);
    expect(contrast(value("--brand-dark"), value("--brand-dark-foreground")), primary).toBeGreaterThanOrEqual(4.5);
    expect(contrast(value("--brand-dark"), "#1b1b1b"), primary).toBeGreaterThanOrEqual(4.5);
    expect(warnings.length > 0, primary).toBe(contrast(primary, "#ffffff") < 3);
  }
});

test("Portuguese labels come with a Portuguese locale", () => {
  const spec = base();
  spec.format = { locale: "pt-BR", currency: "BRL" };
  expect(compose(spec, catalog).files["src/locale.ts"]).toContain("Exportar CSV");
  expect(compose(base(), catalog).files["src/locale.ts"]).not.toContain("labels");
});
