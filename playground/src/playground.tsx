import { McpSetup, Snippet } from "./mcp-setup";
import {AccountPreview,openPrivate,privateUI} from "./account-preview";
import {Discovery} from "./discovery";
import { Tracking } from "./tracking";
import { ArrowClockwiseIcon, ArrowCounterClockwiseIcon, ArrowLeftIcon, BracketsCurlyIcon, CodeIcon, EyeIcon, ListChecksIcon, PencilRulerIcon, SidebarSimpleIcon, SlidersHorizontalIcon, SparkleIcon } from "@phosphor-icons/react";
import { Tabs } from "radix-ui";
import { useEffect, useMemo, useReducer, useRef, useState, type ReactNode, type RefObject } from "react";
import { cn } from "@/lib/cn";
import { Alert } from "@/ui/alert/alert";
import { Badge } from "@/ui/badge/badge";
import { Button } from "@/ui/button/button";
import { CopyButton } from "@/ui/copy-button/copy-button";
import { ApplicationExport } from "./application-export";
import { Sheet } from "@/ui/sheet/sheet";
import { Toaster } from "@/ui/toast/toast";
import { Canvas } from "./canvas";
import { editMap, handoff } from "./sketch";
import type { Composition } from "../../composer/compose.mjs";
import { edit } from "../../composer/edit.mjs";
import { addModule, missing, type Missing } from "../../composer/modules.mjs";
import { catalog, type Spec } from "./catalog";
import { Controls } from "./controls";
import { DesignBar } from "./design";
import { useWords } from "./i18n";
import type { PreviewMessage } from "./preview";
import { forPreview, read, saveDraft, written, type Project } from "./project";
import { Start } from "./start";
import { useWide } from "./use-wide";
import { LANGUAGE_NAMES, type Language } from "./words";


/** The site around this page, when there is one: `VITE_HOME={"name":"…","href":{"en":"…"}}` in the build. */
const HOME = import.meta.env.VITE_HOME ? (JSON.parse(import.meta.env.VITE_HOME) as { name: string; href: Partial<Record<Language, string>> & { en: string } }) : undefined;
const TABS = { sketch: "Sketch", preview: "Preview", missing: "What is missing", ai: "Your AI", tracking: "Tracking", discovery: "Agent access", code: "Code", spec: "nowhere.json" };
const ICONS = { sketch: PencilRulerIcon, preview: EyeIcon, missing: ListChecksIcon, ai: SparkleIcon, tracking: SlidersHorizontalIcon, discovery: BracketsCurlyIcon, code: CodeIcon, spec: BracketsCurlyIcon };
const WIDTHS = { Fit: undefined, Tablet: 768, Mobile: 390 };

/** `go` is where to open the next version, once. */
function Preview({ spec, files, go, active, width }: { active: boolean; width?: number; spec: Spec; files: Record<string, string>; go: RefObject<string | undefined> }) {
  const { t } = useWords();
  const frame = useRef<HTMLIFrameElement>(null);
  const [visit, setVisit] = useState(0);
  const [state, setState] = useState<"opening" | "ready" | "failed">("opening");
  useEffect(() => {
    const listen = ({ source, data }: MessageEvent) => {
      if (source !== frame.current?.contentWindow) return;
      if (data === "preview-ready" || data === "preview-shown") setState("ready");
      if (data === "preview-failed") setState("failed");
    };
    window.addEventListener("message", listen);
    return () => window.removeEventListener("message", listen);
  }, []);
  useEffect(() => {
    if (state !== "opening") return;
    // A page that never loaded says nothing.
    const timer = setTimeout(() => setState("failed"), 20_000);
    return () => clearTimeout(timer);
  }, [state, visit]);
  const opened = state !== "opening";
  useEffect(() => {
    if (!opened || !active) return;
    const { mode = "system", density = "comfortable", look = "soft" } = spec.theme ?? {};
    const message: PreviewMessage = { files, open: go.current, attributes: { lang: spec.format?.locale ?? "en-US", "data-theme": mode === "system" ? "" : mode, "data-density": density === "compact" ? density : "", "data-look": look === "soft" ? "" : look } };
    frame.current?.contentWindow?.postMessage(message, window.location.origin);
    go.current = undefined;
  }, [active, opened, visit, files, spec, go]);
  return (
    <div className={cn("flex size-full flex-col", width && "bg-subtle")}>
      {state === "failed" && <div className="p-4"><Alert tone="danger" title={t("The preview did not open")} action={<Button size="sm" onClick={() => { setState("opening"); setVisit(visit + 1); }}>{t("Try again")}</Button>} /></div>}
      <iframe key={visit} ref={frame} title={t("Preview")} src="preview.html" style={{ maxWidth: width }} className={cn("mx-auto min-h-0 w-full flex-1", width && "border-x border-border")} />
    </div>
  );
}

function Code({ files, chosen, setChosen }: { files: Record<string, string>; chosen: string; setChosen: (path: string) => void }) {
  const { t } = useWords();
  const paths = Object.keys(files).sort();
  const [search, filter] = useState("");
  const wide = useWide("tablet");
  const path = chosen in files ? chosen : paths.find((name) => name.startsWith("src/screens/")) ?? paths[0];
  return (
    <div className="flex h-full flex-col md:flex-row">
      {!wide && <div className="surface shrink-0 border-b border-border bg-card p-3"><div className="flex items-center gap-2"><select aria-label={t("Files")} value={path} onChange={(event) => setChosen(event.target.value)} className="min-w-0 flex-1 rounded-md border border-input bg-card px-3">{paths.map((name) => <option key={name}>{name}</option>)}</select><CopyButton label={t("Copy file")} text={files[path]} /></div></div>}
      {wide && <ul aria-label={t("Files")} className="w-64 shrink-0 overflow-auto border-e border-border px-2 pb-2">
        <li className="sticky top-0 mb-1 bg-background py-2"><input type="search" className="w-full rounded-md border border-input bg-card px-3 py-2 text-sm" aria-label={t("Find file")} placeholder={t("Find file")} value={search} onChange={e => filter(e.target.value)} /></li>
        {paths.filter(name => name.toLowerCase().includes(search.trim().toLowerCase())).map((name) => (
          <li key={name}><button type="button" aria-current={name === path || undefined} onClick={() => setChosen(name)} className={cn("w-full truncate rounded-sm px-2 py-1.5 text-start text-xs text-muted-foreground hover:bg-subtle", name === path && "bg-primary/12 font-medium text-foreground")}>{name}</button></li>
        ))}
      </ul>}
      <section className="flex min-h-0 min-w-0 flex-1 flex-col">
        {wide && <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2"><code className="break-all text-xs">{path}</code><CopyButton label={t("Copy file")} text={files[path]} /></div>}
        <pre key={path} tabIndex={0} aria-label={path} className="min-h-0 flex-1 overflow-auto p-4 text-xs leading-relaxed"><code>{files[path]}</code></pre>
      </section>
    </div>
  );
}

const WEIGHTS = { blocks: { title: "Does not work without this", tone: "danger" }, soon: { title: "Somebody will miss this", tone: "warning" }, idea: { title: "Ideas", tone: "neutral" } } as const;
function MissingList({ spec, project, items, onChange }: { spec: Spec; project: Project; items: Missing[]; onChange: (spec: Spec) => void }) {
  const { t, name, say } = useWords();
  const solve = ({ module, data, change }: NonNullable<Missing["fix"]>) => onChange(module ? addModule(spec, module, catalog, data ? { data } : {}).spec : edit(spec, [change!]));
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8 px-4 py-6 sm:gap-10 sm:px-6">
      {!items.length && <p className="text-muted-foreground">{t("Nothing is missing.")}</p>}
      {Object.entries(WEIGHTS).filter(([weight]) => items.some((one) => one.weight === weight)).map(([weight, { title, tone }]) => (
        <section key={weight} aria-label={t(title)}>
          <h2 className="mb-4 flex items-center gap-3 font-semibold">{t(title)}<Badge tone={tone}>{items.filter((one) => one.weight === weight).length}</Badge></h2>
          <ul className="panel divide-y divide-border rounded-lg">
            {items.filter((one) => one.weight === weight).map((item) => {
              const { what, why } = say(item);
              return (
                <li key={item.code + item.where + item.what} className="flex flex-wrap items-start justify-between gap-3 p-4 text-sm">
                  <div className="min-w-0 flex-1 basis-64"><p className="font-medium">{what}</p><p className="mt-1 text-muted-foreground">{why}</p><p className="mt-2 text-xs text-muted-foreground">{t(item.who === "owner" ? "Only you know this" : "Your AI can do this")}</p></div>
                  {item.fix && <Button size="sm" onClick={() => solve(item.fix!)}>{item.fix.module ? t("Add {name}", { name: name(item.fix.module) }) : t("Fix")}</Button>}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {project.assumed.length > 0 && (
        <section aria-label={t("Decided for you")}>
          <h2 className="font-semibold">{t("Decided for you")}</h2>
          <p className="mt-1 mb-4 text-sm text-muted-foreground">{t("Nobody chose these. Confirm them before going far.")}</p>
          <ul className="panel divide-y divide-border rounded-lg">{project.assumed.map((one) => { const { what, why } = say(one); return <li key={one.code + one.what} className="p-4 text-sm"><p className="font-medium">{what}</p><p className="mt-1 text-muted-foreground">{why}</p></li>; })}</ul>
        </section>
      )}
    </div>
  );
}

function YourAi({ save, spec, files, code }: { save: ReactNode; spec: Spec; files: Record<string, string>; code: (path: string) => void }) {
  const brief = useMemo(() => handoff(spec, files), [spec, files]);
  const { t } = useWords();
  const [mode, choose] = useState("zip");
  const link = useMemo(() => {
    const bytes = new TextEncoder().encode(JSON.stringify(spec));
    if (bytes.length > 24559) return "";
    return "nowhere-ui://draft/v1/" + btoa(Array.from(bytes, b => String.fromCharCode(b)).join("")).replaceAll("+","-").replaceAll("/","_").replace(/=+$/, "");
  }, [spec]);
  const step = "flex flex-col gap-4 rounded-xl border border-border bg-card p-5";
  return <div className="mx-auto flex max-w-3xl flex-col gap-5 px-4 py-7 sm:px-6">
    <h2 className="text-xl font-semibold">{t("How do you want to continue?")}</h2>
    <div className="flex flex-wrap gap-2">{[["zip",t("Project ZIP")],["mcp",t("Link + MCP")],["chat",t("Chat only")]].map(([id,label]) =>
      <button key={id} type="button" aria-pressed={mode===id} className="min-h-11 flex-1 whitespace-nowrap rounded-lg border border-border px-3 text-sm font-medium aria-pressed:bg-primary aria-pressed:text-primary-foreground" onClick={()=>choose(id)}>{label}</button>)}</div>
    {mode==="zip" && <section className={step}>
      <p>{t("Download once. Extract the ZIP and open the folder in Codex or Claude Code. The brief is already inside.")}</p>
      <div>{save}</div>
      <h3 className="font-semibold">{t("Paste this in your assistant")}</h3>
      <Snippet wrap text={t("Read AI-BRIEF.md and NEXT-STEPS.md. Review the project and propose the first change before editing.")}/>
    </section>}
    {mode==="mcp" && <section className={step}>
      <h3 className="font-semibold">{t("Connect your assistant")}</h3>
      <McpSetup/>
      <p>{t("Requires read_draft_link in your MCP client. If unavailable, use the ZIP.")}</p>
      {link ? <><h3 className="font-semibold">{t("Paste this in your assistant")}</h3>
        <p className="text-sm">{t("Anyone with this MCP link can read the layout, text and notes. No CSV files. It is a snapshot, not a browser URL.")}</p>
        <div><CopyButton label={t("Copy request with link")} text={t("Use read_draft_link to review this draft and suggest improvements.")+"\n"+link}/></div>
      </> : <p>{t("This draft is too large for a link. Download the ZIP.")}</p>}
    </section>}
    {mode==="chat" && <section className={step}>
      <p>{t("Paste the brief into a chat for feedback. To edit the actual code, attach the project too.")}</p>
      <div><CopyButton text={brief} label={t("Copy brief")}/></div>
      <p className="text-sm text-muted-foreground">{t("Review the screen text and notes before sharing. CSV records are not copied.")}</p>
      <pre tabIndex={0} className="max-h-80 overflow-auto rounded-lg border border-border p-4 text-xs whitespace-pre-wrap break-words">{brief}</pre>
    </section>}
    {privateUI?<AccountPreview spec={spec}/>:<p className="text-sm text-muted-foreground">{t("Saved locally in this browser. Account sync is unavailable.")}</p>}
    <details><summary className="cursor-pointer font-semibold">{t("Where to edit")}</summary>
      {editMap(spec, files).map(({label,path})=><button key={path} className="flex w-full flex-wrap gap-2 px-2 py-3 text-start text-sm hover:bg-subtle" onClick={()=>code(path)}><code className="flex-1 break-all text-primary">{path}</code>{label}<ArrowLeftIcon className="rotate-180" aria-hidden /></button>)}
    </details>
  </div>;
}

interface History { text: string; past: string[]; future: string[]; at: number }
type Step = { do: "write"; text: string; at: number } | { do: "undo" | "redo" };
/** Changes made one right after the other, such as typing or dragging a color, are undone together. */
export function history(state: History, step: Step): History {
  if (step.do === "write") return step.text === state.text ? state : { text: step.text, past: step.at !== 0 && state.at !== 0 && step.at - state.at < 700 && state.past.length ? state.past : [...state.past.slice(-99), state.text], future: [], at: step.at };
  const [from, to] = step.do === "undo" ? (["past", "future"] as const) : (["future", "past"] as const);
  const text = state[from].at(-1);
  return text === undefined ? state : ({ text, [from]: state[from].slice(0, -1), [to]: [...state[to], state.text], at: 0 } as unknown as History);
}

/** In the editor, `children` are its tabs and actions. A phone has no room for the language there: it is chosen on the first screen. */
function Header({ children }: { children?: ReactNode }) {
  const { t, language, setLanguage } = useWords();
  const back = HOME && t("Back to {name}", { name: HOME.name });
  const inside = Boolean(children);
  return (
    <header className="surface shrink-0 border-b border-border bg-card">
      <div className={cn("flex items-center gap-x-3 gap-y-2 px-4 py-2", inside && "flex-wrap xl:flex-nowrap")}>
        <p className={cn("font-semibold whitespace-nowrap", inside ? "max-md:hidden" : "me-auto")}>Nowhere UI</p>
        {children}
        <select aria-label={t("Language")} className={cn("h-10 rounded-md border border-input bg-card px-2 text-sm hover:bg-subtle", inside && "max-md:hidden")} value={language} onChange={(e) => setLanguage(e.target.value as Language)}>
          {Object.entries(LANGUAGE_NAMES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        {HOME && <Button asChild className={cn("max-sm:size-11 max-sm:px-0", inside && "max-md:hidden md:size-10 md:px-0")}><a href={HOME.href[language] ?? HOME.href.en} aria-label={back} title={back}><ArrowLeftIcon aria-hidden /><span className={inside ? "hidden" : "max-sm:hidden"}>{back}</span></a></Button>}
      </div>
    </header>
  );
}

function Editor({ project, onLeave }: { project: Project; onLeave: () => void }) {
  const { t } = useWords();
  const [{ text, past, future }, turn] = useReducer(history, { text: project.text, past: [], future: [], at: 0 });
  const setText = (next: string) => turn({ do: "write", text: next, at: Date.now() });
  const [tracking,setTracking] = useState(project.tracking ?? {});
  const [tab, setTab] = useState(project.sketch ? "sketch" : "preview");
  const [chosen, setChosen] = useState("");
  function code(path: string) { setChosen(path); setTab("code"); }
  const desktop = useWide("desktop");
  const [full, setFull] = useState(false);
  const [size, setSize] = useState<keyof typeof WIDTHS>("Fit");
  const [visited, setVisited] = useState(Boolean(project.sketch));
  const [seen, setSeen] = useState(!project.sketch);
  function visit(next: string) {
    if (next === "preview") setSeen(true);
    if (next === "sketch") setVisited(true);
    setTab(next);
  }
  const go = useRef<string>(undefined);
  const current = useMemo(() => read(text, project), [text, project]);
  // The last version that worked stays on screen while the text is being fixed.
  const [good, setGood] = useState(() => (current.result ? current : read(written(project.base), project)) as { spec: Spec; result: Composition });
  if (current.result && current.spec && current.result !== good.result) setGood({ spec: current.spec, result: current.result });
  const { spec, result } = good;
  const lacks = useMemo(() => missing(spec, catalog), [spec]);
  const shown = useMemo(() => (project.example ? { files: result.files, invented: false } : forPreview(spec, result.files)), [project.example, spec, result]);
  const broken = current.problems.length > 0;
  // What the options wrote always has a shape they can read, even when it has a problem, like a link to a page that was turned off.
  const [picked, setPicked] = useState<{ text: string; spec: Spec }>();
  const pick = (next: Spec) => { setPicked({ text: written(next), spec: next }); setText(written(next)); };
  const options = broken ? (picked?.text === text ? picked.spec : undefined) : spec;

  const [kept, setKept] = useState<boolean>();
  useEffect(() => {
    if (project.example && text === project.text && !Object.keys(tracking).length) return;
    const save = () => setKept(saveDraft({ ...project, text, tracking }));
    const timer = setTimeout(save, 450);
    window.addEventListener("pagehide", save);
    return () => { clearTimeout(timer); window.removeEventListener("pagehide", save); };
  }, [project, text, tracking]);
  function leave() {
    if (!(project.example && text === project.text && !Object.keys(tracking).length) && !saveDraft({ ...project, text, tracking }) && !window.confirm(t("Draft not saved. Leave anyway?"))) return;
    onLeave();
  }
  // What is missing has its own tab, in the language of the person.
  const warnings = result.warnings.filter((warning) => !warning.startsWith("site.url"));
  const save = <ApplicationExport disabled={broken} project={{...project,tracking}} spec={spec} files={result.files} />;
  const problems = broken && <Alert tone="danger" title={options ? [...new Set(current.problems.map(({ message }) => message))].slice(0, 3).join(". ") : t("Fix nowhere.json to use the options")}><Button size="sm" className="mt-2" onClick={() => setText(written(spec))}>{t("Undo changes")}</Button></Alert>;
  const controls = <>
    {options && <Controls spec={options} base={project.base} onChange={pick} onShow={(address) => { go.current = address; }} />}
    <div className="mt-6 flex flex-col items-start gap-2 border-t border-border pt-4 text-xs text-muted-foreground">
      <p role="status">{t("{files} files, {packages} packages", { files: Object.keys(result.files).length, packages: Object.values(result.packages).filter(({ dev }) => !dev).length })}</p>
      {kept && <p>{t("Your draft is kept only in this browser.")}</p>}
    </div>
  </>;
  const aside = desktop && (broken || tab === "missing" || tab === "spec" || (tab === "preview" && !full));
  const leaving = t(project.sketch ? "Projects" : "Start over");
  return (
    <Tabs.Root value={tab} onValueChange={visit} className="flex h-dvh flex-col pb-[calc(3.75rem+env(safe-area-inset-bottom,0px))] md:pb-0">
      <Toaster />
      <Header>
        {/* A phone has the tabs under the thumb, all in sight. */}
        <Tabs.List aria-label={t("Result")} className="surface max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-30 max-md:grid max-md:grid-cols-8 max-md:border-t max-md:border-border max-md:bg-card max-md:px-1 max-md:pt-1 max-md:pb-[calc(0.25rem+env(safe-area-inset-bottom,0px))] md:flex md:gap-1 md:max-xl:order-last md:max-xl:w-full xl:min-w-0 xl:overflow-x-auto">
          {(Object.keys(TABS) as (keyof typeof TABS)[]).map((id) => {
            const Picture = ICONS[id];
            return (
              <Tabs.Trigger key={id} value={id} aria-label={id === "spec" ? TABS.spec : undefined} className="relative flex min-w-0 items-center justify-center rounded-md text-muted-foreground hover:bg-subtle hover:text-foreground data-[state=active]:bg-primary/12 data-[state=active]:font-semibold data-[state=active]:text-foreground max-md:h-13 max-md:flex-col max-md:gap-1 max-md:text-[0.6875rem] max-md:leading-none md:h-10 md:shrink-0 md:gap-2 md:px-3 md:text-sm">
                <Picture aria-hidden className={cn("size-5 shrink-0 md:size-4 xl:max-[90rem]:hidden", tab === id && "text-primary")} />
                <span className="max-w-full truncate">{id === "spec" ? <><span className="md:hidden">JSON</span><span className="max-md:hidden">{TABS.spec}</span></> : t(TABS[id])}</span>
                {id === "missing" && lacks.length > 0 && <Badge className="max-md:absolute max-md:top-0.5 max-md:left-1/2 max-md:ms-1.5 max-md:px-1.5 max-md:py-0 max-md:text-[0.625rem]">{lacks.length}</Badge>}
              </Tabs.Trigger>
            );
          })}
        </Tabs.List>
        <div className="flex items-center gap-2 max-md:w-full md:ms-auto md:shrink-0">
          <Button onClick={leave} aria-label={leaving} title={leaving} className="max-md:w-11 max-md:px-0"><ArrowLeftIcon aria-hidden className="md:hidden" /><span className="max-md:hidden">{leaving}</span></Button>
          <Button size="icon" className="max-md:ms-auto" aria-label={t("Undo")} title={t("Undo")} disabled={!past.length} onClick={() => turn({ do: "undo" })}><ArrowCounterClockwiseIcon aria-hidden /></Button>
          <Button size="icon" aria-label={t("Redo")} title={t("Redo")} disabled={!future.length} onClick={() => turn({ do: "redo" })}><ArrowClockwiseIcon aria-hidden /></Button>
          {save}
        </div>
      </Header>
      {kept === false && <p role="alert" className="px-4 py-2 text-danger">{t("Draft not saved. Download a copy before leaving.")}</p>}
      {tab === "preview" && options && (
        <DesignBar spec={options} onChange={pick}
          before={desktop ? <Button size="sm" aria-pressed={!full} onClick={() => setFull(!full)}><SidebarSimpleIcon aria-hidden />{t(full ? "Show controls" : "Wide preview")}</Button>
            : <Sheet title={t("Options")} trigger={<Button size="sm"><SlidersHorizontalIcon aria-hidden />{t("Options")}</Button>}><div className="surface"><div>{controls}</div></div></Sheet>}
          after={<div role="group" aria-label={t("Preview")} className="surface ms-auto flex gap-1 rounded-md border border-border p-0.5 max-md:hidden">{(Object.keys(WIDTHS) as (keyof typeof WIDTHS)[]).map((one) => <button key={one} type="button" aria-pressed={size === one} onClick={() => setSize(one)} className="rounded-sm px-3 py-1 text-xs text-muted-foreground hover:bg-subtle hover:text-foreground aria-pressed:bg-primary aria-pressed:font-medium aria-pressed:text-primary-foreground">{t(one)}</button>)}</div>} />
      )}
      <div className="flex min-h-0 flex-1">
        {aside && <aside aria-label={t("Options")} className="surface relative w-80 shrink-0 overflow-y-auto border-e border-border bg-card p-4">
          {problems && <div className="mb-4">{problems}</div>}
          <div>{controls}</div>
        </aside>}
        <main className="flex min-h-0 min-w-0 flex-1 flex-col">
          {!desktop && problems && <div className="shrink-0 border-b border-border p-3">{problems}</div>}
          {warnings.length > 0 && <details className="max-h-40 shrink-0 overflow-y-auto border-b border-border px-4 py-2 text-sm">
            <summary className="cursor-pointer font-medium">{t("Design checks")} · {warnings.length}</summary>
            {warnings.map((warning) => <div key={warning} className="py-1"><Alert tone="warning" title={warning} /></div>)}
          </details>}
          {tab === "preview" && shown.invented && <p className="border-b border-border px-4 py-2 text-xs text-muted-foreground">{t("The records in the preview are invented. Your project starts empty.")}</p>}
          <Tabs.Content value="sketch" forceMount className="min-h-0 flex-1 data-[state=inactive]:hidden">
            {!broken && visited && <Canvas code={code} active={tab === "sketch"} spec={spec} change={(next, typing) => turn({ do: "write", text: written(next), at: typing ? Date.now() : 0 })} show={address => { go.current = address; visit("preview"); }} ai={() => setTab("ai")} />}
          </Tabs.Content>
          <Tabs.Content value="preview" forceMount className="relative min-h-0 flex-1 data-[state=inactive]:hidden"><div className="absolute inset-0">{seen && <Preview spec={spec} files={shown.files} go={go} active={tab === "preview"} width={WIDTHS[size]} />}</div></Tabs.Content>
          <Tabs.Content value="missing" className="min-h-0 flex-1 overflow-auto"><MissingList spec={spec} project={project} items={lacks} onChange={pick} /></Tabs.Content>
          <Tabs.Content value="discovery" className="min-h-0 flex-1 overflow-auto">{!broken && <Discovery key={JSON.stringify((spec as {site?:unknown}).site)} spec={spec} change={pick}/>}</Tabs.Content>
          <Tabs.Content value="tracking" className="min-h-0 flex-1 overflow-auto"><Tracking spec={spec} plan={tracking} change={setTracking}/></Tabs.Content>
          <Tabs.Content value="ai" className="min-h-0 flex-1 overflow-auto">{!broken && <YourAi files={result.files} code={code} save={save} spec={spec} />}</Tabs.Content>
          <Tabs.Content value="code" className="min-h-0 flex-1"><Code files={result.files} chosen={chosen} setChosen={setChosen} /></Tabs.Content>
          <Tabs.Content value="spec" className="flex min-h-0 flex-1 flex-col">
            {broken && (
              <ul role="alert" className="max-h-48 shrink-0 space-y-2 overflow-auto border-b border-border p-4 text-sm">
                {current.problems.map(({ path, message, fix }) => <li key={path + message}><code className="text-xs text-muted-foreground">{path}</code><p className="text-danger">{message}</p>{fix && <p>{fix}</p>}</li>)}
              </ul>
            )}
            <div className="flex justify-end border-b border-border p-2"><CopyButton text={text} label={t("Copy")} /></div>
            <textarea aria-label="nowhere.json" spellCheck={false} value={text} onChange={(event) => setText(event.target.value)} className="min-h-0 flex-1 resize-none bg-card p-4 font-mono text-xs leading-relaxed" />
          </Tabs.Content>
        </main>
      </div>
    </Tabs.Root>
  );
}

function PrivatePage({id}:{id:string}) {
 const go=useRef<string>(undefined);
 const {t}=useWords();
 const [state,setState]=useState<Awaited<ReturnType<typeof openPrivate>>|null>();
 useEffect(()=>{let live=true;openPrivate(id).then(data=>{if(live)setState(data)},()=>{if(live)setState(null)});return()=>{live=false}},[id]);
 return <div className="flex h-dvh flex-col"><Header/><div className="min-h-0 flex-1">{state?<Preview {...state} active go={go}/>:<p role="status" className="p-6">{state===null?t("The preview did not open"):t("Private preview")}</p>}</div></div>;
}
export function Playground() {
  const [project, setProject] = useState<Project>();
  const snapshot=privateUI&&/^#private=([0-9a-f]{32})$/.exec(location.hash);
  if(snapshot)return <PrivatePage id={snapshot[1]}/>;
  if (project) return <Editor project={project} onLeave={() => { setProject(undefined); window.scrollTo(0, 0); }} />;
  return <><Header /><Start onBuild={(next) => { setProject({ ...next, draftId: next.draftId ?? crypto.randomUUID() }); window.scrollTo(0, 0); }} /></>;
}
