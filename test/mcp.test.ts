import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { kit, loadCatalog } from "../composer/catalog.mjs";
import orders from "../examples/orders.json";
import { afterAll, beforeAll, expect, test } from "vitest";

const root = mkdtempSync(join(tmpdir(), "nowhere-ui-mcp-"));
const client = new Client({ name: "test", version: "1" });
const call = async (name: string, args: Record<string, unknown> = {}) => {
  const result = await client.callTool({ name, arguments: args });
  const text = (result.content as { text: string }[])[0].text;
  return { error: Boolean(result.isError), text, data: result.isError ? null : JSON.parse(text) };
};

test.each(["vue","nuxt"])("MCP exposes the native %s catalog without arbitrary file reads", async target=>{
  const parts=Object.keys(loadCatalog().items);
  const args={target,parts,prefix:target==="vue"?"src/":"app/"};
  const plan=await call("plan_ui",args);
  expect(Object.keys(plan.data.entries)).toHaveLength(154);
  const file=plan.data.entries["color-wheel"];
  expect(file).toBe(args.prefix+"components/nowhere/NowhereColorWheel.vue");
  const source=await call("plan_ui",{...args,file});
  expect(source.data.source).toContain("conic-gradient");
  expect((await call("plan_ui",{...args,file:"../private"})).error).toBe(true);
});

test.each(["android","ios"])("MCP returns the editable %s page for a portable spec",async target=>{
  const args={target,spec:orders};
  const plan=await call("export_application",args);
  expect(plan.error).toBe(false);
  const file=plan.data.screens[1].file;
  const source=await call("export_application",{...args,file});
  expect(source.data.source).toContain(target==="ios"?"Toggle(":"Switch(");
  expect(source.data.source).toContain("Order preferences");
});

test("Next inspection stays local and returns no private package fields", async () => {
  mkdirSync(join(root, "existing/app"), { recursive: true });
  writeFileSync(join(root, "existing/package.json"), JSON.stringify({ name: "private-example", dependencies: { next: "16", react: "19" } }));
  writeFileSync(join(root, "existing/tsconfig.json"), "{}");
  const result = await call("inspect_next", { folder: "existing", parts: ["button"] });
  expect(result.data.routes).toEqual(["app"]);
  expect(result.text).not.toContain("private-example");
  expect(existsSync(join(root, "existing/components"))).toBe(false);
  expect((await call("inspect_next", { folder: ".." })).error).toBe(true);
  expect((await call("plan_next", { parts: ["button"] })).data.entries).toEqual(result.data.entries);
});

test("inspect-only mode offers only review and planning tools", async () => {
  const reader = new Client({ name: "reader", version: "1" });
  try {
    await reader.connect(new StdioClientTransport({ command: process.execPath, args: [fileURLToPath(new URL("../composer/cli.mjs", import.meta.url)), "mcp", "--inspect-only"], cwd: root }));
    expect((await reader.listTools()).tools.map(t => t.name).sort()).toEqual(["audit_source", "export_application", "inspect_next", "inspect_ui", "plan_next", "plan_ui", "render_screen"]);
    expect((await reader.callTool({ name: "audit_source", arguments: { folder: ".." } })).isError).toBe(true);
  } finally { await reader.close(); }
}, 60000);

// The real server, over the same channel an AI client uses.
beforeAll(() => client.connect(new StdioClientTransport({ command: process.execPath, args: [fileURLToPath(new URL("../composer/cli.mjs", import.meta.url)), "mcp"], cwd: root })), 60_000);
afterAll(async () => { await client.close(); rmSync(root, { recursive: true, force: true }); });

test("from a search to a project on disk", async () => {
  expect((await call("search_parts", { query: "reorder rows" })).data[0].id).toBe("table");
  expect((await call("describe_part", { id: "table", source: true })).data.source).toContain("export function Table");
  const { data: spec } = await call("get_kit");
  const args = { spec, target:"vue", full:true };
  const plan = await call("export_application", args);
  expect(plan.data.items).toBe(154);
  expect(plan.data.files).toContain("application.json");
  expect((await call("export_application", {...args,file:"package.json"})).data.source).toContain('"vue"');
  expect((await call("export_application", {...args,file:"../private"})).error).toBe(true);
  const configured = (await call("configure_performance", { spec, options: { shareReads: false } })).data;
  expect(configured.spec.performance.shareReads).toBe(false);
  expect((await call("configure_performance", { spec: configured.spec, reset: true })).data.resolved.shareReads).toBe(true);
  spec.screens.sales.zones.table[0].features = ["sort", "drag"];
  const checked = (await call("check_spec", { spec })).data;
  expect(checked.valid).toBe(false);
  expect(checked.problems[0].message).toContain("cannot be used together");
  spec.screens.sales.zones.table[0].features = ["drag"];
  expect((await call("check_spec", { spec })).data.valid).toBe(true);
  expect((await call("create_project", { folder: "shop", spec })).error).toBe(false);
  expect(existsSync(join(root, "shop/src/ui/table/drag.tsx"))).toBe(true);

  spec.screens.sales.zones.table[0].features = [];
  expect((await call("apply_project", { folder: "shop", spec, preview: true })).data.removed).toContain("src/ui/table/drag.tsx");
  expect(existsSync(join(root, "shop/src/ui/table/drag.tsx"))).toBe(true);
  await call("apply_project", { folder: "shop", spec });
  expect(existsSync(join(root, "shop/src/ui/table/drag.tsx"))).toBe(false);
});

test("from a CSV file to a changed project", async () => {
  writeFileSync(join(root, "orders.csv"), "Day;City;Total\n31/01/2026;Recife;R$ 1.234,50\n01/02/2026;Recife;R$ 10,00\n02/02/2026;Natal;R$ 7,25\n03/02/2026;Natal;R$ 8,00\n");
  const made = (await call("create_project", { folder: "orders", csv: "orders.csv" })).data;
  expect(made.spec.data.orders.fields).toMatchObject({ Day: { type: "date" }, City: { options: ["Natal", "Recife"] }, Total: { type: "number", format: "currency" } });
  expect(readFileSync(join(root, "orders/public/data/orders.csv"), "utf8")).toContain("2026-01-31,Recife,1234.5");

  const wrong = await call("change_project", { folder: "orders", changes: [{ op: "set", path: "screens.orders.zones.charts[0].form", value: "bar" }] });
  expect(wrong.error).toBe(true);
  const [{ path }] = JSON.parse(wrong.text).problems;
  expect((await call("change_project", { folder: "orders", changes: [{ op: "set", path, value: "line" }] })).data.written).toContain("src/ui/chart/line.tsx");
  expect((await call("add_screen", { folder: "orders", structure: "list-detail" })).data.screen).toBe("orders-registros");
  const now = (await call("read_project", { folder: "orders" })).data;
  expect(now.spec.screens.orders.zones.charts[0].form).toBe("line");
  expect(now.pending.written).toBeUndefined();
  // The data is still there after two changes.
  expect(readFileSync(join(root, "orders/public/data/orders.csv"), "utf8")).toContain("1234.5");
});

test("resources and prompts", async () => {
  const text = async (uri: string) => JSON.parse(((await client.readResource({ uri })).contents[0] as { text: string }).text);
  expect((await text("nowhere://schema")).title).toBe("nowhere.json");
  expect((await client.listResources()).resources.map(({ uri }) => uri)).toContain("nowhere://kits/customers");
  expect(JSON.stringify(await client.getPrompt({ name: "build-app", arguments: { idea: "Stock" } }))).toContain("Stock");
});

test("does not write outside its folder", async () => {
  const { data: spec } = await call("get_kit");
  expect(await call("create_project", { folder: "x", csv: "../secret.csv" })).toMatchObject({ error: true, text: expect.stringContaining("outside") });
  expect(await call("create_project", { folder: "x", csv: "orders/package.json" })).toMatchObject({ error: true, text: expect.stringContaining("not a CSV") });
  for (const folder of ["../escape", tmpdir()]) expect(await call("create_project", { folder, spec })).toMatchObject({ error: true, text: expect.stringContaining("outside") });
});
test("local inventory reads names only, respects the root and produces reversible steps", async () => {
  writeFileSync(join(root, "Button.tsx"), "private text");
  const scan = await call("audit_project", { folder: "." });
  expect(scan.data.inventory.matches).toContainEqual(expect.objectContaining({ id: "button" }));
  expect(scan.text).not.toContain("private text");
  expect((await call("migration_plan", { folder: ".." })).error).toBe(true);
  const { data } = await call("migration_plan", { parts: ["Button", "private-widget"] });
  expect(data.keep).toEqual(["private-widget"]);
  expect(data.steps[0].rollback).toContain("Button");
});

test("generate an editable demo from a combo and reject conflicting row order", async () => {
  const { model } = (await call("get_combo", { id: "manual-priority" })).data;
  expect((await call("create_project", { folder: "queue", spec: model })).error).toBe(false);
  expect(existsSync(join(root,"queue/src/ui/table/drag.tsx"))).toBe(true);
  expect(existsSync(join(root,"queue/public/data/customers.csv"))).toBe(true);
  model.screens.customers.zones.list[0].features.push("sort");
  expect((await call("check_spec", { spec:model })).data.valid).toBe(false);
});

test("portable plans match local React Native inspection", async () => {
  mkdirSync(join(root, "native/src"), {recursive:true});
  writeFileSync(join(root, "native/package.json"), JSON.stringify({dependencies:{react:"19","react-native":"0.82"}}));
  const selection = {target:"react-native",parts:["button","disclosure"]};
  const local = await call("inspect_ui", {...selection, folder:"native"});
  const portable = await call("plan_ui", {...selection, prefix:"src/"});
  expect(local.data.entries.button).toBe("src/components/nowhere/NowhereButton.tsx");
  expect(portable.data.entries).toEqual(local.data.entries);
  expect(existsSync(join(root, "native/src/components"))).toBe(false);
});

test("render_screen returns a portable Vue component without writes",async ()=>{
  const response = await call("render_screen", {target:"vue",screen:{"version":1,"title":"Contact","language":"en","accent":"#154b80","blocks":[{"type":"text","text":"How can we help?"},{"type":"input","label":"Name","id":"name"},{"type":"disclosure","label":"Details","text":"Your app handles this request."},{"type":"button","label":"Continue","id":"continue"}]}});
  expect(response.data.code).toContain("defineEmits");
  expect(existsSync(join(root,"NowhereScreen.vue"))).toBe(false);
});

test("interactive combos preserve scenarios over MCP", async () => {
  const first = await call("get_combo", {id:"simulator"});
  expect(first.error).toBe(false);
  const next = await call("run_combo", {id:"lab", state:first.data.state, action:"capture"});
  expect(next.data.state.history).toEqual([60]);
  expect((await call("run_combo", {id:"lab", action:"solve"})).error).toBe(true);
});

test("draft links preserve the layout without network access",async()=>{
 const orders=kit("company-site");
 const link="nowhere-ui://draft/v1/"+Buffer.from(JSON.stringify(orders)).toString("base64url");
 expect((await call("read_draft_link",{link})).data).toEqual({spec:orders,includesCSV:false});
 expect((await call("read_draft_link",{link:"https://example.org"})).error).toBe(true);
});
