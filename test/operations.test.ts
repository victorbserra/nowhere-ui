import addFormats from "ajv-formats";
import { Ajv2020 } from "ajv/dist/2020.js";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, describe, expect, test } from "vitest";
import { kit, kits, loadCatalog } from "../composer/catalog.mjs";
import { compose, validate } from "../composer/compose.mjs";
import { readCsv } from "../composer/csv.mjs";
import { addScreen, edit, explain, search } from "../composer/edit.mjs";
import { specFromCsv } from "../composer/project.mjs";
import { schema } from "../composer/schema.mjs";

const catalog = loadCatalog();
const structures = Object.keys(catalog.items).filter((id) => catalog.items[id].zones);

test("search finds a part by what people call it", () => {
  const expected = { "let people pick a date": "date", dropdown: "select", modal: "dialog", "undo notification": "toast", kpis: "metric", "upload spreadsheet": "import-data", "login page": "auth", "reorder rows by dragging": "table", chatbot: "conversation", crud: "list-detail" };
  for (const [query, id] of Object.entries(expected)) expect(search(query, catalog).slice(0, 3).map((part) => part.id), query).toContain(id);
  expect(search("zzz", catalog)).toEqual([]);
  expect(search("", catalog)).toHaveLength(Object.keys(catalog.items).length);
});

test("everything that goes in a screen has an example that comes from a kit", () => {
  for (const id of structures) expect(explain(id, catalog, kits().map(kit)).example, id).toBeTruthy();
  expect(explain("chart-card", catalog, kits().map(kit))).toMatchObject({ goesIn: ["anywhere in a page", "dashboard.charts"], example: { use: "chart-card" } });
  expect(() => explain("tabel", catalog)).toThrow('Did you mean "table"');
});

describe("schema", () => {
  const check = addFormats(new Ajv2020({ strict: true, strictTypes: false, strictRequired: false }), ["uri"]).compile(schema(catalog));
  test("accepts the kits and every starter", () => {
    for (const id of kits()) expect(check(kit(id)), JSON.stringify(check.errors)).toBe(true);
    let spec = { ...kit("customers"), $schema: "./nowhere.schema.json" };
    for (const structure of structures) spec = addScreen(spec, { structure }, catalog).spec;
    expect(validate(spec, catalog)).toEqual([]);
    expect(check(spec), JSON.stringify(check.errors)).toBe(true);
  });
  test("knows every option the validator knows", () => {
    // Takes one key at a time out of real specs, or misspells it. Both must refuse the same ones.
    const rules = /Unknown property|^Required|Needs at least/;
    let compared = 0;
    for (const id of kits()) {
      const base = kit(id);
      const visit = (node: any, path: (string | number)[]) => {
        if (typeof node !== "object" || node === null) return;
        for (const key of Object.keys(node)) {
          for (const wrong of [false, true]) {
            const spec = structuredClone(base);
            const parent = path.reduce((at, step) => at[step], spec);
            if (Array.isArray(parent)) continue;
            const value = parent[key];
            delete parent[key];
            if (wrong) parent[`${key}zz`] = value;
            const problems = validate(spec, catalog);
            if (problems.length && !problems.some(({ message }) => rules.test(message))) continue;
            if (!problems.length || problems.every(({ message }) => rules.test(message))) { compared++; expect(check(spec), `${id} ${[...path, key].join(".")} ${wrong} ${JSON.stringify(problems)}`).toBe(problems.length === 0); }
          }
          visit(node[key], [...path, key]);
        }
      };
      visit(base, []);
    }
    expect(compared).toBeGreaterThan(100);
  });
});

describe("edit", () => {
  const spec = kit("sales-dashboard");
  test("changes a copy, by the paths of the problems", () => {
    const next = edit(spec, [
      { op: "set", path: "spec.theme.primary", value: "#0A7A5A" },
      { op: "insert", path: "screens.sales.zones.metrics[0].metrics[0]", value: { label: "First", count: true } },
      { op: "move", path: "screens.sales.zones.charts[1]", to: 0 },
      { op: "remove", path: "screens.sales.zones.table.0.features[0]" },
      { op: "insert", path: "features", value: "command" },
    ]);
    expect(next.theme.primary).toBe("#0A7A5A");
    expect(next.screens.sales.zones.metrics[0].metrics.map(({ label }: any) => label)[0]).toBe("First");
    expect(next.screens.sales.zones.charts[0].form).toBe("bar");
    expect(next.screens.sales.zones.table[0].features).toEqual(["sort", "paginate", "columns", "summary", "stack", "export"]);
    expect(next.features).toEqual(["command"]);
    expect(spec).toEqual(kit("sales-dashboard"));
    expect(validate(next, catalog)).toEqual([]);
  });
  test.each([
    [{ op: "set", path: "__proto__.x", value: 1 }, "not allowed"],
    [{ op: "set", path: "a.constructor.prototype.x", value: 1 }, "not allowed"],
    [{ op: "remove", path: "screens.sale" }, 'Did you mean "sales"'],
    [{ op: "remove", path: "screens.sales.zones.charts[9]" }, "The list has 2"],
    [{ op: "set", path: "screens..sales", value: 1 }, "is not a path"],
    [{ op: "set", path: "name.first", value: 1 }, "has nothing inside"],
    [{ op: "set", path: "screens.sales.zones.charts.first", value: 1 }, "should be a position"],
    [{ op: "move", path: "screens.sales.zones.charts[0]", to: 5 }, "must be from 0 to 1"],
  ] as const)("%j is refused", (change, message) => {
    expect(() => edit(spec, [change as any])).toThrow(message);
    expect(({} as any).x).toBeUndefined();
  });
});

describe("csv", () => {
  const fields = (text: string, options = {}) => readCsv(text, "my file.csv", options);
  test("works out types, and writes the values the way the screens read them", () => {
    const { id, source, text, currency, notes } = fields("Código;Preço (R$);Data;Loja;Livre\n001;R$ 1.234,56;31/12/2025;A;x, y\n002;R$ 0,50;01/02/2026;B;\n003;-3;02/02/2026;A;z\n004;7;03/02/2026;B;w\n");
    expect([id, currency, notes]).toEqual(["my-file", "BRL", []]);
    expect(source.fields).toEqual({ Código: { type: "text" }, "Preço R": { type: "number", format: "currency", label: "Preço (R$)" }, Data: { type: "date" }, Loja: { type: "text", options: ["A", "B"] }, Livre: { type: "text" } });
    expect(text.split("\n").slice(0, 3)).toEqual(["Código,Preço R,Data,Loja,Livre", '001,1234.56,2025-12-31,A,"x, y"', "002,0.5,2026-02-01,B,"]);
  });
  test("says when a date or a number could be two things", () => {
    const text = "when,total\n03/04/2026,\"1,234\"\n05/06/2026,\"2,500\"\n";
    const guess = fields(text);
    expect(guess.source.fields.when.type).toBe("text");
    expect(guess.notes.join()).toMatch(/dmy or mdy.*Check them/s);
    expect(guess.text).toContain("1234");
    expect(fields(text, { dates: "mdy" }).text).toContain("2026-03-04");
    expect(fields(text, { dates: "dmy" }).text).toContain("2026-04-03");
  });
  test("strange headers and files", () => {
    expect(Object.keys(fields("2024,,__proto__,rowId\n1,2,3,4\n").source.fields)).toEqual(["Column 2024", "Column 2", "Column proto__", "Column rowId"]);
    expect(() => fields("a,a\n1,2\n")).toThrow('more than one column named "a"');
    expect(() => fields("only a header\n")).toThrow("at least one row");
    expect(readCsv(Uint8Array.from([0x4e, 0xe3, 0x6f, 10, 49, 10]), "x.csv").source.fields).toHaveProperty("Não");
  });
  test("starts in the language of the money, without two screens of the same name", () => {
    const { spec } = specFromCsv("Data;Loja;Valor\n31/01/2026;A;R$ 1,50\n01/02/2026;B;R$ 2,00\n02/02/2026;A;R$ 2,00\n03/02/2026;B;R$ 2,00\n", "vendas.csv", catalog, { structures: ["dashboard", "list-detail"] });
    expect(spec.format).toEqual({ locale: "pt-BR", currency: "BRL" });
    expect(Object.values<any>(spec.screens).map(({ title }) => title)).toEqual(["Vendas", "Vendas: registros"]);
    expect(spec.screens.vendas.zones.charts.map(({ title }: any) => title)).toEqual(["Valor por mês", "Valor por loja"]);
  });
  test("any file gives a valid app", () => {
    for (const text of ["a\n1\n", "id,year\n1,2020\n2,2021\n", "name,note\nAna,\nBia,\n", "2024,,x\n1,2,3\n", 'q"uote,<b>\n1,2\n'.replace('q"', "q"), "Records\n5\n"]) {
      const { spec } = specFromCsv(text, "9 things.csv", catalog, { structures: ["dashboard", "list-detail", "wizard"] });
      expect(validate(spec, catalog), text).toEqual([]);
      compose(spec, catalog);
    }
  });
});

describe("command line", () => {
  const root = mkdtempSync(join(tmpdir(), "nowhere-ui-cli-"));
  afterAll(() => rmSync(root, { recursive: true, force: true }));
  const run = (args: string[], cwd = root) => spawnSync(process.execPath, [fileURLToPath(new URL("../composer/cli.mjs", import.meta.url)), ...args], { cwd, encoding: "utf8" });
  const json = (args: string[], cwd?: string) => { const { stdout, status } = run([...args, "--json"], cwd); return { status, ...JSON.parse(stdout) }; };

  test("from a CSV file to a changed project", () => {
    writeFileSync(join(root, "sales.csv"), "date,shop,total\n2026-01-31,A,10\n2026-02-01,B,20\n2026-02-02,A,5\n2026-02-03,B,1\n");
    expect(json(["create", "shop", "--data", "sales.csv", "--preview"])).toMatchObject({ ok: true, preview: true, next: [] });
    expect(existsSync(join(root, "shop"))).toBe(false);
    expect(json(["create", "shop", "--data", "sales.csv"])).toMatchObject({ ok: true, next: ["cd shop", "npm install", "npm run dev"] });
    const shop = join(root, "shop");
    const lock = readFileSync(join(shop, "nowhere.lock.json"), "utf8");
    expect(json(["set", "theme.primary", "#0A7A5A", "--preview"], shop).written).toEqual(["src/styles/brand.css"]);
    expect(readFileSync(join(shop, "nowhere.lock.json"), "utf8")).toBe(lock);
    expect(json(["set", "theme.primary", "#0A7A5A"], shop).written).toEqual(["src/styles/brand.css"]);
    expect(json(["add-screen", "list-detail", "--title", "Orders"], shop)).toMatchObject({ screen: "orders" });
    expect(json(["unset", "screens.sales.zones.charts"], shop).removed).toContain("src/ui/chart/chart.tsx");
    expect(json(["check"], shop).written).toEqual([]);
    expect(readFileSync(join(shop, "public/data/sales.csv"), "utf8")).toContain("2026-01-31,A,10");
    // The same file again would hide which one is right.
    expect(json(["add-screen", "dashboard", "--data", "../sales.csv"], shop)).toMatchObject({ ok: false, status: 1 });
  }, 30_000);

  test("errors say what to do, and scripts can read them", () => {
    expect(json(["set", "theme.primary", "red"], join(root, "shop"))).toMatchObject({ ok: false, status: 1, problems: [{ path: "spec.theme.primary" }] });
    expect(json(["serch", "x"])).toMatchObject({ ok: false, error: expect.stringContaining('Did you mean "search"') });
    expect(json(["create", "y", "--wrong"])).toMatchObject({ ok: false, status: 1 });
    expect(run(["create", "y", "--data", "missing.csv"]).stderr).toContain("missing.csv");
    expect(JSON.parse(run(["mcp", "--config"]).stdout).mcpServers["nowhere-ui"].args[1]).toBe("mcp");
  }, 30_000);
});
