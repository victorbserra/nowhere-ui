// @vitest-environment jsdom
import "./setup";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { LanguageProvider, translator } from "../playground/src/i18n";
import { HarmonyPicker } from "../playground/src/harmony-picker";
import { matched } from "../playground/src/harmony";
import { Playground } from "../playground/src/playground";
import { drafts, readDraft, saveDraft, written } from "../playground/src/project";
import { sketch } from "../playground/src/sketch";

test("assemble, link, annotate, reopen and keep a second draft", () => {
  localStorage.clear();
  window.scrollTo = vi.fn() as never;
  window.history.replaceState(null, "", "?lang=en");
  render(<LanguageProvider><Playground /></LanguageProvider>);
  const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
  click("New sketch");
  click("Color harmony");
  click("Triadic");
  const color = screen.getByLabelText("HEX");
  fireEvent.change(color, { target: { value: "#ad2538" } });
  fireEvent.keyDown(document, { key: "Escape" });
  click("Add screen");
  click("Button");
  fireEvent.change(screen.getByLabelText("Go to screen"), { target: { value: "#/home" } });
  click("Screen code");
  expect(screen.getByLabelText("src/screens/page-2.tsx").textContent).toContain("#/home");
  fireEvent.click(screen.getByRole("tab", { name: "Sketch" }));
  click("Behavior · 0/7");
  fireEvent.change(screen.getByLabelText("While loading"), {target:{value:"Keep filters visible"}});
  click("Brief for AI");
  click("Chat only");
  expect(screen.getByText(/Keep filters visible/, { selector: "pre" }).textContent).toContain("#/home");
  expect(screen.getByText(/Keep filters visible/, { selector: "pre" }).textContent).toContain("#ad2538");
  click("Projects");
  click("Try the connections example");
  click("Projects");
  expect(drafts()).toHaveLength(2);
  expect(drafts().map(d => readDraft(d.id)?.text).some(text => text?.includes("Keep filters visible"))).toBe(true);
  const original = screen.getByText("My sketch").closest("div")!;
  fireEvent.click(original.querySelector("button")!);
  click("Brief for AI");
  click("Chat only");
  expect(screen.getByText(/Keep filters visible/, { selector: "pre" }).textContent).toContain("#/home");
});
test("a full disk keeps the last saved version", () => {
  localStorage.clear();
  const base = sketch("en", translator("en").t, false);
  const draft = { text: written(base), base, assumed: [], data: {} };
  expect(saveDraft(draft)).toBe(true);
  const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("full"); });
  try {
    expect(saveDraft({ ...draft, text: "next" })).toBe(false);
    expect(readDraft()?.text).toBe(draft.text);
  } finally { spy.mockRestore(); }
});

test("the wheel, a shuffle and a reset preserve the selected harmony until reset", () => {
  window.history.replaceState(null, "", "?lang=en");
  const apply = vi.fn();
  render(<LanguageProvider><HarmonyPicker theme={{primary: "#1F6C9F"}} apply={apply} /></LanguageProvider>);
  const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
  click("Color harmony");
  click("Square");
  const wheel = screen.getByRole("slider", { name: "Hue" });
  const previous = Number(wheel.getAttribute("aria-valuenow"));
  fireEvent.keyDown(wheel, {key: "ArrowRight", shiftKey: true});
  expect(Number(wheel.getAttribute("aria-valuenow"))).toBe((previous + 15) % 360);
  const prior = apply.mock.lastCall![0];
  click("Shuffle palette");
  const next = apply.mock.lastCall![0];
  expect(next.primary).not.toEqual(prior.primary);
  expect(matched(next)?.mode).toEqual("Square");
  expect(screen.getByRole("group", {name: "Palette"}).querySelectorAll("button")).toHaveLength(4);
  click("Restore previous palette");
  expect(apply.mock.lastCall![0]).toEqual({primary: "#1F6C9F"});
});

test("choose how to hand off a sketch and edit nested tool buttons without losing their grid", () => {
  localStorage.clear();
  window.scrollTo = vi.fn() as never;
  window.history.replaceState(null, "", "?lang=en");
  render(<LanguageProvider><Playground /></LanguageProvider>);
  const click = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));
  click("Compare options");
  expect(screen.getByText("Project ZIP")).toBeTruthy();
  fireEvent.click(screen.getByText("Local MCP · test the connection"));
  expect(screen.getByText(/codex mcp add nowhere-ui/)).toBeTruthy();
  expect(screen.getByText(/claude mcp add nowhere-ui/)).toBeTruthy();
  click("New sketch");
  click("Tool grid");
  fireEvent.change(screen.getByLabelText(/^Columns/), {target:{value:"2"}});
  fireEvent.change(screen.getByLabelText(/^Spacing/), {target:{value:"large"}});
  fireEvent.click(screen.getAllByRole("button",{name:/Button\s*Open tool/})[0]);
  fireEvent.change(screen.getByLabelText(/^Shape/), {target:{value:"round"}});
  fireEvent.click(screen.getByLabelText("Full width"));
  const trigger=screen.getAllByText("Open tool")[0];
  expect(trigger.className).toContain("rounded-full");
  expect(trigger.className).toContain("w-full");
  expect(trigger.closest(".gap-8")).toBeTruthy();
  click("Card 1");
  click("Grid 2");
  expect((screen.getByLabelText(/^Columns/) as HTMLSelectElement).value).toBe("2");
  expect((screen.getByLabelText(/^Spacing/) as HTMLSelectElement).value).toBe("large");
});
