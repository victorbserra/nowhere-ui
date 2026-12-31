// @vitest-environment jsdom
import { navigationCss } from "../composer/compose.mjs";
import { LAYOUT } from "../composer/validate.mjs";
import { expect, test } from "vitest";
import { read, written, packed } from "../playground/src/project";
import { translator } from "../playground/src/i18n";
import { move, parts, sketch, handoff } from "../playground/src/sketch";

for (const language of ["pt", "en", "it", "es"] as const) test("sketch and all inserts " + language, () => {
  const { t } = translator(language);
  for (const example of [true, false]) {
    const spec = sketch(language, t, example);
    const project = read(written(spec), { data: {} });
    expect(project.problems).toEqual([]);
    expect(project.result!.warnings).toEqual([]);
    expect(JSON.parse(project.result!.files["nowhere.json"])).toEqual(spec);
    if (example) expect(handoff(spec)).toContain("#/access");
    const screen = spec.screens!.home;
    screen.zones.content.push(...Object.values(parts(t)));
    expect(read(written(spec), { data: {} }).problems).toEqual([]);
    screen.brief = { access: "No guests" };
    expect(packed(spec, project.result!.files, [])["AI-BRIEF.md"]).toContain("No guests");
    screen.brief = { access: 42 as never };
    expect(read(written(spec), { data: {} }).problems.length).toBeGreaterThan(0);
  }
});
test("navigation effects are shared with the downloaded CSS", () => {
  for (const navigation of LAYOUT.navigation) {
    const spec = sketch("en", translator("en").t, true);
    spec.layout = { app: "top", navigation };
    const project = read(written(spec), { data: {} });
    expect(project.problems).toEqual([]);
    const files = project.result!.files;
    expect(files["src/styles/brand.css"]).toContain(navigationCss(navigation));
    if (navigation !== "plain") expect(navigationCss(navigation)).toContain("prefers-reduced-motion");
    expect(files["src/structures/app-shell.tsx"]).toContain("data-ui-nav");
    expect(handoff(spec)).toContain(navigation);
  }
  expect(navigationCss("unknown")).toBe("");
});

test("moves between containers without changing the original or nesting into itself", () => {
  const { card, badge, row } = parts(x => x);
  const list = [badge, card, row];
  expect(move(list, [1], [1], 0)).toBeUndefined();
  expect(move(list, [0], [1], 0)).toMatchObject({ path: [0, 0], content: [{ ...card, children: [badge, ...card.children] }, row] });
  expect(move(list, [2, 0], [], 0)?.content[0]).toEqual(row.children[0]);
  expect(move(list, [0], [], 3)?.content).toEqual([card, row, badge]);
  expect(list[1].use).toBe("card");
  expect(card.children).toHaveLength(1);
});

