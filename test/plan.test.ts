import { describe, expect, test } from "vitest";
import { loadCatalog } from "../composer/catalog.mjs";
import { compose, validate } from "../composer/compose.mjs";
import { MODULES } from "../composer/modules.mjs";
import { nextSteps, plan, TYPES } from "../composer/plan.mjs";
import { LANGUAGES, SAMPLES, SAY } from "../composer/texts.mjs";

const catalog = loadCatalog();
const patients = [{ name: "Pacientes", columns: [{ label: "Nome", required: true }, { label: "Nascimento", type: "date" as const }, { label: "Valor", type: "money" as const }, { label: "Situação", type: "options" as const, options: ["Ativo", "Alta"] }, { label: "ID" }] }];
const codes = ({ assumed }: ReturnType<typeof plan>) => assumed.map(({ code }) => code);

describe("a project from choices", () => {
  test.each(Object.keys(TYPES))("%s works with any modules, with and without data", (type) => {
    const allowed = Object.keys(MODULES).filter((id) => TYPES[type].kind === "site" || MODULES[id].only !== "site");
    for (const data of [[], patients]) for (const modules of [undefined, allowed, ...allowed.map((id) => [id]), ...allowed.map((id) => allowed.filter((one) => one !== id))]) {
      const { spec } = plan({ type, name: "Clínica Ação", language: "pt", modules, data }, catalog);
      expect(validate(spec, catalog)).toEqual([]);
      for (const id of modules ?? TYPES[type].modules) expect(MODULES[id].has(spec, catalog)).toBe(true);
    }
  });

  test.each(LANGUAGES.filter((one) => one !== "en"))("the data has no English name in %s", (language) => {
    for (const type of Object.keys(TYPES)) {
      const modules = Object.keys(MODULES).filter((id) => TYPES[type].kind === "site" || MODULES[id].only !== "site");
      for (const chosen of [undefined, modules]) expect(JSON.stringify(plan({ type, name: "Acme", language, modules: chosen }, catalog).spec)).not.toMatch(/customers|orders|people/i);
    }
  });

  test.each(LANGUAGES)("everything the person reads is in %s", (language) => {
    const at = LANGUAGES.indexOf(language);
    const others = [...Object.values(SAMPLES), ...Object.values(SAY)].flatMap((texts) => texts.filter((text, index) => index !== at && !texts.slice(at, at + 1).includes(text)));
    const own = new Set([...Object.values(SAMPLES), ...Object.values(SAY)].map((texts) => texts[at]));
    const { spec } = plan({ type: "shop", name: "Acme", language }, catalog);
    const written = JSON.stringify(spec);
    for (const text of others) if (!own.has(text) && text.length > 12) expect(written).not.toContain(JSON.stringify(text));
    if (language !== "en") expect(compose(spec, catalog).files["src/locale.ts"]).toContain(JSON.stringify(catalog.locales[language].addToCart));
  });

  test("the same choices give the same files, and no invented record", () => {
    const make = () => { const { spec } = plan({ type: "shop", name: "Loja", language: "pt" }, catalog); return compose(spec, catalog, { samples: false }).files; };
    expect(make()).toEqual(make());
    expect(make()["public/data/pedidos.csv"].trim().split("\n")).toHaveLength(1);
  });

  test("says what it decided alone", () => {
    expect(codes(plan({ type: "system", name: "X" }, catalog))).toEqual(["currency", "customers"]);
    expect(codes(plan({ type: "site", name: "X", currency: "USD", data: patients }, catalog))).toEqual(["records", "door"]);
    expect(codes(plan({ type: "site", name: "X", currency: "USD", modules: ["cart"] }, catalog))).toEqual(["depends"]);
    const { spec } = plan({ type: "system", name: "X", language: "pt", data: patients }, catalog);
    expect(spec.data.pacientes.fields).toMatchObject({ nome: { type: "text", required: true }, valor: { format: "currency" }, situacao: { options: ["Ativo", "Alta"] }, field_id: { label: "ID" } });
    expect(Object.keys(spec.screens)[0]).toBe("pacientes");
  });

  test("says why it cannot", () => {
    const make = (more: object) => () => plan({ type: "system", name: "X", ...more }, catalog);
    expect(make({ type: "shops" })).toThrow("shop");
    expect(make({ language: "fr" })).toThrow("en, pt, it, es");
    expect(make({ name: " " })).toThrow("needs a name");
    expect(make({ modules: ["blog"] })).toThrow("public sites");
    expect(make({ data: [{ name: "A", columns: [{ label: "B" }, { label: "b" }] }] })).toThrow("two columns");
    expect(make({ data: [{ name: "A", columns: [{ label: "B", type: "options" }] }] })).toThrow("needs its options");
    expect(make({ data: [{ name: "constructor", columns: [{ label: "__proto__" }] }] })).not.toThrow();
  });

  test("the next steps separate what only the person knows", () => {
    const made = plan({ type: "shop", name: "Shop" }, catalog);
    const text = nextSteps(made, catalog);
    expect(text).toContain("Money is in USD");
    expect(text).toMatch(/Sample texts are still in .*Ask the person\./);
    expect(text).toMatch(/no way to pay.*You can do it\./);
  });
});

test("every language has every label, with the same places to fill", () => {
  const places = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();
  const { pt, ...others } = catalog.locales;
  for (const labels of Object.values(others)) {
    expect(Object.keys(labels).sort()).toEqual(Object.keys(pt).sort());
    for (const [key, text] of Object.entries(labels)) expect([key, places(text)]).toEqual([key, places(pt[key])]);
  }
});
