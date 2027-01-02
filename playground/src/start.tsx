import { McpSetup } from "./mcp-setup";
import { ChartLineUpIcon, ChatCircleDotsIcon, GlobeIcon, MagicWandIcon, PlusIcon, StorefrontIcon, TableIcon, TrashIcon, type Icon } from "@phosphor-icons/react";
import { lazy, Suspense, useMemo, useRef, useState, type ReactNode } from "react";
const BlogTemplates=lazy(()=>import("./blog-templates"));
import { Badge } from "@/ui/badge/badge";
import { Button } from "@/ui/button/button";
import { Checkbox } from "@/ui/checkbox/checkbox";
import { Field } from "@/ui/field/field";
import { FileUpload } from "@/ui/file-upload/file-upload";
import { Input } from "@/ui/input/input";
import { Select } from "@/ui/select/select";
import { cn } from "@/lib/cn";
import { validate } from "../../composer/compose.mjs";
import { readCsv } from "../../composer/csv.mjs";
import { applyDesign, DESIGNS, type Design } from "../../composer/design.mjs";
import { modules, MODULES, type Place } from "../../composer/modules.mjs";
import { LOCALES, plan, TYPES, type Column, type FieldKind } from "../../composer/plan.mjs";
import { slug } from "../../composer/validate.mjs";
import { catalog, KITS, type Spec } from "./catalog";
import { PlaceField, ThemeFields } from "./controls";
import { HarmonyPicker } from "./harmony-picker";
import { DesignFile, DesignTiles, SchemeTiles } from "./design";
import { useWords } from "./i18n";

import { ProjectPicture } from "./project-picture";
import { sketch } from "./sketch";
import { drafts, deleteDraft, readDraft, written, type Project } from "./project";
import { LANGUAGE_NAMES, type Language } from "./words";

const CARDS: Record<string, { label: string; icon: Icon }> = {
  site: { label: "Public site", icon: GlobeIcon }, shop: { label: "Shop", icon: StorefrontIcon }, tool: { label: "Tool with AI", icon: MagicWandIcon },
  system: { label: "Work system", icon: TableIcon }, dashboard: { label: "Dashboard", icon: ChartLineUpIcon }, assistant: { label: "Assistant", icon: ChatCircleDotsIcon },
};
const KINDS: Record<FieldKind, string> = { text: "Text", long: "Long text", number: "Number", money: "Money", percent: "Percentage", date: "Date", options: "List of options", email: "Email", phone: "Phone", link: "Link" };
const CURRENCIES = ["USD", "EUR", "BRL", "GBP", "MXN", "ARS", "CLP", "COP", "CAD", "AUD", "CHF", "JPY"];

type Row = { key: number; label: string; type: FieldKind; options: string; required: boolean };
type Order = "dmy" | "mdy";
type Csv = ReturnType<typeof readCsv>;
type Source = { key: number; name: string; rows: Row[]; csv?: undefined } | { key: number; bytes: Uint8Array; filename: string; dates?: Order; csv: Csv; twoWays: boolean };

let keys = 0;
const newRow = (): Row => ({ key: ++keys, label: "", type: "text", options: "", required: false });
const optionsOf = (text: string) => text.split(",").map((one) => one.trim()).filter(Boolean);

function Step({ title, children }: { title: string; children: ReactNode }) {
  return <section className="flex flex-col gap-4"><h2 className="text-lg font-semibold">{title}</h2>{children}</section>;
}

function Columns({ source, onChange }: { source: Extract<Source, { rows: Row[] }>; onChange: (source: Source) => void }) {
  const { t } = useWords();
  const set = (key: number, change: Partial<Row>) => onChange({ ...source, rows: source.rows.map((row) => (row.key === key ? { ...row, ...change } : row)) });
  return (
    <>
      <Field label={t("Name of the records")}>{(control) => <Input {...control} maxLength={60} placeholder={t("Such as Patients")} value={source.name} onChange={(event) => onChange({ ...source, name: event.target.value })} />}</Field>
      <ul className="flex flex-col gap-3">
        {source.rows.map((row, index) => {
          const n = index + 1;
          return (
            <li key={row.key} className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
              <div className="min-w-40 flex-1"><Input aria-label={t("Column {n}", { n })} placeholder={t("Column {n}", { n })} maxLength={60} value={row.label} onChange={(event) => set(row.key, { label: event.target.value })} /></div>
              <div className="w-44"><Select className="w-full" aria-label={t("Kind of column {n}", { n })} value={row.type} onValueChange={(type) => set(row.key, { type: type as FieldKind })} options={Object.entries(KINDS).map(([value, label]) => ({ value, label: t(label) }))} /></div>
              <Checkbox label={t("Required")} checked={row.required} onCheckedChange={(on) => set(row.key, { required: on === true })} />
              <Button size="icon" tone="quiet" aria-label={t("Remove column {n}", { n })} disabled={source.rows.length === 1} onClick={() => onChange({ ...source, rows: source.rows.filter(({ key }) => key !== row.key) })}><TrashIcon aria-hidden /></Button>
              {row.type === "options" && <div className="w-full"><Input aria-label={t("Options of column {n}", { n })} placeholder={t("Options, with commas between them")} value={row.options} onChange={(event) => set(row.key, { options: event.target.value })} /></div>}
            </li>
          );
        })}
      </ul>
      <div><Button size="sm" disabled={source.rows.length >= 40} onClick={() => onChange({ ...source, rows: [...source.rows, newRow()] })}><PlusIcon aria-hidden />{t("Add column")}</Button></div>
    </>
  );
}

function CsvSummary({ source, onChange }: { source: Extract<Source, { bytes: Uint8Array }>; onChange: (source: Source) => void }) {
  const { t } = useWords();
  const { csv } = source;
  const fields = Object.entries(csv.source.fields) as [string, { label?: string; type: string }][];
  return (
    <>
      <p className="text-sm text-muted-foreground">{t("{rows} rows, {columns} columns", { rows: csv.rows, columns: fields.length })}</p>
      <ul className="flex flex-wrap gap-2">{fields.map(([id, { label = id }]) => <li key={id}><Badge>{label}</Badge></li>)}</ul>
      {source.twoWays && (
        <Field label={t("How the dates are written")}>
          {(control) => <Select {...control} value={source.dates ?? ""} emptyLabel={t("As text")} onValueChange={(value) => { const dates = (value || undefined) as Order | undefined; onChange({ ...source, dates, csv: readCsv(source.bytes, source.filename, { dates }) }); }} options={[{ value: "dmy", label: t("Day, month, year") }, { value: "mdy", label: t("Month, day, year") }]} />}
        </Field>
      )}
      {csv.notes.some((note) => note.includes("decimal mark")) && <p className="text-sm">{t("Some numbers can be read in two ways. Check them in the preview.")}</p>}
    </>
  );
}

/** From a few choices to a project. Nothing here asks an AI. */
export function Start({ onBuild }: { onBuild: (project: Project) => void }) {
  const { t, name: named, say, language: shown } = useWords();

  const [type, setType] = useState("");
  const [name, setName] = useState("");
  const [language, setLanguage] = useState<Language>();
  const [currency, setCurrency] = useState<string>();
  const [picked, setPicked] = useState<string[]>();
  const [sources, setSources] = useState<Source[]>([]);
  const [design, setDesign] = useState<Design>(DESIGNS.classic);
  /** The same rules as in the project: what the new design does not say stays. */
  const restyle = (next: Design) => setDesign((now) => { const { theme, layout } = applyDesign({ kind: "site", theme: now.theme, layout: now.layout }, { ...next, opening: undefined }); return { theme, layout, opening: { ...now.opening, ...next.opening } }; });
  const [asked, setPlaces] = useState<Record<string, Place>>({});
  const [tried, setTried] = useState(false);
  const [refused, setRefused] = useState<string>();
  const [opened, setOpened] = useState<string>();
  const [saved, setSaved] = useState(drafts);
  const [guide,setGuide]=useState(false);
  function begin(example: boolean) {
    const spec = sketch(shown, t, example);
    onBuild({ text: written(spec), base: spec, data: {}, assumed: [], sketch: true });
  }
  const file = useRef<HTMLInputElement>(null);

  const speaks = language ?? shown;
  const money = currency ?? sources.find((one) => one.csv?.currency)?.csv?.currency ?? LOCALES[speaks][1];
  const chosen = picked ?? TYPES[type]?.modules ?? [];
  // In a site about you, products and articles are pages like the others. In a shop, they have a menu of their own.
  const places = useMemo(() => Object.fromEntries(TYPES[type]?.kind === "site" ? chosen.filter((id) => MODULES[id].places).map((id): [string, Place] => [id, asked[id] ?? (type === "shop" && id === "catalog" ? "area" : "site")]) : []), [type, chosen, asked]);
  const keeps = chosen.some((id) => MODULES[id].data);

  /** What stops the project, in the words of the person. */
  const problem = useMemo(() => {
    if (!type) return t("Choose a type to begin.");
    if (!name.trim()) return t("Give the project a name.");
    if (!keeps) return undefined;
    const seen = new Set<string>();
    for (const source of sources) {
      if (source.csv) { if (seen.has(source.csv.id)) return t("\"{name}\" appears twice.", { name: source.csv.id }); seen.add(source.csv.id); continue; }
      const label = source.name.trim();
      if (!label) return t("Give a name to each set of records.");
      if (seen.has(slug(label))) return t("\"{name}\" appears twice.", { name: label });
      seen.add(slug(label));
      const rows = source.rows.filter((row) => row.label.trim());
      if (!rows.length) return t("\"{name}\" needs at least one column.", { name: label });
      const columns = new Set<string>();
      for (const row of rows) {
        if (columns.has(slug(row.label))) return t("\"{name}\" appears twice.", { name: row.label });
        columns.add(slug(row.label));
        if (row.type === "options" && !optionsOf(row.options).length) return t("\"{name}\" needs its options.", { name: row.label });
      }
    }
    return undefined;
  }, [type, name, keeps, sources, t]);

  const made = useMemo(() => {
    if (problem) return undefined;
    try {
      const data = keeps ? sources.map((source) => (source.csv ? { id: source.csv.id, source: source.csv.source } : { name: source.name, columns: source.rows.filter((row) => row.label.trim()).map(({ label, type: kind, options, required }): Column => ({ label, type: kind, required, ...(kind === "options" ? { options: optionsOf(options) } : {}) })) })) : [];
      return { ...plan({ type, name, language: speaks, currency: money, modules: chosen, ...design, places, data }, catalog), error: undefined };
    } catch (error) { return { error: (error as Error).message }; }
  }, [problem, type, name, speaks, money, chosen, keeps, design, places, sources]);

  function build() {
    setTried(true);
    if (!made || made.error !== undefined) {
      // The name is far from the button, more so on a phone.
      if (type && !name.trim()) document.querySelector<HTMLElement>("#project-name input")?.focus();
      return;
    }
    onBuild({ text: written(made.spec), base: made.spec, assumed: made.assumed, data: Object.fromEntries(keeps ? sources.flatMap((source) => (source.csv ? [[source.csv.file, source.csv.text]] : [])) : []) });
  }
  async function addCsv(given: File) {
    try {
      const bytes = new Uint8Array(await given.arrayBuffer());
      const csv = readCsv(bytes, given.name);
      setSources((all) => [...all, { key: ++keys, bytes, filename: given.name, csv, twoWays: csv.notes.some((note) => note.startsWith("Dates")) }]);
      setRefused(undefined);
    } catch { setRefused(t("This file is not a table with a header and rows.")); }
  }
  async function openSpec(given: File | undefined) {
    if (!given) return;
    try {
      const spec = JSON.parse(await given.text()) as Spec;
      const [first] = validate(spec, catalog);
      if (first) throw new Error(`${first.path}: ${first.message}`);
      onBuild({ text: written(spec), base: spec, assumed: [], data: {}, sketch: Object.values(spec.screens ?? {}).some(screen => screen.structure === "page") });
    } catch (error) { setOpened(t("This file is not a valid nowhere.json: {problem}", { problem: (error as Error).message })); }
  }
  const change = (next: Source) => setSources((all) => all.map((one) => (one.key === next.key ? next : one)));
  const stop = problem ?? made?.error;

  const submit = <>
    <Button type="submit" tone="primary" full>{t("Build project")}</Button>
    <p role="alert" className="text-sm text-danger empty:hidden">{tried && stop}</p>
  </>;

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
      <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-balance">{t("What do you want to build?")}</h1>
      <section className="mt-4" aria-label={t("How to use Nowhere UI")}>
        <h2 className="text-lg font-medium">{t("How to use Nowhere UI")}</h2>
        <div className="mt-3 grid gap-3 md:grid-cols-3">
          {([
            [MagicWandIcon,t("Sketch in the browser"),t("Arrange pages, cards and buttons. Preview on mobile and desktop. No account needed."),<Button key="draw" onClick={()=>begin(false)}>{t("New sketch")}</Button>],
            [GlobeIcon,t("Build and download"),t("Choose a template and export the code with the AI brief in one ZIP."),<Button key="zip" onClick={()=>document.querySelector<HTMLInputElement>("#project-name input")?.focus()}>{t("Choose a template")}</Button>],
            [ChatCircleDotsIcon,t("Work with AI"),t("Use a chat without installing anything, or connect Codex or Claude Code locally."),<Button key="ai" aria-expanded={guide} aria-controls="ai-options" onClick={()=>setGuide(!guide)}>{t("Compare options")}</Button>]
          ] as [Icon,string,string,ReactNode][]).map(([Icon,title,copy,action])=><article key={title} className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
            <h3 className="flex items-center gap-2 font-semibold"><Icon aria-hidden className="size-5"/>{title}</h3>
            <p className="flex-1 text-sm text-muted-foreground">{copy}</p><div>{action}</div>
          </article>)}
        </div>
        <section id="ai-options" hidden={!guide} className="mt-3 space-y-3 rounded-xl border border-border bg-card p-4 text-sm">
          <h3 className="font-semibold">{t("Choose a handoff in Your AI")}</h3>
          <div className="grid gap-3 md:grid-cols-3">
            {[[t("Chat only"),t("Copy the brief into a chat to discuss the design. No download needed.")],
              [t("Project ZIP"),t("Download once. Extract the ZIP and open the folder in Codex or Claude Code. The brief is already inside.")],
              [t("Link + MCP"),t("Connect your assistant locally and paste the draft link into chat. Anyone with the link can read the draft.")]].map(([name,description])=>
              <div key={name} className="rounded-lg bg-subtle p-3"><b>{name}</b><p className="mt-2">{description}</p></div>)}
          </div>
          <details className="min-w-0 rounded-lg border border-border p-3">
            <summary className="cursor-pointer font-medium">{t("Local MCP · test the connection")}</summary>
            <div className="mt-3"><McpSetup/></div>
          </details>
          <p className="text-muted-foreground">{t("Drafts stay in this browser. Hosted MCP and account sync are not available here.")}</p>
        </section>
        <div className="mt-2"><Button tone="quiet" onClick={()=>begin(true)}>{t("Try the connections example")}</Button></div>
      </section>
      <div className="max-h-44 overflow-y-auto overscroll-contain px-1">
      {saved.map(({ id, name, savedAt }) => (
        <div key={id} className="mt-3 flex flex-wrap items-center gap-3 border-b border-border py-3 text-sm">
          <p className="min-w-0 flex-1 basis-60"><strong className="block truncate font-medium">{name}</strong><span className="text-muted-foreground">{savedAt ? new Date(savedAt).toLocaleString(shown) : t("Your draft is kept only in this browser.")}</span></p>
          <Button onClick={() => { const draft = readDraft(id); if (draft) onBuild({ ...draft, draftId: id }); else setOpened(t("Could not open this draft.")); }}>{t("Continue your draft")}</Button>
          <Button onClick={() => { if (window.confirm(t("Delete draft") + " · " + name + "?")) { deleteDraft(id); setSaved(drafts()); } }}>{t("Delete draft")}</Button>
        </div>
      ))}
      </div>
      <form className="mt-8 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]" onSubmit={(event) => { event.preventDefault(); build(); }}>
        <div className="sticky top-0 z-20 grid items-end gap-3 rounded-xl border border-border bg-card p-3 shadow-sm sm:grid-cols-[1fr_auto] lg:col-span-2"><div id="project-name"><Field label={t("Name of the project")}>{(control) => <Input {...control} maxLength={100} value={name} onChange={(event) => setName(event.target.value)} />}</Field></div><div>{submit}</div></div><div className="flex min-w-0 flex-col gap-12">
          <fieldset>
            <legend className="mb-4 text-lg font-semibold">{t("Type of project")}</legend>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {Object.entries(CARDS).map(([id, { label, icon: Picture }]) => (
                <label key={id} className={cn("panel flex min-w-0 cursor-pointer flex-col gap-2 rounded-xl p-3 transition-shadow max-sm:grid max-sm:grid-cols-[6.5rem_minmax(0,1fr)] max-sm:grid-rows-[auto_1fr] max-sm:gap-x-3 max-sm:gap-y-1 hover:shadow-md has-focus-visible:ring-3 has-focus-visible:ring-primary/40", type === id ? "outline-2 outline-primary" : "hover:bg-subtle")}>
                  <input type="radio" name="type" value={id} checked={type === id} onChange={() => { setType(id); setPicked(undefined); }} className="sr-only" />
                  <div className="max-sm:row-span-2"><ProjectPicture kind={id} /></div>
                  <span className="mt-1 flex items-center gap-2 text-sm font-semibold">
                    <Picture aria-hidden className="size-5 shrink-0 text-primary" />
                    {t(label)}
                    <span aria-hidden className={cn("ml-auto size-4 shrink-0 rounded-full border", type === id ? "border-[5px] border-primary" : "border-input")} />
                  </span>
                  <span className="text-sm text-muted-foreground">{t(TYPES[id].purpose)}</span>
                </label>
              ))}
            </div>
          </fieldset>
          {type && (
            <>
              <Step title={t("Layout")}>
                <p className="-mt-2 text-sm text-muted-foreground">{t("Pick one to start from. Menu, footer and colors can be changed one by one later, with the page in front of you.")}</p>
                <DesignTiles design={design} site={TYPES[type].kind === "site"} hideLegend onChange={restyle} className="grid-cols-2 sm:grid-cols-3 xl:grid-cols-4" />
              </Step>
              <Step title={t("The basics")}>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label={t("Language of the project")}>{(control) => <Select {...control} value={speaks} onValueChange={(value) => setLanguage(value as Language)} options={Object.entries(LANGUAGE_NAMES).map(([value, label]) => ({ value, label }))} />}</Field>
                  <Field label={t("Currency")}>{(control) => <Select {...control} value={money} onValueChange={setCurrency} options={[...new Set([...CURRENCIES, money])].map((value) => ({ value, label: value }))} />}</Field>
                </div>
              </Step>
              <Step title={t("What it does")}>
                {TYPES[type].kind === "site" && <p className="-mt-2 text-sm text-muted-foreground">{t("The screens of the team go inside the site, in an area of their own.")}</p>}
                <ul className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
                  {modules(catalog).filter(({ only }) => TYPES[type].kind === "site" || only !== "site").map(({ id, purpose, needs, places: options }) => (
                    <li key={id} className="rounded-xl border border-border bg-card p-4 has-[[aria-checked=true]]:border-primary">
                      <Checkbox label={named(id)} description={t(purpose)} checked={chosen.includes(id)} onCheckedChange={(on) => setPicked(on === true ? [...chosen, id] : chosen.filter((other) => other !== id))} />
                      <p className="mt-1 ps-7.5 text-xs text-muted-foreground">{needs ? `${t("Needs")}: ${t(needs)}` : t("Works as it is")}</p>
                      {options && chosen.includes(id) && <div className="mt-2 ps-7.5"><PlaceField id={id} places={options} place={places[id]} onChange={(next) => setPlaces({ ...asked, [id]: next })} /></div>}
                    </li>
                  ))}
                </ul>
              </Step>
              {keeps && (
                <Step title={t("What it keeps")}>
                  <p className="-mt-2 text-sm text-muted-foreground">{t("Patients, properties, orders: whatever your project keeps. Without it, customers are used as a sample.")}</p>
                  {sources.map((source) => {
                    const label = source.csv ? source.filename : source.name || t("Records");
                    return (
                      <section key={source.key} aria-label={label} className="panel flex flex-col gap-4 rounded-lg p-4">
                        <div className="flex items-center justify-between gap-3"><h3 className="truncate font-medium">{label}</h3><Button size="sm" onClick={() => setSources((all) => all.filter(({ key }) => key !== source.key))} aria-label={t("Remove {name}", { name: label })}><TrashIcon aria-hidden /></Button></div>
                        {source.csv ? <CsvSummary source={source} onChange={change} /> : <Columns source={source} onChange={change} />}
                      </section>
                    );
                  })}
                  {sources.length < 6 && (
                    <>
                      <div><Button onClick={() => setSources((all) => [...all, { key: ++keys, name: "", rows: [newRow()] }])}><PlusIcon aria-hidden />{t("Write the columns")}</Button></div>
                      <FileUpload label={t("Read a CSV file")} accept={[".csv"]} maxMegabytes={5} onFile={addCsv} error={refused} />
                      <p className="text-xs text-muted-foreground">{t("The file stays in this browser.")}</p>
                    </>
                  )}
                </Step>
              )}
              <Step title={t("How it looks")}>
                <div><HarmonyPicker theme={design.theme} apply={theme => setDesign({ ...design, theme })} /></div>
                <details className="group rounded-lg border border-border bg-card px-3">
                  <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded-md text-sm font-medium focus-visible:outline-2 focus-visible:outline-primary [&::-webkit-details-marker]:hidden">
                    {t("Ready-made palettes")}
                    <span aria-hidden className="text-lg group-open:hidden">+</span>
                    <span aria-hidden className="hidden text-lg group-open:inline">−</span>
                  </summary>
                  <div className="pb-3">
                    <SchemeTiles hideLegend design={design} onChange={restyle} className="grid-cols-2 min-[380px]:grid-cols-3 sm:grid-cols-4" />
                  </div>
                </details>
                <div className="grid gap-4 sm:grid-cols-3"><ThemeFields theme={design.theme} onChange={(theme) => setDesign({ ...design, theme })} /></div>
                <div><DesignFile design={design} onApply={restyle} /></div>
              </Step>
            </>
          )}
        </div>
        <aside aria-label={t("Your project")} className="panel flex flex-col gap-5 rounded-lg p-5 lg:sticky lg:top-28">
          <h2 className="font-semibold">{name.trim() || t("Your project")}</h2>
          {made && made.error === undefined ? (
            <>
              <div><h3 className="mb-2 text-sm font-medium">{t("Screens")}</h3><ul className="flex flex-col gap-1 text-sm text-muted-foreground">{(Object.entries(made.spec.screens) as [string, { title: string }][]).map(([id, screen]) => <li key={id} className="rounded-md border border-border bg-background px-3 py-2 text-foreground">{screen.title}</li>)}</ul></div>
              {made.assumed.length > 0 && <div><h3 className="mb-2 text-sm font-medium">{t("Decided for you")}</h3><ul className="flex flex-col gap-3 text-sm">{made.assumed.map((one) => { const { what, why } = say(one); return <li key={one.code + one.what}>{what}<span className="block text-muted-foreground">{why}</span></li>; })}</ul></div>}
            </>
          ) : !tried && <p className="text-sm text-muted-foreground">{stop}</p>}

        </aside>
        {/* The way forward stays in reach while the choices are made. */}

      </form>
      <section className="mt-14 border-t border-border pt-8">
        <h2 className="text-lg font-semibold">{t("Other ways to begin")}</h2>
        <Suspense fallback={null}><BlogTemplates/></Suspense>
        <div className="mt-4 flex flex-wrap items-end gap-4">
          <input ref={file} type="file" accept=".json" hidden onChange={(event) => { void openSpec(event.target.files?.[0]); event.target.value = ""; }} />
          <Button onClick={() => file.current?.click()}>{t("Open a nowhere.json")}</Button>
          <Field label={t("See an example")} className="w-64">{(control) => <Select {...control} value="" placeholder="…" onValueChange={(id) => { const spec = KITS[id]; if (spec) onBuild({ text: written(spec), base: spec, example: true, assumed: [], data: {} }); }} options={Object.entries(KITS).map(([value, { name: label }]) => ({ value, label }))} />}</Field>
        </div>
        <p role="alert" className="mt-3 text-sm text-danger empty:hidden">{opened}</p>
      </section>
    </main>
  );
}
