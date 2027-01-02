import addFormats from "ajv-formats";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, test } from "vitest";
import Ajv from "ajv/dist/2020.js";
import { kit, loadCatalog } from "../composer/catalog.mjs";
import { compose, validate } from "../composer/compose.mjs";
import { addScreen, explain, search } from "../composer/edit.mjs";
import { placeable, takeApart } from "../composer/page.mjs";
import { apply, change, create, newPart, openScreen } from "../composer/project.mjs";
import { schema } from "../composer/schema.mjs";

const catalog = loadCatalog();
const page = (...content: any[]): any => ({ version: 1, name: "Test", screens: { home: { title: "Home", structure: "page", zones: { content } } } });
const site = () => structuredClone(kit("company-site")) as any;
const home = (spec: any) => compose(spec, catalog).files["src/screens/home.tsx"];
const items = Object.values(catalog.items);

describe("a free page", () => {
  test("every part that can go anywhere has an example that works alone and inside any layout", () => {
    const parts = items.filter((item) => item.props);
    expect(parts.length).toBeGreaterThan(60);
    const accepts = addFormats(new Ajv({ strict: false }), ["uri"]).compile(schema(catalog));
    for (const item of parts) if (item.example || ["slider"].includes(item.id)) {
      const spec = page({ use: "grid", children: [{ use: "stack", children: [item.example] }] });
      expect(validate(spec, catalog), item.id).toEqual([]);
      expect(accepts(spec), `${item.id}: ${JSON.stringify(accepts.errors?.slice(0, 2))}`).toBe(true);
    } else throw new Error(`${item.id} has no example`);
  });

  test("the rules and the schema agree on what is wrong", () => {
    const accepts = addFormats(new Ajv({ strict: false }), ["uri"]).compile(schema(catalog));
    const wrong = [
      { use: "text" }, { use: "text", text: "" }, { use: "text", text: "x", colour: "red" }, { use: "grid", columns: 9, children: [{ use: "text", text: "x" }] }, { use: "stack", children: [] },
      { use: "icon", icon: "unicorn" }, { use: "link", text: "x", href: "javascript:alert(1)" }, { use: "progress", label: "x", value: 101 }, { use: "tabs", label: "x", items: [{ title: "one", content: [{ use: "text", text: "x" }] }] },
      { use: "cell", children: [{ use: "text", text: "a" }, { use: "text", text: "b" }] }, { use: "contact", email: "not an email" }, { use: "code", name: "../x" }, { use: "chart-card", title: "x" }, { use: "select" }, null, "text",
    ];
    for (const node of wrong) {
      expect(validate(page(node), catalog).length, JSON.stringify(node)).toBeGreaterThan(0);
      expect(accepts(page(node)), JSON.stringify(node)).toBe(false);
    }
  });

  test("problems point to the exact place and say how to fix it", () => {
    const [problem] = validate(page({ use: "grid", children: [{ use: "card", children: [{ use: "buton", text: "x" }] }] }), catalog);
    expect(problem).toMatchObject({ path: "spec.screens.home.zones.content[0].children[0].children[0].use", fix: expect.stringContaining('Did you mean "button"') });
    expect(validate(page({ use: "select" }), catalog)[0].fix).toContain('"use": "code"');
  });

  test("texts cannot become code", () => {
    const evil = '"}/><script>alert(1)</script>{`${x}`}\\ \n';
    const source = home(page({ use: "text", text: evil }, { use: "hero", title: evil }, { use: "list", items: [evil] }, { use: "faq", items: [{ question: evil, answer: evil }] }));
    expect(source).toContain(`<Text>{${JSON.stringify(evil)}}</Text>`);
    expect(source.replaceAll(JSON.stringify(evil), "")).not.toContain("alert");
  });

  test("never throws on garbage", () => {
    const walk = (node: any, visit: (parent: any, key: string) => void) => { for (const key of Object.keys(node)) { visit(node, key); if (node[key] && typeof node[key] === "object") walk(node[key], visit); } };
    const spec = site();
    spec.screens = { home: spec.screens.home };
    spec.site.footer = [];
    for (const wrong of [null, 7, "", [], {}, [null], [{}]]) walk(spec, (parent, key) => { const value = parent[key]; parent[key] = wrong; expect(() => validate(spec, catalog), `${key} = ${JSON.stringify(wrong)}`).not.toThrow(); parent[key] = value; });
  });

  test("two sources and a shared filter live on the same page", () => {
    const spec = { ...page({ use: "filter-bar", data: "sales", choices: ["region"] }, { use: "metric-row", data: "sales", metrics: [{ label: "Orders", count: true }] }, { use: "metric-row", data: "live", metrics: [{ label: "Total", sum: "total" }] }), data: { ...kit("sales-dashboard").data, live: { url: "/api/live", fields: { total: { type: "number" } } } } };
    const { files } = compose(spec, catalog);
    const source = files["src/screens/home.tsx"];
    expect(source).toContain('useCsv("data/sales.csv", SALES_FIELDS)');
    expect(source).toContain('useRemote("/api/live", LIVE_FIELDS)');
    expect(source).toContain("measure(salesRows");
    expect(source).toContain("measure(liveAll");
    expect(files).not.toHaveProperty("public/data/undefined");
  });

  test("a dashboard taken apart is the same thing, now free", () => {
    const apart = takeApart(kit("sales-dashboard"), "sales");
    expect(validate(apart, catalog)).toEqual([]);
    const before = compose(kit("sales-dashboard"), catalog);
    const after = compose(apart, catalog);
    expect(Object.keys(before.packages).filter((name) => !(name in after.packages))).toEqual([]);
    expect(() => takeApart(kit("customers"), "customers")).toThrow("Only a dashboard".toLowerCase());
  });

  test("gives advice without refusing", () => {
    const { warnings } = compose(page({ use: "row", children: [{ use: "button", text: "A", tone: "primary" }, { use: "button", text: "B", tone: "primary", href: "#nowhere" }] }), catalog);
    for (const part of ["no main title", "goes nowhere", "two primary", "#nowhere"]) expect(warnings.join("\n")).toContain(part);
  });

  test("the parts that need code are the only ones that cannot be placed", () => {
    expect(items.filter((item) => item.level === "element" && !placeable(item)).map(({ id }) => id).sort()).toMatchInlineSnapshot(`
      [
        "amount-input",
        "bottom-nav",
        "calendar",
        "chart",
        "checkbox",
        "code-input",
        "color-input",
        "color-wheel",
        "combobox",
        "command",
        "date",
        "dialog",
        "field",
        "file-upload",
        "form",
        "inline-edit",
        "input",
        "load-more",
        "message",
        "nav-menu",
        "number-input",
        "pagination",
        "period",
        "presence",
        "prompt",
        "radio-group",
        "range",
        "select",
        "skeleton",
        "slider",
        "sortable",
        "split-panel",
        "switch",
        "table",
        "tags-input",
        "textarea",
        "time-input",
        "toast",
        "toggle-group",
        "tool-call",
      ]
    `);
  });
});

describe("parts and code of the project", () => {
  const root = mkdtempSync(join(tmpdir(), "nowhere-ui-own-"));
  afterAll(() => rmSync(root, { recursive: true, force: true }));
  const project = join(root, "app");
  const file = (path: string) => readFileSync(join(project, path), "utf8");
  const props = { title: { type: "text", required: true }, tone: { type: "choice", options: ["calm", "loud"] } };

  test("a new part has a file, is found, is checked and can be used", () => {
    create(project, page({ use: "page-header", title: "Home" }), catalog);
    expect(newPart(project, "price-calculator", { purpose: "Works out the price of a table", words: ["quote"], props }, catalog).written).toContain("src/parts/price-calculator.tsx");
    const spec = JSON.parse(file("nowhere.json"));
    expect(search("quote for a table price", catalog, { spec })[0]).toMatchObject({ id: "price-calculator", level: "own", anywhere: true });
    expect(explain("price-calculator", catalog, [], spec).import).toBe('import { PriceCalculator } from "@/parts/price-calculator"');
    change(project, [{ op: "insert", path: "screens.home.zones.content", value: { use: "price-calculator", title: "Oak table" } }], catalog);
    expect(file("src/screens/home.tsx")).toContain('<PriceCalculator title="Oak table" />');
    expect(() => change(project, [{ op: "set", path: "screens.home.zones.content[1].tone", value: "angry" }], catalog)).toThrow("calm, loud");
  });

  test("what the person writes stays, and what it imports comes along", () => {
    writeFileSync(join(project, "src/parts/price-calculator.tsx"), 'import { Slider } from "@/ui/slider/slider";\nimport confetti from "canvas-confetti";\nexport function PriceCalculator({ title }: { title: string }) { return <div onClick={() => confetti()} style={{ color: "#ff0000" }}>{title}<Slider label="x" value={1} onValueChange={() => {}} /></div>; }\n');
    const mine = file("src/parts/price-calculator.tsx");
    const report = apply(project, catalog);
    expect(report.written).toContain("src/ui/slider/slider.tsx");
    for (const part of ["canvas-confetti", "fixed color", "keyboard"]) expect(report.warnings.join("\n")).toContain(part);
    change(project, [{ op: "set", path: "theme", value: { primary: "#0A7A5A" } }, { op: "set", path: "parts.price-calculator.purpose", value: "Another purpose" }], catalog);
    expect(file("src/parts/price-calculator.tsx")).toBe(mine);
  });

  test("a code slot is a file that is made once", () => {
    change(project, [{ op: "insert", path: "screens.home.zones.content", value: { use: "code", name: "my-idea" } }], catalog);
    expect(file("src/screens/home.tsx")).toContain('<Code name="my-idea"><MyIdeaCode /></Code>');
    writeFileSync(join(project, "src/code/my-idea.tsx"), "export const MyIdeaCode = () => <b>Mine</b>;\n");
    change(project, [{ op: "set", path: "name", value: "Other" }], catalog);
    change(project, [{ op: "remove", path: "screens.home.zones.content[2]" }], catalog);
    expect(file("src/code/my-idea.tsx")).toContain("Mine");
    expect(file("src/screens/home.tsx")).not.toContain("MyIdea");
  });

  test("refuses names that would break the code, and takes code from an agent", () => {
    for (const id of ["button", "date-picker", "map", "Bad Name"]) expect(() => newPart(project, id, { purpose: "x" }, catalog), id).toThrow();
    const report = newPart(project, "small-note", { purpose: "A note", source: "export function Wrong() { return null; }\n" }, catalog);
    expect(report.warnings.join()).toContain("must export SmallNote");
    expect(() => newPart(project, "small-note", { purpose: "x" }, catalog)).toThrow("already");
  });

  test("opens a ready screen in place", () => {
    const board = join(root, "board");
    create(board, kit("sales-dashboard"), catalog);
    expect(openScreen(board, "sales", catalog, { dryRun: true }).written).toContain("src/screens/sales.tsx");
    openScreen(board, "sales", catalog);
    expect(JSON.parse(readFileSync(join(board, "nowhere.json"), "utf8")).screens.sales.structure).toBe("page");
  });
});

describe("a site", () => {
  test("links must lead somewhere", () => {
    const spec = site();
    spec.screens.home.zones.content[0].actions[0].href = "/contacts";
    spec.site.footer[0].links[0].href = "/abot";
    const problems = validate(spec, catalog);
    expect(problems.map(({ fix }) => fix).join()).toContain('Did you mean "/contact"');
    expect(problems.map(({ fix }) => fix).join()).toContain('Did you mean "/about"');
  });
  test.each([
    ["two pages at the same place", (s: any) => (s.screens.about.path = "/services"), "about.path"],
    ["path outside the site", (s: any) => (s.screens.about.path = "/../etc"), "about.path"],
    ["a dashboard", (s: any) => (s.screens.about.structure = "dashboard"), "about.structure"],
    ["address with a key", (s: any) => (s.site.url = "https://x.com/?k=1"), "site.url"],
    ["site options in an app", (s: any) => (s.kind = "app"), "spec.site"],
  ])("refuses: %s", (_name, change, path) => {
    const spec = site();
    change(spec);
    expect(validate(spec, catalog).map((item) => item.path).join()).toContain(path);
  });
  test("has what search engines and agents read", () => {
    const spec = site();
    spec.site.url = "https://example.com";
    const { files, warnings } = compose(spec, catalog);
    expect(warnings).toEqual([]);
    expect(files["public/llms.txt"]).toContain("(https://example.com/journal/lime-plaster.md)");
    expect(files["public/sitemap.xml"]).toContain("<loc>https://example.com/about</loc>");
    expect(files["public/services.md"]).toContain("Fixed price. no, yes, yes");
    const { pages } = JSON.parse(files["src/pages.json"]);
    expect(pages[0].facts.map((fact: any) => fact["@type"])).toEqual(["WebPage", "Organization", "FAQPage"]);
    // Nothing about data, tables or charts enters a site.
    expect(Object.keys(files).filter((path) => /chart|table\.tsx|papaparse|app-shell/.test(path) && !path.includes("simple-table"))).toEqual([]);
  });
  test("only brings the fonts it uses", () => {
    const spec = site();
    expect(Object.keys(compose(spec, catalog).packages).filter((name) => name.includes("fontsource"))).toEqual(["@fontsource-variable/fraunces", "@fontsource-variable/inter"]);
    delete spec.theme.font;
    expect(compose(spec, catalog).files).not.toHaveProperty("src/styles/fonts.css");
  });
});

describe("areas of a site", () => {
  const shop = () => structuredClone(kit("company-with-shop")) as any;

  test("each one has its address, its frame and its place in the menu", () => {
    const { files } = compose(shop(), catalog);
    const app = files["src/App.tsx"];
    for (const path of ["/", "/shop", "/shop/oak-chair", "/office", "/office/orders"]) expect(app).toContain(`"${path}": () =>`);
    expect(files["src/areas/office.tsx"]).toContain('home="/"');
    expect(files["src/areas/office.tsx"]).toContain('href: "/office/orders"');
    expect(files["src/areas/shop.tsx"]).toBeUndefined();
    expect(JSON.parse(/const LINKS = (\[.*?\n\]);/s.exec(app)![1]).map(({ href }: any) => href)).toEqual(["/", "/about", "/contact", "/shop"]);
    expect(files["src/screens/orders.tsx"]).toContain('"/data/orders.csv"');
  });

  test("the screens of an app are not offered to search engines and agents", () => {
    const spec = shop();
    spec.site.url = "https://example.com";
    const { files, warnings } = compose(spec, catalog);
    const told = Object.entries(files).filter(([path]) => path.startsWith("public/") && !path.includes("/data/"));
    expect(told.length).toBeGreaterThan(8);
    for (const [path, text] of told) expect(`${path} ${text}`).not.toMatch(/office/);
    expect(files["public/sitemap.xml"]).toContain("https://example.com/shop/oak-chair");
    expect(warnings).toEqual([]);
  });

  test.each([
    ["an area nobody uses", (s: any) => { s.areas.extra = { title: "Extra", frame: "site" }; }, "spec.areas.extra"],
    ["two areas at the same address", (s: any) => { s.areas.office.path = "/shop"; }, "spec.areas.office.path"],
    ["an area where the site starts", (s: any) => { s.areas.shop.path = "/"; }, "spec.areas.shop.path"],
    ["a page outside the address of its area", (s: any) => { s.screens["oak-chair"].path = "/oak-chair"; }, "spec.screens.oak-chair.path"],
    ["an area that does not exist", (s: any) => { s.screens.shop.area = "constructor"; }, "spec.screens.shop.area"],
    ["a dashboard among public pages", (s: any) => { s.screens.sales.area = "shop"; }, "spec.screens.sales.structure"],
    ["areas in an app", (s: any) => { s.kind = "app"; }, "spec.areas"],
    ["extras of an app without one", (s: any) => { s.areas.office.frame = "site"; }, "spec.features"],
    ["no page at the start", (s: any) => { for (const id of ["home", "about", "contact"]) s.screens[id].area = "shop"; }, "spec.screens"],
  ])("refuses %s", (_name, change, path) => {
    const spec = shop();
    change(spec);
    expect(validate(spec, catalog).map((problem) => problem.path)).toContain(path);
  });

  test("a new screen goes to the area it is for", () => {
    const { spec, id } = addScreen(shop(), { structure: "wizard", data: "orders", area: "office", title: "Import orders" }, catalog);
    expect(validate(spec, catalog)).toEqual([]);
    expect(compose(spec, catalog).files[`src/screens/${id}.tsx`]).toContain('listHref="/office/orders"');
    const accepts = addFormats(new Ajv({ strict: false }), ["uri"]).compile(schema(catalog));
    expect(accepts(spec), JSON.stringify(accepts.errors?.slice(0, 2))).toBe(true);
  });
});
