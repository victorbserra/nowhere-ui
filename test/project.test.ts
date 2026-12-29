import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, test } from "vitest";
import { kit, loadCatalog } from "../composer/catalog.mjs";
import { add, apply, create, init, readSpec, removeParts } from "../composer/project.mjs";

const catalog = loadCatalog();
let root: string;
const at = (path: string) => join(root, path);
const text = (path: string) => readFileSync(at(path), "utf8");
const json = (path: string) => JSON.parse(text(path));
const setFeatures = (features: string[]) => { const spec = readSpec(root); spec.screens.sales.zones.table[0].features = features; writeFileSync(at("nowhere.json"), JSON.stringify(spec)); };

beforeEach(() => { root = mkdtempSync(join(tmpdir(), "nowhere-ui-")); });
afterEach(() => rmSync(root, { recursive: true, force: true }));

test("create, then nothing left to change", () => {
  create(root, kit("sales-dashboard"), catalog);
  const report = apply(root, catalog);
  expect([report.written, report.removed, report.conflicts, report.installed, report.uninstalled]).toEqual([[], [], [], [], []]);
  expect(() => create(root, kit("sales-dashboard"), catalog)).toThrow("not empty");
});

test("turning features on and off adds and removes files and packages", () => {
  create(root, kit("sales-dashboard"), catalog);
  setFeatures(["filter", "drag"]);
  const on = apply(root, catalog);
  expect(on.written).toContain("src/ui/table/drag.tsx");
  expect(on.removed).toEqual(expect.arrayContaining(["src/ui/table/sort.tsx", "src/ui/pagination/pagination.tsx"]));
  expect(json("package.json").dependencies).toHaveProperty("@dnd-kit/core");
  setFeatures(["filter"]);
  expect(apply(root, catalog).uninstalled).toEqual(expect.arrayContaining(["@dnd-kit/core", "@dnd-kit/sortable"]));
  expect(existsSync(at("src/ui/table/drag.tsx"))).toBe(false);
});

test("edited files are kept, and a new version becomes a proposal once", () => {
  create(root, kit("sales-dashboard"), catalog);
  const mine = `${text("src/screens/sales.tsx")}// mine\n`;
  writeFileSync(at("src/screens/sales.tsx"), mine);
  expect(apply(root, catalog).kept).toEqual(["src/screens/sales.tsx"]);
  setFeatures(["filter"]);
  expect(apply(root, catalog).conflicts).toEqual(["src/screens/sales.tsx"]);
  expect(text("src/screens/sales.tsx")).toBe(mine);
  expect(text(".nowhere/incoming/src/screens/sales.tsx")).toContain("[filter]");
  expect(apply(root, catalog).conflicts).toEqual([]);
});

test("an edited file that is no longer needed stays, with the packages it uses", () => {
  create(root, kit("sales-dashboard"), catalog);
  setFeatures(["drag"]);
  apply(root, catalog);
  writeFileSync(at("src/ui/table/drag.tsx"), `${text("src/ui/table/drag.tsx")}// mine\n`);
  setFeatures([]);
  const report = apply(root, catalog);
  expect(report.kept).toContain("src/ui/table/drag.tsx");
  expect(json("package.json").dependencies).toHaveProperty("@dnd-kit/core");
});

test("Windows line endings are not an edit", () => {
  create(root, kit("sales-dashboard"), catalog);
  writeFileSync(at("src/App.tsx"), text("src/App.tsx").replace(/\n/g, "\r\n"));
  expect(apply(root, catalog).kept).toEqual([]);
});

test("check changes nothing", () => {
  create(root, kit("sales-dashboard"), catalog);
  setFeatures(["drag"]);
  const lock = text("nowhere.lock.json");
  expect(apply(root, catalog, { dryRun: true }).written).toContain("src/ui/table/drag.tsx");
  expect(existsSync(at("src/ui/table/drag.tsx"))).toBe(false);
  expect(text("nowhere.lock.json")).toBe(lock);
});

test("an invalid spec changes nothing", () => {
  create(root, kit("sales-dashboard"), catalog);
  setFeatures(["sort", "drag"]);
  expect(() => apply(root, catalog)).toThrow("cannot be used together");
  expect(existsSync(at("src/ui/table/sort.tsx"))).toBe(true);
});

test("a lock that points outside the project is refused", () => {
  create(root, kit("sales-dashboard"), catalog);
  const lock = json("nowhere.lock.json");
  lock.files["../victim.txt"] = "x";
  writeFileSync(at("nowhere.lock.json"), JSON.stringify(lock));
  expect(() => apply(root, catalog)).toThrow("outside the project");
});

test("components in an existing project leave the rest of it alone", () => {
  writeFileSync(at("package.json"), JSON.stringify({ name: "shop", scripts: { dev: "next dev" }, dependencies: { react: "^18.2.0", clsx: "2.1.1", next: "16.0.0" } }));
  expect(init(root, catalog).warnings.join()).toContain("react ^18.2.0");
  add(root, ["button", "table:sort"], catalog);
  add(root, ["table:export"], catalog);
  expect(readSpec(root).components).toEqual({ button: [], table: ["sort", "export"] });
  expect(existsSync(at("src/ui/table/export.tsx"))).toBe(true);
  expect(existsSync(at("index.html"))).toBe(false);
  const manifest = json("package.json");
  expect(manifest).toMatchObject({ scripts: { dev: "next dev" }, dependencies: { react: "^18.2.0", next: "16.0.0" } });

  removeParts(root, ["table"], catalog);
  expect(existsSync(at("src/ui/table"))).toBe(false);
  expect(existsSync(at("src/ui/button/button.tsx"))).toBe(true);
  expect(json("package.json").dependencies).not.toHaveProperty("@tanstack/react-table");
  expect(json("package.json").dependencies.next).toBe("16.0.0");
  expect(() => add(root, ["buton"], catalog)).toThrow('Did you mean "button"?');
});
