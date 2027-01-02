import { readFileSync } from "node:fs";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { afterAll, beforeAll, expect, test } from "vitest";
import { createHandler, serve } from "../composer/serve.mjs";

const at = "http://127.0.0.1:4391";
let server: import("node:http").Server;
beforeAll(async () => { server = await serve(4391); });
afterAll(() => { server.closeAllConnections(); server.close(); });
const ask = async (name: string, body: unknown, headers = {}) => {
  const answer = await fetch(`${at}/v1/${name}`, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: typeof body === "string" ? body : JSON.stringify(body) });
  return { status: answer.status, version: answer.headers.get("nowhere-ui-version"), data: await answer.json() as any };
};

test("from a situation to the files, by the API", async () => {
  const { data: { combos } } = await ask("find_combos", { situation: "the team updates orders all day" });
  expect(combos[0].id).toBe("team-updates-records");
  const { data: { model } } = await ask("get_combo", { id: "team-updates-records", apply: [3] });
  expect(model.screens.orders.zones.list[0].features).toContain("virtualize");
  expect((await ask("plan_next", { parts: ["deferred-panel"], src: true })).data.entries["deferred-panel"]).toBe("src/components/nowhere/lib/use-deferred-panel.ts");
  expect((await ask("render_screen", {target:"html",screen:{"version":1,"title":"Contact","language":"en","accent":"#154b80","blocks":[{"type":"text","text":"How can we help?"},{"type":"input","label":"Name","id":"name"},{"type":"disclosure","label":"Details","text":"Your app handles this request."},{"type":"button","label":"Continue","id":"continue"}]}})).data.code).toContain("<h1>Contact</h1>");
  const tuned = await ask("configure_performance", { spec: model, options: { readAttempts: 1, prefetch: false } });
  expect(tuned.data.spec.performance).toEqual({ readAttempts: 1, prefetch: false });
  expect((await ask("configure_performance", { spec: model, options: { readAttempts: 9 } })).status).toBe(400);
  const checked = await ask("check_spec", { spec: model });
  expect(checked).toMatchObject({ status: 200, version: JSON.parse(readFileSync("package.json","utf8")).version, data: { valid: true } });
  const made = await ask("make_project", { spec: model });
  expect(made.data.files["src/screens/orders.tsx"]).toContain("useServerRecords");
  expect((await ask("preview_file", { spec: model, path: "../../secret" })).status).toBe(400);
});

test("a problem comes with its path and its fix, and nothing of the server", async () => {
  const wrong = await ask("change_spec", { spec: { version: 1 }, changes: [{ op: "set", path: "name", value: 3 }] });
  expect(wrong.status).toBe(400);
  expect(wrong.data.problems[0]).toHaveProperty("path");
  expect((await ask("find_combos", { situation: "x", other: 1 })).status).toBe(400);
  expect((await ask("find_combos", "{")).status).toBe(400);
  expect((await ask("find_combos", JSON.stringify({ situation: "x".repeat(70_000) }))).status).toBe(413);
  expect((await ask("constructor", {})).status).toBe(404);
  expect((await fetch(`${at}/v1/get_kit`, { method: "POST", headers: { "content-type": "application/json", origin: "https://evil.example" }, body: "{}" })).status).toBe(403);
});

test("the MCP has the same answers as the API, and leaves out what is too long", async () => {
  const client = new Client({ name: "test", version: "1" });
  await client.connect(new StreamableHTTPClientTransport(new URL(`${at}/mcp`)));
  const names = (await client.listTools()).tools.map(({ name }) => name);
  expect(names).toContain("find_combos");
  expect(names).not.toContain("make_project");
  const { content } = await client.callTool({ name: "get_combo", arguments: { id: "public-ai-tool" } }) as any;
  expect(JSON.parse(content[0].text)).toEqual((await ask("get_combo", { id: "public-ai-tool" })).data);
  await client.close();
  const contract = await (await fetch(`${at}/openapi.json`)).json() as any;
  expect(Object.keys(contract.paths)).toEqual(expect.arrayContaining([...names, "make_project"].map((name) => `/v1/${name}`)));
});

test("each one has a limit of their own", async () => {
  const handle = createHandler({ perMinute: 2, client: (request: Request) => request.headers.get("x-who") ?? "" });
  const go = async (who: string) => (await handle(new Request("https://site.example/openapi.json", { headers: { "x-who": who } }))).status;
  expect([await go("a"), await go("a"), await go("a"), await go("b")]).toEqual([200, 200, 429, 200]);
  const inside = createHandler({ base: "/api/ui" });
  expect((await inside(new Request("https://site.example/api/ui/openapi.json"))).status).toBe(200);
});
test("reviews use observed evidence, identify regressions and report incomplete captures", async () => {
  const sample = { parts: ["Sheet","table"], context:"public", metrics:{ initialKiB:{observed:104,baseline:100,budget:120} },
    controls:[{id:"menu", role:"button", name:"", focusVisible:false, width:18, textClipped:true}] };
  const { data } = await ask("audit_project", sample);
  expect(data.issues[0].priority).toBe(0);
  expect(data.missing).toContain("metrics.cls");
  expect(data.inventory.packages).toHaveLength(11);
  expect(data.inventory.packages.every((p: any) => p.demos.length)).toBe(true);
  expect(data.inventory.dragAndDrop[0].demos).toContain("manual-priority");
  expect((await ask("design_review",sample)).data.issues).toHaveLength(2);
  expect((await ask("performance_plan",sample)).data.issues[0].priority).toBe(2);
  expect((await ask("accessibility_review",sample)).data.issues).toHaveLength(2);
  expect((await ask("recommend_improvements",sample)).data.actions).toEqual(data.issues);
  expect((await ask("reuse_analysis",{folder:"."})).status).toBe(400);
  const frame={viewport:[390,844],state:"open",theme:"light",locale:"en",route:"home",fixture:"demo",count:2,image:"a".repeat(64),controls:"b".repeat(64)};
  const compare = async (after: unknown[]) => (await ask("visual_parity",{before:[frame],after})).data.status;
  expect(await compare([frame])).toBe("match");
  expect(await compare([{...frame,count:3}])).toBe("changed");
  expect(await compare([{...frame,image:"c".repeat(64)}])).toBe("changed");
  expect(await compare([{...frame,controls:"a".repeat(64)}])).toBe("changed");
  expect(await compare([{...frame,locale:"pt"}])).toBe("incomplete");
  expect(await compare([{...frame,image:undefined}])).toBe("incomplete");
  expect(await compare([])).toBe("incomplete");
  expect((await ask("visual_parity",{before:[frame,frame],after:[]})).status).toBe(400);
});

test("stateless sample links are size limited and decoded without fetching",async()=>{
 const spec=JSON.parse(readFileSync("catalog/kits/company-site/nowhere.json","utf8"));
 const link="nowhere-ui://draft/v1/"+Buffer.from(JSON.stringify(spec)).toString("base64url");
 expect((await ask("read_draft_link",{link})).data.spec).toEqual(spec);
 expect((await ask("read_draft_link",{link:link+"a".repeat(32769)})).status).toBe(400);
});
