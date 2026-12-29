import { describe, expect, test } from "vitest";
import { kit, loadCatalog } from "../composer/catalog.mjs";
import { compose, validate } from "../composer/compose.mjs";
import { addModule, missing, MODULES, modules } from "../composer/modules.mjs";

const catalog = loadCatalog();
const ids = Object.keys(MODULES);
const site = (locale = "en-US") => addModule({ version: 1, kind: "site", name: "Acme", format: { locale, currency: "BRL" }, screens: {} }, "pages", catalog).spec;
const app = () => ({ version: 1, name: "Acme", screens: {} });
const codes = (spec: any) => missing(spec, catalog).map(({ code }) => code);
const all = (start: any) => ids.reduce((spec, id) => { try { return addModule(spec, id, catalog, MODULES[id].data ? { data: Object.keys(spec.data ?? {})[0] } : {}).spec; } catch { return spec; } }, start);

describe("modules", () => {
  test.each(ids)("%s works alone, in each kind of project", (id) => {
    for (const start of [site(), site("pt-BR"), ...(MODULES[id].only === "site" ? [] : [app()])]) {
      if (MODULES[id].has(start, catalog)) continue;
      const before = JSON.stringify(start);
      const { spec, screens } = addModule(start, id, catalog);
      expect(JSON.stringify(start)).toBe(before);
      expect(validate(spec, catalog)).toEqual([]);
      expect(screens.length).toBeGreaterThan(0);
      expect(compose(spec, catalog).warnings.filter((note: string) => !note.startsWith("site.url"))).toEqual([]);
      expect(MODULES[id].has(spec, catalog)).toBe(true);
      expect(() => addModule(spec, id, catalog)).toThrow("already has");
    }
  });

  test("all together, in any order", () => {
    for (const start of [site(), site("pt-BR"), app()]) expect(validate(all(start), catalog)).toEqual([]);
    const backwards = [...ids].reverse().reduce((spec, id) => { try { return addModule(spec, id, catalog).spec; } catch { return spec; } }, site());
    expect(validate(backwards, catalog)).toEqual([]);
    expect(modules(catalog, backwards).filter(({ has }) => !has)).toEqual([]);
  });

  test("a cart brings the shop, and every product can go to it", () => {
    const { spec, added } = addModule(site(), "cart", catalog);
    expect(added).toEqual(["catalog", "cart"]);
    const products = Object.values<any>(spec.screens).flatMap(({ zones }) => zones.content ?? []).filter(({ use }: any) => use === "product-detail");
    expect(products).toHaveLength(2);
    for (const { price, children } of products) expect(children[0]).toMatchObject({ use: "add-to-cart", price, cartHref: "/shop/cart" });
  });

  test("an account next to a sign-in only adds what it lacks", () => {
    const { screens } = addModule(kit("customers"), "account", catalog);
    expect(screens).toEqual(["sign-up", "recover"]);
  });

  test("says why it cannot", () => {
    expect(() => addModule(app(), "blog", catalog)).toThrow("public sites");
    expect(() => addModule(site(), "carts", catalog)).toThrow("cart");
    expect(() => addModule(site(), "blog", catalog, { data: "x" })).toThrow("does not choose data");
    const two = addModule(addModule(site(), "orders", catalog).spec, "roles", catalog).spec;
    expect(() => addModule(two, "import", catalog)).toThrow("Say which data: orders, people");
    expect(() => addModule(two, "import", catalog, { data: "nope" })).toThrow('no data "nope"');
  });
});

describe("what is missing", () => {
  test("sorted by weight, and each one has a reason", () => {
    const found = missing(all(site()), catalog);
    const order = found.map(({ weight }) => ["blocks", "soon", "idea"].indexOf(weight));
    expect(order).toEqual([...order].sort());
    for (const { what, why, who } of found) { expect(what && why).toBeTruthy(); expect(["owner", "builder"]).toContain(who); }
  });

  test("sample texts count until they are written over", () => {
    const spec = site();
    expect(codes(spec)).toContain("sample-text");
    const write = (value: any): any => (typeof value === "string" ? (/^(Say|Write|Answer|A question|##)/.test(value) ? "Real words" : value) : Array.isArray(value) ? value.map(write) : value && typeof value === "object" ? Object.fromEntries(Object.entries(value).map(([name, inner]) => [name, write(inner)])) : value);
    spec.screens = write(spec.screens);
    expect(codes(spec)).not.toContain("sample-text");
  });

  test("a cart blocks without payment, and misses orders", () => {
    const { spec } = addModule(site(), "cart", catalog);
    expect(codes(spec)).toEqual(expect.arrayContaining(["no-payment", "no-orders"]));
    spec.screens.cart.zones.content[0].children[0].children[1].endpoint = "/api/checkout";
    expect(codes(spec)).not.toContain("no-payment");
    expect(codes(addModule(spec, "orders", catalog).spec)).not.toContain("no-orders");
    spec.screens["first-product"].zones.content[0].children.push({ use: "add-to-cart", product: "first-product", name: "Same", price: 1 });
    expect(codes(spec)).toContain("two-prices");
  });

  test("screens of the team on a site without sign-in", () => {
    const shop = kit("company-with-shop");
    expect(codes(shop)).toContain("open-door");
    expect(codes(addModule(shop, "account", catalog).spec)).not.toContain("open-door");
  });

  test("what it suggests solves it", () => {
    for (const start of [kit("company-with-shop"), kit("customers"), all(site()), addModule(app(), "records", catalog).spec]) for (const { code, where, fix } of missing(start, catalog)) {
      if (!fix?.module) continue;
      const { spec } = addModule(start, fix.module, catalog, fix.data ? { data: fix.data } : {});
      expect(validate(spec, catalog), code).toEqual([]);
      expect(missing(spec, catalog).some((one) => one.code === code && one.where === where), code).toBe(false);
    }
  });

  test("a dashboard alone needs nothing", () => expect(missing(kit("sales-dashboard"), catalog)).toEqual([]));
});
