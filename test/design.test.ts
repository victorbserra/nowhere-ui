import { describe, expect, test } from "vitest";
import { kit, loadCatalog } from "../composer/catalog.mjs";
import { compose, contrast, validate } from "../composer/compose.mjs";
import { applyDesign, checkDesign, DESIGN_REQUEST, designOf, DESIGNS, OPENING, readDesign, SCHEMES } from "../composer/design.mjs";
import { MODULES, placeModule, placeOf } from "../composer/modules.mjs";
import { pathsOf } from "../composer/page.mjs";
import { plan } from "../composer/plan.mjs";
import { LAYOUT } from "../composer/validate.mjs";

const catalog = loadCatalog();
const shop = plan({ type: "shop", name: "Loja", language: "pt", modules: ["pages", "contact", "blog", "catalog", "cart", "orders", "account"] }, catalog).spec;

describe("how a project looks", () => {
  test("every ready design and color scheme is valid and readable, in any project", () => {
    for (const design of [...Object.values(DESIGNS), ...Object.values(SCHEMES).map((theme) => ({ theme }))]) {
      expect(checkDesign(design, catalog)).toEqual([]);
      for (const spec of [shop, kit("company-site"), kit("sales-dashboard")]) {
        const next = applyDesign(spec, design);
        expect(validate(next, catalog)).toEqual([]);
        expect(compose(next, catalog).warnings.filter((one: string) => one.startsWith("The color"))).toEqual([]);
      }
    }
  });

  test("every menu, footer and opening gives a project", () => {
    for (const [name, options] of Object.entries(LAYOUT)) for (const value of options) expect(validate(applyDesign(shop, { layout: { [name]: value } }), catalog)).toEqual([]);
    for (const [name, options] of Object.entries(OPENING)) for (const value of options) expect(validate(applyDesign(shop, { opening: { [name]: value } }), catalog)).toEqual([]);
    const { files } = compose(applyDesign(shop, { layout: { menu: "floating", footer: "large", app: "rail" } }), catalog);
    expect(files["src/App.tsx"]).toContain('menu="floating" ending="large"');
    expect(files["src/areas/office.tsx"]).toContain('menu="rail"');
  });

  test("goes out and comes back the same, also inside the answer of an AI", () => {
    const design = designOf(applyDesign(shop, DESIGNS.magazine));
    const { design: read, problems } = readDesign(`Here it is:\n\`\`\`json\n${JSON.stringify(design, null, 2)}\n\`\`\`\nEnjoy {it}!`, catalog);
    expect([problems, read]).toEqual([[], design]);
    expect(designOf(applyDesign(shop, read!))).toEqual(design);
    expect(readDesign(JSON.stringify(applyDesign(shop, DESIGNS.magazine)), catalog).design).toEqual(design);
    expect(DESIGN_REQUEST).toContain('"foreground"');
  });

  test("refuses what nobody could read or use, and says why", () => {
    const bad = { theme: { primary: "blue", colors: { light: { background: "#ffffff", foreground: "#999999" } } }, layout: { menu: "left" }, opening: { look: "video" }, fonts: {} };
    expect(checkDesign(bad, catalog).map(({ path }) => path).sort()).toEqual(["fonts", "layout.menu", "opening.look", "theme.colors.light.foreground", "theme.colors.light.muted", "theme.primary"]);
    for (const text of ["", "not json", "[]", "{}", "null"]) expect(readDesign(text, catalog).problems.length).toBeGreaterThan(0);
  });

  test("the colors nobody chose are readable, and a new main color drops the old page", () => {
    const spec = applyDesign(shop, { theme: { primary: "#1F6C9F", colors: { light: { background: "#FFFDF5", foreground: "#4A4030" } } } });
    const muted = /--muted-foreground: (#\w+)/.exec(compose(spec, catalog).files["src/styles/brand.css"])![1];
    expect(contrast(muted, "#FFFDF5")).toBeGreaterThan(4.5);
    expect(applyDesign(spec, { theme: { primary: "#B91C1C" } }).theme.colors).toBeUndefined();
    expect(applyDesign(spec, { theme: { font: "modern" } }).theme.colors).toBeDefined();
  });

  test("a picture of the person survives a change of opening, and a drawing does not stay behind", () => {
    const drawn = applyDesign(shop, { opening: { look: "split" } });
    expect(drawn.screens.home.zones.content[0].media).toHaveLength(1);
    expect(applyDesign(drawn, { opening: { look: "center" } }).screens.home.zones.content[0].media).toBeUndefined();
    drawn.screens.home.zones.content[0].media[0].src = "/us.jpg";
    expect(applyDesign(drawn, { opening: { look: "center" } }).screens.home.zones.content[0].media[0].src).toBe("/us.jpg");
  });
});

describe("where a module is", () => {
  const movable = Object.keys(MODULES).filter((id) => MODULES[id].places);
  test("every way to every place, with no broken link", () => {
    for (const id of movable) for (const from of MODULES[id].places) for (const to of MODULES[id].places) {
      const start = placeModule(shop, id, from, catalog);
      const end = placeModule(start, id, to, catalog);
      expect([id, from, to, validate(end, catalog), placeOf(end, id)]).toEqual([id, from, to, [], to]);
      compose(end, catalog);
    }
  });

  test("back in its place, everything has the address it had", () => {
    for (const id of movable) for (const to of MODULES[id].places) {
      const back = placeModule(placeModule(shop, id, to, catalog), id, placeOf(shop, id)!, catalog);
      expect(pathsOf(back)).toEqual(pathsOf(shop));
      expect(back.screens.home.zones.content[0]).toEqual(shop.screens.home.zones.content[0]);
    }
  });

  test("a project can begin with everything on one page", () => {
    const { spec } = plan({ type: "site", name: "X", modules: ["pages", "contact", "catalog", "blog"], places: { contact: "home", catalog: "home", blog: "home" } }, catalog);
    expect(validate(spec, catalog)).toEqual([]);
    expect(spec.screens.home.zones.content.map(({ use }: { use: string }) => use)).toEqual(expect.arrayContaining(["hero", "products", "articles", "contact"]));
    expect(spec.screens.contact).toBeUndefined();
  });

  test("says why it cannot", () => {
    expect(() => placeModule(shop, "account", "home", catalog)).toThrow("does not choose");
    expect(() => placeModule(shop, "contact", "area", catalog)).toThrow("site, home");
  });
});
