// @vitest-environment jsdom
import "./setup";
import { readFileSync, readdirSync } from "node:fs";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { MODULES } from "../composer/modules.mjs";
import { plan, TYPES } from "../composer/plan.mjs";
import { catalog } from "../playground/src/catalog";
import { firstLanguage, LanguageProvider, translator } from "../playground/src/i18n";
import { WHERE } from "../playground/src/controls";
import { LABELS } from "../playground/src/design";
import { history, Playground } from "../playground/src/playground";
import { forPreview, packed, read, readDraft, saveDraft, written } from "../playground/src/project";
import { SAID, WORDS } from "../playground/src/words";

const folder = "playground/src";
const source = readdirSync(folder).filter((name) => /\.tsx?$/.test(name) && name !== "words.ts").map((name) => readFileSync(`${folder}/${name}`, "utf8")).join("\n");

describe("the languages of the Playground", () => {
  test("every text has the three others, with the same places to fill", () => {
    const places = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();
    for (const [english, others] of Object.entries(WORDS)) {
      expect(others).toHaveLength(3);
      for (const text of others) expect([english, text.trim() !== "", places(text)]).toEqual([english, true, places(english)]);
    }
  });

  test("no text that the screens ask for is left out", () => {
    const asked = [...source.matchAll(/\bt\("((?:[^"\\]|\\.)*)"/g)].map(([, text]) => text.replaceAll('\\"', '"'));
    const named = [...Object.keys(MODULES), ...["app-shell", "table"].flatMap((id) => Object.keys(catalog.items[id].features!)), "system", "modern", "editorial", "classic", "technical", "friendly", "soft", "line", "bold", "light", "dark", "comfortable", "compact"].map((id) => id[0].toUpperCase() + id.slice(1));
    const explained = [...Object.values(MODULES).flatMap(({ purpose, needs }) => [purpose, ...(needs ? [needs] : [])]), ...["app-shell", "table"].flatMap((id) => Object.values(catalog.items[id].features!).map(({ purpose }) => purpose)), ...Object.values(TYPES).map(({ purpose }) => purpose)];
    explained.push(...Object.values(LABELS).flatMap((group) => Object.values(group)), ...Object.values(WHERE), "First band of the home page", "Drawing behind", "Color of the band", "Menu of the site", "Menu of the screens of the team");
    expect(asked.length).toBeGreaterThan(50);
    expect([...asked, ...named, ...explained].filter((text) => !WORDS[text])).toEqual([]);
  });

  test("everything that can be missing or decided is said in every language", () => {
    const composer = readFileSync("composer/modules.mjs", "utf8") + readFileSync("composer/plan.mjs", "utf8");
    const codes = [...composer.matchAll(/(?:say\(\w+|add\("(?:blocks|soon|idea)"|assume\(|\("(?:blocks|soon|idea)"), ?"([a-z-]+)"/g), ...composer.matchAll(/assume\("([a-z-]+)"/g)].map(([, code]) => code);
    expect(codes.length).toBeGreaterThan(20);
    expect([...new Set(codes)].filter((code) => !SAID[code])).toEqual([]);
    for (const [code, pairs] of Object.entries(SAID)) for (const pair of pairs) expect([code, pair.every(Boolean)]).toEqual([code, true]);
  });

  test("a name inside a sentence is never lost", () => {
    const { spec, assumed } = plan({ type: "shop", name: "X", modules: ["cart"], language: "pt" }, catalog);
    const { say } = translator("pt");
    for (const one of assumed) expect(say(one).what).not.toMatch(/\{\d\}/);
    expect(say(assumed.find(({ code }) => code === "depends")!).what).toBe("“Catálogo” veio junto com “Carrinho”");
    expect(spec.name).toBe("X");
  });

  test("the address chooses the language, and then the browser", () => {
    expect([firstLanguage("?lang=it", ["pt-BR"]), firstLanguage("", ["fr", "es-MX"]), firstLanguage("?lang=xx", ["ja"])]).toEqual(["it", "es", "en"]);
  });
});

describe("what goes in the project", () => {
  const { spec, assumed } = plan({ type: "system", name: "Clínica", language: "pt", data: [{ name: "Pacientes", columns: [{ label: "Nome, completo" }, { label: "Valor", type: "money" }] }] }, catalog);

  test("invented rows stay in the preview", () => {
    const { result } = read(written(spec), { data: {} });
    const { files, invented } = forPreview(spec, result!.files);
    expect(invented).toBe(true);
    expect(files["public/data/pacientes.csv"].split("\n")[1]).toMatch(/^"Nome, completo 1",\d+$/);
    const zip = packed(spec, result!.files, assumed);
    expect(zip["public/data/pacientes.csv"]).toBe("nome_completo,valor\n");
    expect(zip["NEXT-STEPS.md"]).toContain("Decided for you");
  });

  test("the file of the person is used as it is", () => {
    const { result } = read(written(spec), { data: { "pacientes.csv": "nome_completo,valor\nAna,1\n" } });
    expect(forPreview(spec, result!.files)).toMatchObject({ invented: false, files: { "public/data/pacientes.csv": "nome_completo,valor\nAna,1\n" } });
  });

  test("a draft comes back, and a broken one does not", () => {
    saveDraft({ text: "{", base: spec, data: {}, assumed });
    expect(readDraft()?.text).toBe("{");
    localStorage.setItem("nowhere-ui:draft", '{"base":{}}');
    expect(readDraft()).toBeUndefined();
  });
});

test("undo joins quick changes and redo brings them back", () => {
  let state = { text: "a", past: [] as string[], future: [] as string[], at: 0 };
  for (const [text, at] of [["b", 1000], ["c", 1100], ["d", 5000]] as const) state = history(state, { do: "write", text, at });
  expect(state.past).toEqual(["a", "c"]);
  state = history(history(state, { do: "undo" }), { do: "undo" });
  expect(state.text).toBe("a");
  expect(history(state, { do: "redo" }).text).toBe("c");
});

describe("the start", () => {
  beforeEach(() => { localStorage.clear(); window.scrollTo = vi.fn() as never; window.history.replaceState(null, "", "?lang=pt"); });

  const alert = () => screen.getAllByRole("alert").map((one) => one.textContent).join("");
  test("asks, and says what stops the project", () => {
    render(<LanguageProvider><Playground /></LanguageProvider>);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("O que você quer construir?");
    fireEvent.click(screen.getByRole("button", { name: "Montar projeto" }));
    expect(alert()).toBe("Escolha um tipo para começar.");
    fireEvent.click(screen.getByRole("radio", { name: /Sistema de trabalho/ }));
    fireEvent.change(screen.getByLabelText("Nome do projeto"), { target: { value: "Clínica" } });
    fireEvent.click(screen.getByRole("button", { name: "Escrever as colunas" }));
    expect(alert()).toBe("Dê um nome a cada conjunto de registros.");
    fireEvent.change(screen.getByLabelText("Nome dos registros"), { target: { value: "Pacientes" } });
    fireEvent.change(screen.getByLabelText("Coluna 1"), { target: { value: "Nome" } });
    expect(within(screen.getByRole("complementary", { name: "Seu projeto" })).getByText("Pacientes")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Montar projeto" }));
    expect(screen.getByRole("tab", { name: "Prévia" })).toBeTruthy();
    expect(screen.getByText(/registros da prévia são inventados/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Começar de novo" }));
    expect(screen.getByRole("heading", { level: 1 })).toBeTruthy();
  });
});

test("a phone keeps the options and the parts one touch away", () => {
  localStorage.clear();
  window.scrollTo = vi.fn() as never;
  window.history.replaceState(null, "", "?lang=en");
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {} }));
  try {
    render(<LanguageProvider><Playground /></LanguageProvider>);
    fireEvent.click(screen.getByRole("button", { name: "Try the connections example" }));
    expect(screen.queryByText("At the end of the screen")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Insert" }));
    expect(screen.getByText("At the end of the screen")).toBeTruthy();
    fireEvent.mouseDown(screen.getByRole("tab", { name: "Preview" }), { button: 0 });
    expect(screen.queryByRole("complementary", { name: "Options" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Options" }));
    expect(screen.getByRole("dialog", { name: "Options" })).toBeTruthy();
  } finally { vi.unstubAllGlobals(); }
});
