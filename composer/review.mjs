import { z } from "zod";
import { combos, combo } from "./catalog.mjs";
import { compose } from "./compose.mjs";

export const reviewInstructions = `For an existing project start with audit_project. Report only measured evidence. Use reuse_analysis and migration_plan before changing anything. Collect matching desktop and mobile captures, including open panels. Run visual_parity before accepting a change. Use configure_performance for reproducible changes and follow SPEED.md. Never send credentials, customer data, screenshots or source to a public endpoint.`;

const id = z.string().trim().min(1).max(96);
const number = z.number().nonnegative().max(1e9);
const metric = z.object({ observed: number, budget: number, baseline: number.optional() }).strict();
const control = z.object({
  id, role: id, name: z.string().max(160).optional(), target: id.optional(),
  width: number.optional(), height: number.optional(), focusVisible: z.boolean().optional(),
  keyboard: z.boolean().optional(), token: id.optional(), contrast: number.optional(),
  largeText: z.boolean().optional(), textClipped: z.boolean().optional()
}).strict();
const input = {
  parts: z.array(id).max(500).optional().describe("Component names only. File stems or kebab-case ids."),
  controls: z.array(control).max(200).optional().describe("Measured interactive elements with stable ids. Use neutral names and route ids."),
  metrics: z.object({ initialKiB: metric.optional(), lcpMs: metric.optional(), inpMs: metric.optional(), cls: metric.optional(), ttfbMs: metric.optional(), backendMs: metric.optional(), dbMs: metric.optional(), renderMs: metric.optional(), authMs: metric.optional() }).strict().optional(),
  context: z.enum(["public", "workspace", "conversation", "checkout"]).optional(),
};
const digest = z.string().regex(/^[a-f0-9]{64}$/i);
const capture = z.object({
  viewport: z.tuple([z.number().int().positive(), z.number().int().positive()]),
  theme: id, state: id, locale: id, route: id, fixture: id,
  image: digest.optional().describe("SHA-256 of the screenshot, with a fixed browser, DPR and encoding"),
  controls: digest.optional().describe("SHA-256 of ordered roles, labels, targets and bounding boxes"),
  count: z.number().int().nonnegative()
}).strict();

export function parity({ before, after }) {
  const key = ({ route, viewport, theme, state, locale, fixture }) => JSON.stringify([route, viewport, theme, state, locale, fixture]);
  function index(list) {
    const map = new Map(list.map(item => [key(item), item]));
    if (map.size !== list.length) throw new Error("Duplicate capture. Use a distinct fixture or state for each view.");
    return map;
  }
  const left = index(before), right = index(after);
  const views = [...new Set([...left.keys(), ...right.keys()])].map(view => {
    const a = left.get(view), b = right.get(view);
    const missing = [], changed = [];
    if (!a || !b) missing.push(a ? "after" : "before");
    else {
      for (const field of ["image", "controls"]) {
        if (!a[field] || !b[field]) missing.push(field);
        else if (a[field].toLowerCase() !== b[field].toLowerCase()) changed.push(field);
      }
      if (a.count !== b.count) changed.push("count");
    }
    return { view: JSON.parse(view), missing, changed };
  });
  const status = views.some(v => v.changed.length) ? "changed" : views.some(v => v.missing.length) ? "incomplete" : "match";
  return { status, views, next: status === "changed" ? "Inspect the affected views before applying changes." :
    status === "incomplete" ? "Capture both fingerprints for each missing view." : "Only supplied views match. Check focus, navigation and other states separately." };
}

const strategies = {
  public: ["Render the main content as HTML.", "Defer optional panels and preload only critical assets."],
  workspace: ["Keep the shell mounted and update only changed records.", "Scope caches to the active account. Roll back rejected reversible edits."],
  conversation: ["Make the composer usable first.", "Stream incremental results and keep completed messages stable."],
  checkout: ["Keep the form responsive.", "Confirm price, inventory and payment on the server before reporting success."]
};
const fixes = {
  initialKiB: "Trace initial imports. Split optional panels and shared dictionaries. Recheck all initial chunks.",
  lcpMs: "Check server timing, render-blocking styles and discovery of the largest visible element.",
  inpMs: "Profile the slow interaction. Split long tasks and limit rendering to affected rows.",
  ttfbMs: "Compare direct and proxied requests, connection reuse and backend spans in the same region.",
  backendMs: "Trace the critical path. Run independent reads in parallel after authorization.",
  authMs: "Share verified identity within this request only. Keep permission checks for each resource.",
  dbMs: "Inspect query plans and repeated lookups. Batch within the same access scope.",
  renderMs: "Profile server rendering. Pre-render public content and stream independent sections where supported.",
  cls: "Reserve image and placeholder dimensions. Compare font metrics before and after loading."
};
function evidence({ controls = [], metrics = {}, context }) {
  const issues = [], missing = [];
  function add(area, priority, path, observed, fix) { issues.push({ area, priority, path, observed, fix }); }
  if (!controls.length) missing.push("controls");
  const tokens = new Map();
  for (const c of controls) {
    const path = "controls." + c.id;
    if (c.width === undefined || c.height === undefined || c.textClipped === undefined) missing.push(path + ".design");
    if (c.name === undefined || c.keyboard === undefined || c.focusVisible === undefined || c.contrast === undefined) missing.push(path + ".accessibility");
    if (c.name !== undefined && !c.name.trim()) add("accessibility", 0, path + ".name", "empty", "Provide a meaningful accessible name.");
    if (c.keyboard === false) add("accessibility", 0, path + ".keyboard", false, "Support keyboard activation and dismissal.");
    if (c.focusVisible === false) add("accessibility", 1, path + ".focusVisible", false, "Restore a visible keyboard focus indicator.");
    if (c.contrast !== undefined && c.contrast < (c.largeText ? 3 : 4.5)) add("accessibility", 1, path + ".contrast", c.contrast, "Review foreground and background contrast for this text size.");
    if (c.textClipped) add("design", 1, path + ".textClipped", true, "Allow translated labels to wrap or resize.");
    if (Math.min(c.width ?? Infinity, c.height ?? Infinity) < 24) add("design", 1, path, "small target", "Check surrounding spacing and expand the hit area where needed.");
    if (c.token) {
      if (!tokens.has(c.role)) tokens.set(c.role, new Set());
      tokens.get(c.role).add(c.token);
    }
  }
  for (const [role, entries] of tokens) if (entries.size > 1) add("design", 2, "roles." + role, [...entries], "Check whether variants are intentional before merging styles.");
  for (const [name, fix] of Object.entries(fixes)) {
    const m = metrics[name];
    if (!m) missing.push("metrics." + name);
    else if (m.observed > m.budget || m.observed > m.baseline) add("performance", m.observed > m.budget ? 1 : 2, "metrics." + name, m, fix);
  }
  issues.sort((a,b) => a.priority - b.priority);
  return { issues, missing, strategies: strategies[context] ?? [] };
}

const libraries = ["radix-ui", "tailwindcss", "tailwind-merge", "@phosphor-icons/react", "cmdk", "sonner",
  "react-resizable-panels", "motion", "react-aria-components", "@base-ui/react", "class-variance-authority"];

export function reviewOperations(catalog) {
  let examples;
  function reuse(parts = []) {
    examples ??= combos().map(id => {
      const { files, once } = compose(combo(id).model, catalog);
      const manifest = JSON.parse(files["package.json"]);
      return { id, imports: { ...manifest.dependencies, ...manifest.devDependencies },
        parts: new Set(Object.values(catalog.items).filter(item => Object.hasOwn(files, "src/" + item.file) || Object.hasOwn(once, "src/" + item.file)).map(item => item.id)) };
    });
    const matches = [], unmatched = [];
    for (const name of new Set(parts)) {
      const id = name.replace(/\.[jt]sx?$/i, "").replace(/([a-z0-9])([A-Z])/g, "$1-$2").replaceAll("_","-").toLowerCase();
      if (!Object.hasOwn(catalog.items, id)) { unmatched.push(name); continue; }
      matches.push({ name, id, purpose: catalog.items[id].purpose, demos: examples.filter(x => x.parts.has(id)).map(x => x.id) });
    }
    const packages = libraries.map(name => ({ name, declared: Object.hasOwn(catalog.packages, name), demos: examples.filter(x => Object.hasOwn(x.imports, name)).map(x => x.id) }));
    const integrations = {
      "shadcn/ui": "Registry export and theme tokens",
      "@floating-ui/react-dom": "Transitive dependency in the library lockfile",
      "storybook": "Development and accessibility stories",
      "lucide-react": "Not bundled. The default icon set is Phosphor.",
      "vaul": "Not bundled. The sheet uses Base UI."
    };
    const dragAndDrop = ["@dnd-kit/core", "@dnd-kit/sortable", "@dnd-kit/utilities"].map(name => ({
      name, demos: examples.filter(x => Object.hasOwn(x.imports, name)).map(x => x.id)
    }));
    return { matches, unmatched, packages, integrations, dragAndDrop, note: "Name matches are candidates. Compare props, behavior and styling. Demo coverage means a generated file or declared dependency, not a visible control on every screen." };
  }
  function audit(data) {
    const report = evidence(data);
    if (!data.parts?.length) report.missing.push("parts");
    return { ...report, inventory: reuse(data.parts), next: report.issues[0]?.fix ?? (report.missing.length ? "Collect missing evidence." : "Check visual parity on the measured routes.") };
  }
  const review = (name, description, run) => ({ name, description, input, run, review: true });
  const byArea = area => data => {
    const report = evidence(data);
    return { issues: report.issues.filter(i => i.area === area), checked: area === "performance" ? Object.keys(data.metrics ?? {}) : (data.controls ?? []).map(c => c.id),
      missing: report.missing.filter(key => area === "performance" ? key.startsWith("metrics") : key === "controls" || key.endsWith("." + area)),
      ...(area === "performance" ? { strategies: report.strategies, metrics: data.metrics ?? {} } : {}) };
  };
  return [
    review("audit_project", "Inventory reusable parts and report measured issues and gaps. Supply observations, never private source.", audit),
    review("recommend_improvements", "Prioritize observed issues. Priority 0 blocks interaction, 1 needs a fix, 2 calls for review.", data => {
      const { issues, missing, strategies } = evidence(data);
      return { actions: issues, missing, strategies, next: issues.length ? "Fix the first item and repeat its measurement." : "Collect missing measurements before claiming success." };
    }),
    review("performance_plan", "Compare observed metrics with supplied budgets and baselines. Choose a strategy by context.", byArea("performance")),
    review("design_review", "Check measured target sizes, clipped text and style variants for a shared role.", byArea("design")),
    review("accessibility_review", "Flag observed problems with names, keyboard, focus and contrast. This is a partial review.", byArea("accessibility")),
    review("reuse_analysis", "Map existing component names to catalog candidates, example projects and dependency coverage.", data => reuse(data.parts)),
    review("migration_plan", "Plan an incremental migration with an isolated preview and a rollback for each candidate.", data => {
      const { matches, unmatched } = reuse(data.parts);
      return { keep: unmatched, steps: matches.map(({ name, id, demos }) => ({ name, inspect: { tool: "describe_part", arguments: { id } },
        ...(demos.length ? { example: { tool: "get_combo", arguments: { id: demos[0] } } } : {}),
        apply: "Adapt one instance behind a local switch. Preserve labels, callbacks, focus and destinations.",
        gate: "Compare visual_parity and performance_plan against baseline before continuing.", rollback: "Restore the original " + name + " binding." })),
        next: "Preview in an empty folder. Never overwrite an existing site." };
    }),
    { name: "visual_parity", description: "Compare paired screenshot and ordered control SHA-256 fingerprints. Reports changes and missing evidence without visiting URLs.",
      input: { before: z.array(capture).min(1).max(48), after: z.array(capture).max(48) }, run: parity, review: true }
  ];
}
