// Writes one project with every kind of screen the Composer can produce, to be checked by tsc:
//   node test/generated.mjs && tsc -p .tmp/generated
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { kit, loadCatalog } from "../composer/catalog.mjs";
import { compose } from "../composer/compose.mjs";
import { takeApart } from "../composer/page.mjs";

const root = fileURLToPath(new URL("../.tmp/generated", import.meta.url));
const catalog = loadCatalog();
const spec = kit("sales-dashboard");
const base = spec.screens.sales;
const variant = (id, change) => { const screen = structuredClone(base); change(screen.zones, screen); spec.screens[id] = screen; };

for (const zone of Object.keys(base.zones)) {
  variant(`without-${zone}`, (zones) => { delete zones[zone]; });
  variant(`only-${zone}`, (zones) => { for (const other of Object.keys(zones)) if (other !== zone) zones[other] = []; });
}
const features = Object.entries(catalog.items.table.features);
for (const [name] of features) variant(`table-${name}`, (zones) => { zones.table[0].features = [name]; });
variant("table-most", (zones) => { zones.table[0].features = ["filter", "select", "drag", "paginate", "export"]; });
variant("table-plain", (zones) => { delete zones.table[0].features; });
variant("choices-only", (zones) => { delete zones.filters[0].period; });
variant("period-only", (zones) => { delete zones.filters[0].choices; });
variant("line", (zones) => { zones.charts[0].form = "line"; });
variant("bars-only", (zones) => { zones.charts.shift(); });
variant("empty", (zones, screen) => { screen.zones = {}; delete screen.description; });
variant("quotes", (zones, screen) => { screen.title = 'A "quoted" {title} <b>\n'; zones.charts[0].title = 'It\'s "one" & {two}'; zones.table[0].title = "Back\\slash"; });
const customers = kit("customers");
Object.assign(spec.data, customers.data);
Object.assign(spec.screens, customers.screens);
// Reads data that another screen changes.
spec.screens["customer-board"] = { title: "Board", structure: "dashboard", data: "customers", zones: { metrics: [{ use: "metric-row", metrics: [{ label: "Customers", count: true }] }] } };
const people = (id, change) => { const screen = structuredClone(customers.screens.customers); change(screen.zones, screen); spec.screens[id] = screen; };
people("people-plain", (zones) => { delete zones.filters; delete zones.list[0].features; });
people("people-drag", (zones) => { zones.list[0].features = ["drag", "select"]; });
people("people-period", (zones) => { zones.filters[0] = { use: "filter-bar", period: "since" }; });
spec.screens["other-settings"] = { title: "Other", structure: "settings", zones: { groups: [{ use: "settings-group", title: '2 "quoted" {things}', fields: { on: { type: "boolean", label: "On" }, day: { type: "date", label: "Day", required: true }, size: { type: "number", label: "Size", value: 2 } } }] } };
// Nothing to match by, and no list to go back to.
spec.screens["import-sales"] = { title: "Import", structure: "wizard", data: "sales", zones: { task: [{ use: "import-data" }] } };
spec.screens.assistant = kit("assistant").screens.assistant;
spec.screens["assistant-plain"] = { title: "Plain", structure: "assistant", zones: { conversation: [{ use: "conversation", greeting: "Hi", endpoint: "/api/agent" }] } };
// Every part that can go anywhere, with its own example, plus a part and code of the project.
spec.parts = { "price-calculator": { purpose: "Works out a price */ of a table", props: { title: { type: "text", required: true, note: "Shown */ first" }, size: { type: "choice", options: ["small", "large"] }, icon: { type: "icon" }, rows: { type: "list", of: { name: { type: "text", required: true }, value: { type: "number" } } }, children: { type: "parts" } } }, "empty-part": { purpose: "Nothing yet" }, "only-number": { purpose: "One number", props: { value: { type: "number", required: true } } } };
spec.screens.everything = { title: "Everything", structure: "page", zones: { content: [...Object.values(catalog.items).filter(({ example }) => example).map(({ example }) => example), { use: "price-calculator", title: "Table", size: "large", icon: "truck", rows: [{ name: "Oak", value: 2 }], children: [{ use: "text", text: "Inside {a} <b>" }] }, { use: "empty-part" }, { use: "only-number", value: 3 }] } };
spec.data.remote = { url: "/api/orders", refresh: 30, fields: { day: { type: "date" }, shop: { type: "text" }, total: { type: "number", format: "currency" } } };
spec.screens.remote = { title: "Remote", structure: "dashboard", data: "remote", zones: { metrics: [{ use: "metric-row", metrics: [{ label: "Total", sum: "total" }] }] } };
// Records that are changed on a server, read by two screens.
spec.data.live = { url: "/api/live", refresh: 30, fields: customers.data.customers.fields };
spec.screens.live = { ...structuredClone(customers.screens.customers), data: "live" };
spec.screens["live-steps"] = { ...structuredClone(customers.screens.register), data: "live" };
spec.screens["live-board"] = { title: "Live", structure: "dashboard", data: "live", zones: { metrics: [{ use: "metric-row", metrics: [{ label: "All", count: true }] }] } };
const mixed = (data) => [{ use: "grid", columns: 2, children: [{ use: "chart-card", data, title: `Bars of ${data}`, form: "bar", group: data === "remote" ? "shop" : "region", measure: { label: "Total", count: true } }, { use: "data-list", data, title: `List of ${data}`, columns: [data === "remote" ? "shop" : "region"] }, { use: "data-list", data, title: `Another of ${data}`, columns: [data === "remote" ? "day" : "date"], features: ["sort"] }] }];
spec.screens.mixed = { title: "Mixed", structure: "page", zones: { content: [{ use: "page-header", title: "Two sources" }, ...mixed("sales"), ...mixed("remote"), { use: "filter-bar", data: "remote", choices: ["shop"] }] } };
spec.screens["only-filter"] = { title: "Filter", structure: "page", zones: { content: [{ use: "filter-bar", data: "sales", period: "date" }] } };
spec.screens.apart = takeApart({ screens: { sales: base } }, "sales").screens.sales;
spec.components = Object.fromEntries(Object.values(catalog.items).map(({ id, features: all = {} }) => [id, Object.keys(all).filter((name) => !Object.keys(all[name].conflicts ?? {}).some((other) => Object.keys(all).indexOf(other) < Object.keys(all).indexOf(name)))]));
if (!process.argv.includes("--plain")) spec.features = Object.keys(catalog.items["app-shell"].features);
spec.format = { locale: "pt-BR", currency: "BRL" };

if (process.argv.includes("--site")) {
  spec.kind = "site";
  spec.areas = { work: { title: "Work", frame: "app" } };
  for (const screen of Object.values(spec.screens)) screen.area = "work";
  spec.screens = { home: { title: "Home", structure: "page", zones: { content: [{ use: "text", text: "Hi" }] } }, ...spec.screens };
}

rmSync(root, { recursive: true, force: true });
const { files, once } = compose(spec, catalog);
for (const [path, text] of Object.entries({ ...files, ...once })) {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), text);
}
console.log(`${Object.keys(spec.screens).length} screens in ${root}`);
