import { defaults, performanceFiles } from "./performance.mjs";
import { attr, chartCard, dataList, failed, fieldLines, fieldTypes, filterBar, formFields, html, importer, Imports, INVALID, js, metricRow, pageHeader, pascal, source, storeOf } from "./code.mjs";
import { contrast, darkPrimary, readable, surfaces, toOklch } from "./color.mjs";
import { advice, hrefOf, pageScreen, pathsOf, rootOf, review, starterOf, withParts } from "./page.mjs";
import { publicFiles, siteApp, siteFiles } from "./site.mjs";
import { slug, validate } from "./validate.mjs";

export { contrast, toOklch, validate };
import metadata from "../package.json" with { type: "json" };
export const VERSION = metadata.version;

export class SpecError extends Error {
  /** @param {import("./validate.mjs").Problem[]} problems */
  constructor(problems) {
    super(problems.map(({ path, message, fix }) => `${path}: ${message}${fix ? `. ${fix}` : ""}`).join("\n"));
    this.problems = problems;
  }
}

/** Merges the three data files of the catalog into the shape used here. */
export function createCatalog({ items, packages, files, locales, samples = {} }) {
  const flat = {};
  for (const [level, group] of Object.entries(items)) for (const [id, item] of Object.entries(group)) flat[id] = { id, level: level.slice(0, -1), ...item };
  const icons = [...(files["lib/icons.ts"] ?? "").matchAll(/^ {2}(\w+)Icon,/gm)].map(([, name]) => name.replace(/(?<=[a-z0-9])(?=[A-Z])/g, "-").toLowerCase());
  return { items: flat, packages, files, locales, samples, icons };
}

// --- Theme -----------------------------------------------------------------

/** Pairs that work together, from open fonts kept in the project. No request goes to another company. */
const SANS = "ui-sans-serif, system-ui, sans-serif";
const fonts = {
  system: { title: SANS, body: SANS, packages: [] },
  modern: { title: `"Inter Variable", ${SANS}`, body: `"Inter Variable", ${SANS}`, packages: ["inter"] },
  editorial: { title: '"Fraunces Variable", ui-serif, Georgia, serif', body: `"Inter Variable", ${SANS}`, packages: ["fraunces", "inter"] },
  classic: { title: '"Source Serif 4 Variable", ui-serif, Georgia, serif', body: '"Source Serif 4 Variable", ui-serif, Georgia, serif', packages: ["source-serif-4"] },
  technical: { title: `"Space Grotesk Variable", ${SANS}`, body: `"Inter Variable", ${SANS}`, packages: ["space-grotesk", "inter"] },
  friendly: { title: `"Manrope Variable", ${SANS}`, body: `"Manrope Variable", ${SANS}`, packages: ["manrope"] },
};

/** The six colors of the page, when the person chose them. Without them, theme.css makes neutrals out of the main color. */
const VARIABLES = { background: "background", foreground: "foreground", card: "card", subtle: "subtle", muted: "muted-foreground", border: "border", input: "input" };
const own = (colors) => Object.entries(surfaces(colors)).map(([name, value]) => `  --${VARIABLES[name]}: ${value};\n`).join("");

/** Limit the effect to the navigation shell, including its mobile drawer. */
export function navigationCss(effect) {
  const styles = {
    underline: "box-shadow: inset 0 -2px var(--primary); border-radius: 0;",
    pill: "background: var(--primary); color: var(--primary-foreground); border-radius: 999px;",
    lift: "box-shadow: 0 3px 10px color-mix(in oklab, var(--foreground) 14%, transparent); background: var(--card); color: var(--foreground);",
    glow: "background: radial-gradient(ellipse at bottom, color-mix(in oklab,var(--primary) 25%,transparent),transparent 85%); color: var(--foreground);",
  };
  if (!Object.hasOwn(styles, effect)) return "";
  const link = "[data-ui-nav] > a";
  const active = link + ":is([aria-current], :hover, :focus-visible)";
  const lift = effect === "lift" ? active + " { transform: translateY(-2px); }" : "";
  return "\n" + active + " { " + styles[effect] + " }\n" + active + " svg { color: inherit; }\n@media (prefers-reduced-motion: no-preference) { " + link + " { transition: transform .16s, color .16s, background-color .16s, box-shadow .16s; } " + lift + " }\n";
}

function brand({ primary = "#1F6C9F", radius = 8, font = "system", colors = {} } = {}) {
  const { c, h } = toOklch(primary);
  const dark = darkPrimary(primary, colors.dark);
  const base = `:root {\n  --brand: ${primary};\n  --brand-foreground: ${readable(primary)};\n  --brand-dark: ${dark};\n  --brand-dark-foreground: ${readable(dark)};\n  --hue: ${h.toFixed(1)};\n  --tint: ${Math.min(1, c / 0.08).toFixed(2)};\n  --radius: ${radius}px;\n  --font-title: ${fonts[font].title};\n  --font-body: ${fonts[font].body};\n}\n`;
  const night = colors.dark && own(colors.dark);
  return base + (colors.light ? `\n/* Colors of the page. */\n:root {\n${own(colors.light)}}\n` : "")
    + (night ? `\n/* The same in the dark. CSS cannot share a block between a media query and a selector. */\n@media (prefers-color-scheme: dark) {\n  :root:not([data-theme="light"]) {\n${night.replace(/^/gm, "  ").trimEnd()}\n  }\n}\n:root[data-theme="dark"] {\n${night}}\n` : "");
}

// --- Screens ---------------------------------------------------------------

const screenFile = (id, imports, top, body, structure, zones) => `${imports.write()}\n\n${top.length ? `${top.join("\n")}\n\n` : ""}export function ${pascal(id)}Screen() {\n${body.length ? `${body.join("\n")}\n\n` : ""}  return (\n    <${structure}\n${zones.map((zone) => `      ${zone}`).join("\n")}\n    />\n  );\n}\n`;

function dashboardScreen(id, screen, spec, catalog) {
  const tools = importer(catalog);
  const { imports, use, feature, data } = tools;

  const { fields } = spec.data[screen.data];
  const label = (name) => fields[name].label ?? name;
  const [filters] = screen.zones.filters ?? [];
  const [metrics] = screen.zones.metrics ?? [];
  const [table] = screen.zones.table ?? [];
  const charts = screen.zones.charts ?? [];
  const period = filters?.period;
  const drag = table?.features?.includes("drag");
  const compare = Boolean(period && metrics);

  // A project with a variable or import nobody uses does not build.
  const needsRows = Boolean(metrics || charts.length || table);
  const needsAll = Boolean(needsRows || filters);

  imports.add("@/lib/locale", "useLocale");
  data("type FieldType", ...(needsAll ? ["type DataRow"] : []));
  use("alert"); use("dashboard"); use("page-header");

  const top = [
    fieldTypes(fields),
    ...(needsAll ? ["const NO_ROWS: DataRow[] = [];"] : []),
  ];
  const body = [
    source(screen, spec, tools),
    `  const { t${charts.some(({ group }) => fields[group].type === "date") ? ", formatDate" : ""} } = useLocale();`,
  ];
  if (drag) {
    imports.add("react", "useState");
    data("mergeOrder");
    body.push("  // The new order lives in this page only. Save it in your backend to keep it.", "  const [ordered, setOrdered] = useState<DataRow[] | null>(null);");
  }
  if (needsAll) body.push(`  const all = ${drag ? "ordered ?? " : ""}${drag ? "(" : ""}state.status === "ready" ? state.rows : NO_ROWS${drag ? ")" : ""};`);
  if (metrics || charts.length) body.push('  const loading = state.status === "loading";');
  if (filters) {
    imports.add("react", "useState");
    use("filter-bar", "type FilterValues", ...(needsRows ? ["filterRows"] : []));
    body.push("  const [filters, setFilters] = useState<FilterValues>({ period: {}, choices: {} });");
    if (needsRows) {
      imports.add("react", "useMemo");
      body.push(`  const rows = useMemo(() => filterRows(all, filters${period ? `, ${js(period)}` : ""}), [all, filters]);`);
    }
  } else if (needsRows) body.push("  const rows = all;");
  if (compare) {
    imports.add("@/ui/period/period", "previousPeriod");
    body.push("  const before = useMemo(() => {", "    const previous = previousPeriod(filters.period);", `    return previous && filterRows(all, { ...filters, period: previous }, ${js(period)});`, "  }, [all, filters]);");
  }

  use("button");
  body.push("", `  const header = ${pageHeader(screen)};`, ...failed("Dashboard"));
  const zones = ["header={header}"];
  if (filters) zones.push(`filters={${filterBar(filters, label, tools)}}`);
  zones.push(INVALID);
  if (metrics) zones.push(`metrics={\n        ${metricRow(metrics, tools, compare ? { before: "before" } : {})}\n      }`);
  if (charts.length) zones.push(`charts={[\n${charts.map((chart) => `          ${chartCard(chart, fields, tools, {}, true)},`).join("\n")}\n      ]}`);
  if (table) {
    const { constants, element } = dataList(table, fields, label, tools, drag ? ["onRowsChange={(moved) => setOrdered(mergeOrder(all, moved))}"] : []);
    top.push(...constants);
    zones.push(`table={\n        ${element}\n      }`);
  }
  return screenFile(id, imports, top, body, "Dashboard", zones);
}

function listDetailScreen(id, screen, spec, catalog) {
  const tools = importer(catalog);
  const { imports, use, data } = tools;
  const { fields } = spec.data[screen.data];
  const label = (name) => fields[name].label ?? name;
  const [filters] = screen.zones.filters ?? [];
  const [list] = screen.zones.list;
  const [detail] = screen.zones.detail;
  const drag = list.features?.includes("drag");
  const bulk = list.features?.includes("select");
  const toast = spec.features?.includes("toast");
  if (toast) imports.add("@/ui/toast/toast", "notify");
  const server = Boolean(spec.data[screen.data].url);
  if (server) use("sync-notice");
  const undo = (message, run) => `notify(${message}, { label: t("undo"), failed: t("undoFailed"), run: ${run} });`;

  imports.add("react", "useState");
  imports.add("@/lib/locale", "useLocale");
  data("type FieldType", "type DataRow", ...(drag ? ["mergeOrder"] : []));
  use("alert"); use("button"); use("list-detail"); use("page-header"); use("record-form"); use("unsaved");

  const body = [
    source(screen, spec, tools, ["save", "remove", ...(bulk ? ["saveMany", "removeMany"] : []), ...(drag ? ["reorder"] : []), ...(server ? ["sync"] : [])]),
    `  const { t${toast ? ", formatNumber" : ""} } = useLocale();`,
    `  const { ${bulk ? "dirty, " : ""}guard, track, prompt } = useUnsaved();`,
    "  const [panel, setPanel] = useState<{ key: number; row: DataRow | null } | null>(null);",
    '  const all = state.status === "ready" ? state.rows : NO_ROWS;',
  ];
  if (filters) {
    imports.add("react", "useMemo");
    use("filter-bar", "filterRows", "type FilterValues");
    body.push("  const [filters, setFilters] = useState<FilterValues>({ period: {}, choices: {} });", `  const rows = useMemo(() => filterRows(all, filters${filters.period ? `, ${js(filters.period)}` : ""}), [all, filters]);`);
  } else body.push("  const rows = all;");
  body.push(
    "  const open = (row: DataRow | null) => guard(() => setPanel({ key: Date.now(), row }));", "",
    `  const header = ${pageHeader(screen, '<Button tone="primary" disabled={state.status !== "ready"} onClick={() => open(null)}>{t("newRecord")}</Button>')};`,
    ...failed("ListDetail"),
  );
  let actions = [];
  if (bulk) {
    use("bulk-actions");
    const choices = detail.fields.filter((name) => fields[name].options).map((name) => `{ id: ${js(name)}, label: ${js(label(name))}, options: ${js(fields[name].options)} }`);
    actions = [`selectionActions={(chosen) => {
            const ids = chosen.map(({ rowId }) => rowId);
            // The open record would show old values.
            const closeOpen = () => { if (panel?.row && ids.includes(panel.row.rowId)) setPanel(null); };
            return (
              <BulkActions
                count={chosen.length}
                disabled={dirty}${choices.length ? `\n                choices={[${choices.join(", ")}]}` : ""}
                onSet={async (field, value) => { await saveMany(ids.map((rowId) => ({ rowId, values: { [field]: value } }))); closeOpen();${toast ? ` ${undo('t("changedMany", { n: formatNumber(ids.length) })', "() => saveMany(chosen.map((row) => ({ rowId: row.rowId, values: { [field]: row[field] } })))")}` : ""} }}
                onRemove={async () => { ${toast ? "const putBack = " : ""}await removeMany(ids); closeOpen();${toast ? ` ${undo('t("deletedMany", { n: formatNumber(ids.length) })', "putBack")}` : ""} }}${toast ? "\n                undoable" : ""}
              />
            );
          }}`];
  }
  const { constants, element } = dataList(list, fields, label, tools, ["onRowOpen={open}", ...actions, ...(drag ? ["onRowsChange={(moved) => reorder(mergeOrder(all, moved))}"] : [])]);
  const zones = [
    "header={header}",
    ...(filters ? [`filters={${filterBar(filters, label, tools)}}`] : []),
    INVALID.replace("notice={", `notice={<>{prompt}${server ? "<SyncNotice {...sync} onDiscard={() => setPanel(null)} />" : ""}{`).replace(/}$/, "}</>}"),
    `list={\n        ${element}\n      }`,
    "detailKey={panel?.key}",
    `detail={panel && (
        <RecordForm
          key={panel.key}
          ${attr("title", detail.title)}
          fields={FORM}
          record={${server ? "panel.row && (all.find(({ rowId }) => rowId === panel.row!.rowId) ?? panel.row)" : "panel.row"}}
          onSave={async (values) => { const row = await save(values, panel.row?.rowId); setPanel({ ...panel, row }); }}
          onRemove={async () => { ${toast ? "const putBack = " : ""}await remove(panel.row!.rowId); setPanel(null);${toast ? ` ${undo('t("deletedMany", { n: formatNumber(1) })', "putBack")}` : ""} }}${toast ? "\n          undoable" : ""}
          onClose={() => guard(() => setPanel(null))}
          onDirtyChange={track("record")}${server ? "\n          sync={{ saving: sync.saving, refused: panel.row && sync.failed?.rowIds.includes(panel.row.rowId) ? sync.failed.message : undefined }}" : ""}
        />
      )}`,
    ...sides(spec, tools),
  ];
  const top = [fieldTypes(fields), "const NO_ROWS: DataRow[] = [];", ...constants, formFields("FORM", detail.fields.map((name) => [name, fields[name]]), tools)];
  return screenFile(id, imports, top, body, "ListDetail", zones);
}

function wizardScreen(id, screen, spec, catalog) {
  const tools = importer(catalog);
  const { imports, use, data } = tools;
  const { fields } = spec.data[screen.data];
  const [task] = screen.zones.task;
  const importing = task.use === "import-data";
  const [list] = Object.entries(spec.screens).find(([, { structure, data: name }]) => structure === "list-detail" && name === screen.data) ?? [];
  const href = list ? [`listHref=${js(hrefOf(spec, list))}`] : [];

  imports.add("@/lib/locale", "useLocale");
  data("type FieldType");
  use("alert"); use("button"); use("page-header"); use("wizard"); use(task.use);
  const top = [fieldTypes(fields)];
  const body = [source(screen, spec, tools, [importing ? "saveMany" : "save"], true), "  const { t } = useLocale();"];
  let element;
  if (importing) {
    imports.add("@/lib/import", "type ImportField");
    top.push(`const COLUMNS: ImportField[] = [\n${fieldLines(Object.entries(fields).map(([name, { help, ...field }]) => [name, field])).map((line) => `  ${line},`).join("\n")}\n];`);
    element = ["<ImportData fields={COLUMNS} rows={state.rows}", ...(task.match ? [`match=${js(task.match)}`] : []), "onImport={saveMany}", ...href, "/>"].join(" ");
  } else {
    use("unsaved");
    imports.add("@/ui/form/form", "type FormField");
    top.push(`const STEPS: { title: string; fields: FormField[] }[] = [\n${task.steps.map((step) => `  {\n    title: ${js(step.title)},\n    fields: [\n${fieldLines(step.fields.map((name) => [name, fields[name]]), tools.feature).map((line) => `      ${line},`).join("\n")}\n    ],\n  },`).join("\n")}\n];`);
    body.push("  const { track, prompt } = useUnsaved();");
    element = ["<StepForm steps={STEPS} onSave={(values) => save(values)}", 'onDirtyChange={track("steps")}', ...href, "/>"].join(" ");
  }
  body.push("", `  const header = ${pageHeader(screen)};`, ...failed("Wizard"));
  return screenFile(id, imports, top, body, "Wizard", ["header={header}", ...(importing ? [] : ["notice={prompt}"]), 'loading={state.status === "loading"}', `task={state.status === "ready" && ${element}}`]);
}

function settingsScreen(id, screen, spec, catalog) {
  const tools = importer(catalog);
  const { imports, use } = tools;
  use("page-header"); use("settings"); use("settings-group"); use("unsaved");
  imports.add("@/lib/settings", "useSettings");
  const groups = screen.zones.groups.map((group) => ({ ...group, id: slug(group.title), constant: slug(group.title).toUpperCase().replace(/-/g, "_").replace(/^(?=\d)/, "GROUP_") }));
  const defaults = Object.fromEntries(groups.map((group) => [group.id, Object.fromEntries(Object.entries(group.fields).filter(([, { value }]) => value !== undefined).map(([name, { value }]) => [name, value]))]));
  const top = [...groups.map((group) => formFields(`${group.constant}_FIELDS`, Object.entries(group.fields).map(([name, { value: _, ...field }]) => [name, field]), tools)), `const DEFAULTS = ${js(defaults)};`];
  const body = [`  const { value, save } = useSettings(${storeOf(spec, id)}, DEFAULTS);`, "  const { track, prompt } = useUnsaved();"];
  const zones = [
    `header={${pageHeader(screen)}}`,
    `groups={\n        <>\n          {prompt}\n${groups.map((group) => `          <SettingsGroup ${attr("title", group.title)}${group.description ? ` ${attr("description", group.description)}` : ""} fields={${group.constant}_FIELDS} value={value(${js(group.id)})} onSave={(values) => save(${js(group.id)}, values)} onDirtyChange={track(${js(group.id)})} />`).join("\n")}\n        </>\n      }`,
  ];
  return screenFile(id, imports, top, body, "Settings", zones);
}

/** What each form of the ways in calls, and what the other ones say to get to it. */
const DOORS = { "sign-in": { run: "signIn", say: "haveAccount" }, "sign-up": { run: "signUp", say: "createAccount" }, recover: { run: "recover", say: "forgotPassword" } };

function authScreen(id, screen, spec, catalog) {
  const { imports, use } = importer(catalog);
  const [form] = screen.zones.form;
  use("auth"); const tag = use(form.use);
  imports.add("@/lib/session", DOORS[form.use].run);
  const others = Object.entries(spec.screens).filter(([other, one]) => other !== id && one.structure === "auth" && one.area === screen.area && one.zones.form[0].use !== form.use);
  if (others.length) imports.add("@/lib/locale", "useLocale");
  const home = spec.kind === "site" ? js(rootOf(screen.area, spec.areas[screen.area])) : "";
  const submit = form.use === "sign-in" ? `async (credentials) => { await signIn(credentials); ${home ? `window.location.assign(${home})` : 'window.location.hash = ""'}; }` : DOORS[form.use].run;
  return screenFile(id, imports, [], others.length ? ["  const { t } = useLocale();"] : [], "Auth", [
    attr("name", spec.name),
    ...(home ? ['home="/"'] : []),
    `form={<${tag} ${["title", "description", "note"].filter((name) => form[name]).map((name) => attr(name, form[name])).join(" ")} onSubmit={${submit}} />}`,
    ...(others.length ? [`links={[${others.map(([other, one]) => `{ text: t(${js(DOORS[one.zones.form[0].use].say)}), href: ${js(hrefOf(spec, other))} }`).join(", ")}]}`] : []),
  ]);
}

function assistantScreen(id, screen, spec, catalog) {
  const { imports, use, feature } = importer(catalog);
  const [talk] = screen.zones.conversation;
  const [result] = screen.zones.result ?? [];
  imports.add("@/lib/assistant", "useAssistant");
  imports.add("@/lib/locale", "useLocale");
  use("assistant"); use("button"); use("conversation"); use("page-header");
  const top = [];
  if (talk.endpoint) {
    imports.add("@/lib/agent", "connect");
    top.push("/** Your server, with an AG-UI agent. */", `const agent = connect(${js(talk.endpoint)});`);
  } else {
    use("alert");
    imports.add("@/lib/sample-agent", "sampleAgent");
  }
  const body = ["  const { t } = useLocale();", `  const assistant = useAssistant(${talk.endpoint ? "agent" : "sampleAgent"});`];
  if (result) {
    use("tool-result");
    imports.add("react", "useState");
    body.push("  const [open, setOpen] = useState<string | null>(null);", "  const result = assistant.entries.find((entry) => entry.id === open);");
  }
  const clear = result ? "() => { assistant.clear(); setOpen(null); }" : "assistant.clear";
  const zones = [
    `header={${pageHeader(screen, `<Button disabled={!assistant.entries.length} onClick={${clear}}>{t("newConversation")}</Button>`)}}`,
    ...(talk.endpoint ? [] : ['notice={<Alert title={t("sampleAgent")} />}']),
    `conversation={<Conversation ${["assistant={assistant}", attr("greeting", talk.greeting), ...(talk.suggestions?.length ? [`suggestions={${js(talk.suggestions)}}`] : []), ...(talk.features ?? []).map((name) => `format={${feature("message", name)}}`), ...(result ? ["onOpenResult={setOpen}"] : [])].join(" ")} />}`,
    ...(result ? ["resultKey={result?.id}", `result={result && <ToolResult ${attr("title", result.title)} entry={result} onClose={() => setOpen(null)} />}`, ...sides(spec, { feature })] : []),
  ];
  return screenFile(id, imports, top, body, "AssistantFrame", zones);
}

/** Optional parts of the whole app that a two-sided screen receives. */
const sides = (spec, { feature }) => [["resize", "split"], ["motion", "presence"]].filter(([name]) => spec.features?.includes(name)).map(([name, prop]) => `${prop}={${feature("app-shell", name)}}`);

const structures = { page: pageScreen, assistant: assistantScreen, dashboard: dashboardScreen, "list-detail": listDetailScreen, wizard: wizardScreen, settings: settingsScreen, auth: authScreen };

/** The navigation around the screens of an app, with the extras it has. `items` and `outside` name lists in the file. */
function frame(spec, entry, catalog, imports) {
  imports.add("@/structures/app-shell", "AppShell");
  if (entry) imports.add("@/ui/button/button", "Button");
  const { features = {} } = catalog.items["app-shell"];
  const extra = (name) => {
    if (!spec.features?.includes(name)) return "";
    imports.add(`@/${features[name].file.replace(/\.tsx$/, "")}`, features[name].export);
    return features[name].export;
  };
  const [Command, Toaster, Theme] = ["command", "toast", "theme"].map(extra);
  const buttons = [
    ...(Theme ? [`<${Theme} />`] : []),
    ...(Command ? [`<${Command} screens={${entry ? "[...SCREENS, ...OUTSIDE]" : "SCREENS"}} />`] : []),
    ...(entry ? [`<Button asChild size="sm"><a href=${js(hrefOf(spec, entry[0]))}>{${js(entry[1].title)}}</a></Button>`] : []),
  ];
  return { actions: buttons.length ? ` actions={${buttons.length > 1 ? `<>${buttons.join("")}</>` : buttons[0]}}` : "", after: Toaster ? `\n      <${Toaster} />` : "", extra };
}

/** The picture beside each screen in the navigation. */
const ICONS = { dashboard: "chart-line-up", "list-detail": "clipboard-text", wizard: "upload-simple", settings: "gear", assistant: "sparkle", page: "file-text" };
const iconOf = (screen, imports) => { const name = `${pascal(screen.icon ?? ICONS[screen.structure])}Icon`; imports.add("@/lib/icons", name); return `<${name} aria-hidden />`; };

/** Sign-in is shown without the frame and the navigation. */
const split = (screens) => { const outside = screens.filter(([, { structure }]) => structure === "auth"); return { outside, inside: screens.filter((screen) => !outside.includes(screen)) }; };
const lists = (inside, outside, entry, imports) => [...(inside.length ? [`const SCREENS = [\n${inside.map((one) => entry(one).replace(/, href:/, `, icon: ${iconOf(one[1], imports)}, href:`)).join("\n")}\n];`] : []), ...(outside.length ? [`/** Shown without the frame and the navigation. */\nconst OUTSIDE = [\n${outside.map(entry).join("\n")}\n];`] : [])].join("\n");

const appMenu = ({ layout }) => (layout?.app && layout.app !== "side" ? ` menu="${layout.app}"` : "");

/** The frame of an area of a site that works as an app. */
function areaFrame(id, spec, catalog) {
  const { inside, outside } = split(Object.entries(spec.screens).filter(([, screen]) => screen.area === id));
  const imports = new Imports();
  imports.add("react", "type ReactNode");
  const { actions, after } = frame(spec, outside[0], catalog, imports);
  const all = lists(inside, outside, ([screen, { title, menu }]) => `  { id: ${js(screen)}, label: ${js(menu || title)}, href: ${js(hrefOf(spec, screen))} },`, imports);
  return `${imports.write()}

${all}

export function ${pascal(id)}Area({ current, children }: { current: string; children: ReactNode }) {
  return (
    <>
      <AppShell ${attr("name", spec.areas[id].title)} home="/" items={SCREENS} current={SCREENS.find(({ href }) => href === current)?.id ?? ""}${appMenu(spec)}${actions}>
        {children}
      </AppShell>${after}
    </>
  );
}
`;
}

function app(spec, screens, catalog) {
  const { inside, outside } = split(screens);
  const imports = new Imports();
  imports.add("react", "Suspense", "useEffect", "useSyncExternalStore");
  imports.add("@/locale", "settings");
  imports.add("@/lib/lazy", "screen");
  imports.add("@/lib/locale", "LocaleProvider");
  imports.add("@/lib/navigate", "warm");
  imports.add("@/ui/skeleton/skeleton", "Skeleton");
  const { actions, after, extra } = inside.length ? frame(spec, outside[0], catalog, imports) : {};
  const Presence = extra?.("motion");
  const waiting = (name) => `<Suspense fallback={<Skeleton className="h-96" />}><${name}.Screen key={${name}.id} /></Suspense>`;
  const all = lists(inside, outside, ([id, { title }]) => `  { id: ${js(id)}, label: ${js(title)}, href: ${js(`#/${id}`)}, ...screen(() => import(${js(`@/screens/${id}`)}).then((file) => file.${pascal(id)}Screen)) },`, imports);
  return `${imports.write()}

/** Each screen is a file of its own: people only download the ones they open. */
${all}
const ALL = [${[...(inside.length ? ["...SCREENS"] : []), ...(outside.length ? ["...OUTSIDE"] : [])].join(", ")}];

/** "#/orders" is a screen. "#prices" is a place in the current one, so the screen stays. */
let address = "";
const readAddress = () => {
  const { hash } = window.location;
  if (!hash || hash.startsWith("#/")) address = hash;
  return address;
};

function subscribe(onChange: () => void) {
  const change = () => {
    const before = address;
    if (readAddress() !== before) window.scrollTo({ top: 0, behavior: "instant" });
    onChange();
  };
  window.addEventListener("hashchange", change);
  return () => window.removeEventListener("hashchange", change);
}

export function App() {
  const hash = useSyncExternalStore(subscribe, readAddress);
  useEffect(() => warm((link) => ALL.find(({ href }) => href === link.hash)?.preload()), []);
${outside.length ? `  const outside = OUTSIDE.find(({ href }) => href === hash)${inside.length ? "" : " ?? OUTSIDE[0]"};
  ${inside.length ? "if (outside) " : ""}return <LocaleProvider {...settings}>${waiting("outside")}</LocaleProvider>;
` : ""}${inside.length ? `  const current = SCREENS.find(({ href }) => href === hash) ?? SCREENS[0];
  return (
    <LocaleProvider {...settings}>
      <AppShell ${attr("name", spec.name)} items={SCREENS} current={current.id}${appMenu(spec)}${actions}>
        ${Presence ? `<${Presence} id={current.id} wait>${waiting("current")}</${Presence}>` : waiting("current")}
      </AppShell>${after}
    </LocaleProvider>
  );
` : ""}}
`;
}

// --- Dependencies ----------------------------------------------------------

const importsOf = (source) => [...source.matchAll(/^(?:import|export)\s[^"']*?from\s+"([^"]+)"/gm), ...source.matchAll(/^import\s+"([^"]+)"/gm)].map((match) => match[1]);
const packageOf = (path) => path.split("/").slice(0, path.startsWith("@") ? 2 : 1).join("/");

/** Follows the imports from the entry files. What nobody imports never enters the project. */
function collect(entries, generated, catalog, unknown) {
  const files = new Map();
  const packages = new Set();
  const queue = [...entries];
  while (queue.length) {
    const path = queue.pop();
    if (files.has(path)) continue;
    const source = generated[path] ?? catalog.files[path];
    if (source === undefined) throw new Error(`The catalog has no file "${path}"`);
    files.set(path, source);
    for (const target of importsOf(source)) {
      if (target.startsWith("@/")) {
        const found = [".tsx", ".ts"].map((extension) => target.slice(2) + extension).find((name) => name in generated || name in catalog.files);
        if (!found && unknown && /^(parts|code)\//.test(path)) { unknown.push(`${path} imports "${target}", which does not exist`); continue; }
        if (!found) throw new Error(`"${path}" imports "${target}", which does not exist`);
        queue.push(found);
      } else packages.add(packageOf(target));
    }
  }
  return { files, packages };
}

function withNeeds(names, catalog) {
  const all = new Set();
  const visit = (name) => {
    if (all.has(name)) return;
    if (!catalog.packages[name]) throw new Error(`The catalog has no version for the package "${name}"`);
    all.add(name);
    catalog.packages[name].needs?.forEach(visit);
  };
  names.forEach(visit);
  return [...all].sort();
}

/** What an item brings along, for the catalog pages and for AI clients. */
export function describe(id, catalog, features = []) {
  const item = catalog.items[id];
  if (item.level === "own") return { files: [item.file], packages: [] };
  const { files, packages } = collect([item.file, ...features.map((name) => item.features[name].file)], {}, catalog);
  return { files: [...files.keys()].sort(), packages: withNeeds(packages, catalog) };
}

// --- Project ---------------------------------------------------------------

/**
 * Turns a spec into files. Pure: same spec and same catalog, same result.
 * `once` has the files that belong to the person, which are only written when they do not exist. `own` has the ones that do.
 * @returns {{ files: Record<string, string>, once: Record<string, string>, packages: Record<string, { version: string, license: string, dev?: boolean }>, warnings: string[] }}
 */
export function compose(spec, library, { own = {}, samples = true, full = false } = {}) {
  const problems = validate(spec, library);
  if (problems.length) throw new SpecError(problems);
  const catalog = withParts(spec, library);
  const isSite = spec.kind === "site";

  const theme = spec.theme ?? {};
  const screens = Object.entries(spec.screens ?? {});
  const isApp = spec.kind !== "components";
  const generated = {};
  for (const [id, screen] of screens) generated[`screens/${id}.tsx`] = structures[screen.structure](id, screen, spec, catalog);

  // Files that belong to the person: made once, then only read, to know what they need.
  const once = {};
  const slots = Object.values(generated).flatMap((source) => importsOf(source)).filter((path) => path.startsWith("@/code/")).map((path) => `${path.slice(2)}.tsx`);
  for (const path of [...new Set([...slots, ...Object.keys(spec.parts ?? {}).map((id) => `parts/${id}.tsx`)])]) once[path] = own[path] ?? starterOf(path, catalog.items);

  const entries = [...Object.keys(generated), ...Object.keys(once)];
  for (const [id, features] of Object.entries(spec.components ?? {})) entries.push(catalog.items[id].file, ...features.map((name) => catalog.items[id].features[name].file));
  if (screens.length) {
    const { locale = "en-US", currency = "USD" } = spec.format ?? {};
    const labels = catalog.locales[locale.split("-")[0].toLowerCase()];
    generated["locale.ts"] = `import type { LocaleSettings } from "@/lib/locale";\n\nexport const settings: LocaleSettings = ${JSON.stringify({ locale, currency, ...(labels ? { labels } : {}) }, null, 2)};\n`;
    generated["App.tsx"] = isSite ? siteApp(spec) : app(spec, screens, catalog);
    for (const [id, area] of Object.entries(spec.areas ?? {})) if (area.frame === "app") {
      generated[`areas/${id}.tsx`] = areaFrame(id, spec, catalog);
      entries.push(`areas/${id}.tsx`);
    }
    if (isSite) entries.push("lib/navigate.ts");
    entries.push("App.tsx");
  }

  // Include optional sources without activating incompatible features on the same screen.
  if (full) for (const item of Object.values(library.items)) {
    entries.push(item.file, ...Object.values(item.features ?? {}).map(feature=>feature.file));
  }
  const unknown = [];
  const { files: sources, packages: imported } = collect(entries, { ...generated, ...once }, catalog, unknown);
  // The person may have packages of their own.
  const foreign = [...imported].filter((name) => !catalog.packages[name]);
  if (foreign.length) unknown.push(`Your own code uses ${foreign.join(", ")}. Install ${foreign.length === 1 ? "it" : "them"} yourself`);
  const typefaces = isApp ? fonts[theme.font ?? "system"].packages.map((name) => `@fontsource-variable/${name}`) : [];
  const names = withNeeds([...[...imported].filter((name) => catalog.packages[name]), ...typefaces, "react", ...(isApp ? ["react-dom", "@types/react", "@types/react-dom", "typescript", "vite", "@vitejs/plugin-react", "@tailwindcss/vite"] : []), "tailwindcss"], catalog);
  const packages = Object.fromEntries(names.map((name) => [name, catalog.packages[name]]));

  const files = { "nowhere.json": `${JSON.stringify(spec, null, 2)}\n` };
  for (const [path, source] of sources) if (!(path in once)) files[`src/${path}`] = source;
  files["src/styles/theme.css"] = catalog.files["styles/theme.css"];
  files["src/styles/brand.css"] = brand(theme) + navigationCss(spec.layout?.navigation);
  files["LICENSES.md"] = licenses(packages);

  if (isApp) {
    if (!screens.length) files["src/App.tsx"] = 'export function App() {\n  return <main className="p-6">Import your components here.</main>;\n}\n';
    Object.assign(files, performanceFiles(spec.performance));
    if (sources.has("lib/performance.ts")) files["src/lib/performance.ts"] = "export const performanceOptions = " + JSON.stringify({ ...defaults, ...spec.performance }, null, 2) + ";\n";
    Object.assign(files, shell(spec, theme, packages, typefaces, sources.has("ui/theme-toggle/theme-toggle.tsx")));
    if (isSite) Object.assign(files, publicFiles(spec, catalog), siteFiles(spec, catalog));
    for (const { file, fields } of Object.values(spec.data ?? {}).filter(({ file }) => file)) {
      const header = Object.keys(fields);
      const sample = samples && catalog.samples[file];
      // The sample only fits when it has every field of the spec.
      const fits = sample && header.every((name) => sample.slice(0, sample.indexOf("\n")).trim().split(",").includes(name));
      files[`public/data/${file}`] = fits ? sample : `${header.join(",")}\n`;
    }
  }

  const warnings = [...unknown, ...advice(spec, catalog), ...Object.entries(once).filter(([path]) => own[path] !== undefined).flatMap(([path, source]) => review(`src/${path}`, source, path.startsWith("code/") ? `${pascal(path.slice(5, -4))}Code` : pascal(path.slice(6, -4))))];
  const paper = theme.colors?.light?.background ?? "#ffffff";
  if (theme.primary && contrast(theme.primary, paper) < 3) warnings.push(`The color ${theme.primary} is too light for charts and outlines on ${theme.colors?.light ? `the background ${paper}` : "a white surface"}. Aim for a contrast of 3 or more.`);
  return { files, packages, warnings, once: Object.fromEntries(Object.entries(once).map(([path, source]) => [`src/${path}`, source])) };
}

function licenses(packages) {
  const rows = Object.entries(packages).map(([name, { version, license, dev }]) => `| ${name} | ${version} | ${license} | ${dev ? "development" : "app"} |`);
  return `# Licenses\n\nThe components in this project come from Nowhere UI (MIT) and are yours to change.\n\nPackages this project installs directly. Each one brings its own dependencies.\n\n| Package | Version | License | Used in |\n|---|---|---|---|\n${rows.join("\n")}\n`;
}

/** Before the first paint, so a dark page never flashes in white. */
const SAVED_THEME = '    <script>try { const mode = JSON.parse(localStorage.getItem("nowhere:theme")); if (mode === "system") document.documentElement.removeAttribute("data-theme"); else if (mode === "light" || mode === "dark") document.documentElement.setAttribute("data-theme", mode); } catch {}</script>\n';

function shell(spec, theme, packages, typefaces, choosesTheme) {
  const isSite = spec.kind === "site";
  const pick = (dev) => Object.fromEntries(Object.entries(packages).filter(([, info]) => Boolean(info.dev) === dev).map(([name, { version }]) => [name, version]));
  const attributes = [`lang=${js(spec.format?.locale ?? "en-US")}`, ...(theme.mode && theme.mode !== "system" ? [`data-theme="${theme.mode}"`] : []), ...(theme.density === "compact" ? ['data-density="compact"'] : []), ...(theme.look && theme.look !== "soft" ? [`data-look="${theme.look}"`] : [])];
  return {
    "package.json": `${JSON.stringify({ name: slug(spec.name), private: true, version: "0.1.0", type: "module", scripts: { dev: "vite", build: isSite ? "tsc && vite build --manifest && vite build --ssr src/prerender.tsx --outDir .ssr && node scripts/prerender.mjs" : "tsc && vite build", preview: "vite preview", speed: "node scripts/measure.mjs" }, dependencies: pick(false), devDependencies: pick(true) }, null, 2)}\n`,
    "index.html": `<!doctype html>\n<html ${attributes.join(" ")}>\n  <head>${spec.site?.discovery?.webmcp ? '<script defer src="/agent-pages.js"></script>' : ""}\n    <meta charset="UTF-8" />\n    <meta name="viewport" content="width=device-width, initial-scale=1" />\n    <title>${html(spec.name)}</title>\n${choosesTheme ? SAVED_THEME : ""}  </head>\n  <body>\n    <div id="root"></div>\n    <script type="module" src="/src/main.tsx"></script>\n  </body>\n</html>\n`,
    "vite.config.ts": 'import tailwindcss from "@tailwindcss/vite";\nimport react from "@vitejs/plugin-react";\nimport { fileURLToPath } from "node:url";\nimport { defineConfig' + (isSite ? ", type Plugin" : "") + ' } from "vite";\n\n' + (isSite ? '/** `npm run preview` finds /about in about/index.html, as the servers of static sites do. */\nconst pages: Plugin = {\n  name: "pages",\n  configurePreviewServer: (server) => void server.middlewares.use((request, _response, next) => {\n    request.url = request.url?.replace(/^([^.?]*[^/.?])(?=\\?|$)/, "$1/");\n    next();\n  }),\n};\n\n' : '') + 'export default defineConfig({\n' + (isSite ? "" : '  // Relative paths, so the build also works inside a subfolder.\n  base: "./",\n') + '  plugins: [react(), tailwindcss()' + (isSite ? ", pages" : "") + '],\n  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },\n});\n',
    "tsconfig.json": `${JSON.stringify({ compilerOptions: { target: "ES2023", lib: ["ES2023", "DOM", "DOM.Iterable"], module: "ESNext", moduleResolution: "bundler", jsx: "react-jsx", strict: true, noUnusedLocals: true, noUnusedParameters: true, skipLibCheck: true, noEmit: true, types: ["vite/client"], paths: { "@/*": ["./src/*"] } }, include: ["src"] }, null, 2)}\n`,
    // Lets `npx shadcn add` put parts of other registries in src/components/ui, in the colors of this project.
    "components.json": `${JSON.stringify({ $schema: "https://ui.shadcn.com/schema.json", style: "new-york", rsc: false, tsx: true, tailwind: { config: "", css: "src/styles/theme.css", baseColor: "neutral", cssVariables: true }, aliases: { components: "@/components", ui: "@/components/ui", utils: "@/lib/cn", lib: "@/lib", hooks: "@/hooks" }, iconLibrary: "lucide" }, null, 2)}\n`,
    ".gitignore": `node_modules\ndist\n${isSite ? ".ssr\n" : ""}`,
    "src/main.tsx": 'import { StrictMode } from "react";\nimport { createRoot' + (isSite ? ", hydrateRoot" : "") + ' } from "react-dom/client";\n' + (typefaces.length ? 'import "@/styles/fonts.css";\n' : "") + 'import "@/styles/theme.css";\nimport "@/styles/brand.css";\nimport { App' + (isSite ? ", load, type Page" : "") + ' } from "@/App";\n' + (isSite ? 'import { navigate } from "@/lib/navigate";\n' : "") + '\n' + (isSite ? `const root = document.getElementById("root")!;
const draw = (path: string, page?: Page) => <StrictMode><App path={path} page={page} /></StrictMode>;
const path = window.location.pathname;
const first = draw(path, await load(path));
// The built pages already have their content. In development the page starts empty, and some servers answer with another page.
const ready = root.dataset.path === path.replace(/(.)\\/$/, "$1");
const view = ready ? hydrateRoot(root, first) : createRoot(root);
if (!ready) view.render(first);
navigate({ load, show: (next, page) => { document.title = page.title; view.render(draw(next, page)); } });
` : 'createRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>);\n'),
    "README.md": `# ${spec.name.replace(/\s+/g, " ")}\n\n\`\`\`bash\nnpm install\nnpm run dev\n\`\`\`\n\n${Object.values(spec.data ?? {}).some(({ file }) => file) ? "The data comes from the CSV files in `public/data`. Replace them with yours and keep the column names. Numbers use a point for decimals. Dates are YYYY-MM-DD.\n\n" : ""}${limits(spec)}This project was composed from \`nowhere.json\`. See \`AGENTS.md\` for how to change it.\n`,
    "AGENTS.md": agents(spec),
    ...(typefaces.length ? { "src/styles/fonts.css": typefaces.map((name) => `@import "${name}/index.css";\n`).join("") } : {}),
  };
}

/** What a generated project does not do by itself. */
function limits(spec) {
  const used = Object.values(spec.screens ?? {}).map(({ structure }) => structure);
  const changing = Object.values(spec.screens ?? {}).filter(({ structure }) => ["list-detail", "wizard"].includes(structure));
  return [
    ...(spec.kind === "site" ? ["`npm run build` writes each page as HTML in `dist`, ready for any static host. Search engines and AI agents read it without running scripts: each page has its title, description, facts (schema.org) and a Markdown copy, and the site has `llms.txt` and `robots.txt`" + (spec.site?.url ? " and `sitemap.xml`" : ". Set `site.url` in `nowhere.json` when you know the domain, to get `sitemap.xml` and complete addresses") + ". Your pictures go in `public`. The site expects to be at the root of its domain."] : []),
    ...(Object.values(spec.data ?? {}).some(({ url }) => url) ? ["Some data comes from your server. It answers with a JSON list, or an object with the list in `data`, and the names of the fields are the ones in `nowhere.json`. Check there who is asking."] : []),
    ...(changing.some(({ data }) => spec.data[data].url) ? ["Some screens change records on your server, with `POST`, `PATCH` and `DELETE`. What it must answer is at the top of `useServerRecords`, in `src/lib/server-records.ts`. A change shows at once and goes back if the server refuses it. Prices, stock and permissions are checked there, never here."] : []),
    ...(/"(send|ask)-form"/.test(JSON.stringify(spec.screens ?? {})) ? ["Forms send JSON by POST to their `endpoint`, which you have to make. Check the values there again, limit how often one person can send, and use the `Idempotency-Key` header to ignore repeated messages."] : []),
    ...(changing.some(({ data }) => spec.data[data].file) || used.includes("settings") ? ["Changes made on the screens stay in the browser of each person. After the first change to a record, the CSV file is no longer read there. To save records on a server, give the data a `url` in `nowhere.json` in place of the `file`. For settings, change `src/lib/settings.ts`."] : []),
    ...(used.includes("assistant") ? ["The assistant speaks AG-UI, an open protocol (https://docs.ag-ui.com). Without an `endpoint` in `nowhere.json` it only gives written sample answers, and no AI is involved. Keep model keys on your server, and check there who is asking and what was approved: the approval on the screen protects nothing by itself. Conversations are not saved."] : []),
    ...(JSON.stringify(spec.screens ?? {}).includes('"cart-view"') ? ["The cart stays in the browser. To take payments, give the `cart-view` an `endpoint` of your server: it gets ids and amounts, looks up the prices itself, checks the stock, starts the payment with your provider, and answers with `{ \"url\": \"https://...\" }`. An order is only paid when the provider tells your server, not when the person comes back to the site. After that, empty the cart with `clear()` from `src/lib/cart.ts`."] : []),
    ...(used.includes("auth") ? ["Sign-in is a form without a server behind it: it refuses everyone until you change `src/lib/session.ts`. The other screens are not protected. Protect the data on the server."] : []),
  ].map((text) => `${text}\n\n`).join("");
}

function agents(spec) {
  return `# Working on this project

React, TypeScript and Tailwind CSS. The code is yours: there is no runtime library behind it.

## Where things are

- \`nowhere.json\`: what this project is made of. Change it to add or remove parts.
- \`src/screens\`: one file per screen${Object.keys(spec.screens ?? {}).length ? ` (${Object.keys(spec.screens).join(", ")})` : ""}.
- \`src/structures\`, \`src/blocks\`, \`src/ui\`: layout, sections and elements. Each level only imports the ones after it.
- \`src/parts\`, \`src/code\`: your own parts and code. Nowhere UI only creates these files, and never changes them.
- \`src/lib/api.ts\`: how to talk to a server, when the project has it: time limit, new tries, shared reads.
- \`src/lib/data.ts\`: reads the CSV files and calculates the numbers.
- \`src/lib\`: also where changes are saved (\`records.ts\`, \`server-records.ts\`, \`settings.ts\`) and where sign-in connects (\`session.ts\`), when the project has them.
- \`src/styles/brand.css\`: color and radius. \`src/styles/theme.css\`: all other colors.

## Rules

- To add, change or remove something the catalog has, use \`nowhere-ui\` (\`search\`, \`add-screen\`, \`set\`, \`unset\`) or edit \`nowhere.json\` and run \`nowhere-ui apply\`. Do not write it from scratch.
- For something the catalog does not have, make a part (\`nowhere-ui new-part price-calculator --purpose "..."\`) and write its file in \`src/parts\`. It can then be used in any page, like the others. For something used once, put \`{ "use": "code", "name": "my-idea" }\` in a page and write \`src/code/my-idea.tsx\`. Add \`--preview\` to see the result first, and \`--json\` to read it from a script.
- Parts of shadcn/ui and of its registries work here, in the colors of this project: \`npx shadcn@latest add calendar\` writes them in \`src/components/ui\`. Look in the catalog first, read what came, and use it inside a part of yours.
- Files you edited by hand are never overwritten. New versions of them go to \`.nowhere/incoming\` for you to merge.
- Use the color tokens (\`bg-card\`, \`text-muted-foreground\`), never a fixed color.
- Table features are a list defined outside the component. Row ids must be stable, never the position.
- Dates are text in the form YYYY-MM-DD, so the time zone cannot shift the day.
- Check your work with \`npm run build\`.
`;
}
