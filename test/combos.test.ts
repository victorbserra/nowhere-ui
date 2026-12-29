import { expect, test } from "vitest";
import { combo, comboCards, combos, loadCatalog } from "../composer/catalog.mjs";
import { compose, validate } from "../composer/compose.mjs";
import { edit, findCombos } from "../composer/edit.mjs";
import { addModule } from "../composer/modules.mjs";

const catalog = loadCatalog();

test.each(combos())("%s: the model and each variation make a project", (id) => {
  const { model, varies, why, avoid, check, near } = combo(id);
  expect(validate(model, catalog)).toEqual([]);
  expect(Object.keys(compose(model, catalog).files).length).toBeGreaterThan(20);
  expect(why.length && avoid.length && check.length).toBeTruthy();
  for (const other of near) expect(combos()).toContain(other);
  for (const { when, then, changes, module } of varies) {
    expect(then, when).toBeTruthy();
    const next = module ? addModule(model, module, catalog).spec : edit(model, changes!);
    expect(validate(next, catalog), when).toEqual([]);
    expect(() => compose(next, catalog), when).not.toThrow();
    expect(next, when).not.toEqual(model);
  }
});

test("a situation finds its model, in English or in Portuguese, and something else finds none", () => {
  const first = (text: string) => findCombos(text, comboCards())[0]?.id;
  expect(first("my team changes the status of orders all day")).toBe("team-updates-records");
  expect(first("sistema interno para a equipe atualizar chamados")).toBe("team-updates-records");
  expect(first("uma loja dentro do site da empresa")).toBe("shop-inside-company-site");
  expect(first("a public chatbot that reads contracts")).toBe("public-ai-tool");
  expect(first("quantum telescope")).toBeUndefined();
});
