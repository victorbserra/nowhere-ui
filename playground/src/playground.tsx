import { ArrowClockwiseIcon, ArrowCounterClockwiseIcon, ArrowLeftIcon, DownloadSimpleIcon } from "@phosphor-icons/react";
import { Tabs } from "radix-ui";
import { useEffect, useMemo, useReducer, useRef, useState, type ReactNode, type RefObject } from "react";
import { cn } from "@/lib/cn";
import { Alert } from "@/ui/alert/alert";
import { Badge } from "@/ui/badge/badge";
import { Button } from "@/ui/button/button";
import { CopyButton } from "@/ui/copy-button/copy-button";
import { notify, Toaster } from "@/ui/toast/toast";
import { Navigation } from "./navigation";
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
import { download, forPreview, packed, read, saveDraft, written, type Project } from "./project";
import { Start } from "./start";
import { LANGUAGE_NAMES, type Language } from "./words";

/** Turn it on in the release that goes to npm. */
const ON_NPM = false;
/** The site around this page, when there is one: `VITE_HOME={"name":"…","href":{"en":"…"}}` in the build. */
const HOME = import.meta.env.VITE_HOME ? (JSON.parse(import.meta.env.VITE_HOME) as { name: string; href: Partial<Record<Language, string>> & { en: string } }) : undefined;
const TABS = { sketch: "Sketch", preview: "Preview", missing: "What is missing", ai: "Your AI", code: "Code", spec: "nowhere.json" };

/** `go` is where to open the next version, once. */
function Preview({ spec, files, go, active }: { active: boolean; spec: Spec; files: Record<string, string>; go: RefObject<string | undefined> }) {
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
    <div className="flex size-full flex-col">
      {state === "failed" && <div className="p-4"><Alert tone="danger" title={t("The preview did not open")} action={<Button size="sm" onClick={() => { setState("opening"); setVisit(visit + 1); }}>{t("Try again")}</Button>} /></div>}
      <iframe key={visit} ref={frame} title={t("Preview")} src="preview.html" className="min-h-0 w-full flex-1 border-0" />
    </div>
  );
}

function Code({ files, chosen, setChosen }: { files: Record<string, string>; chosen: string; setChosen: (path: string) => void }) {
  const { t } = useWords();
  const paths = Object.keys(files).sort();
  const [search, filter] = useState("");
  const path = chosen in files ? chosen : paths.find((name) => name.startsWith("src/screens/")) ?? paths[0];
  return (
    <div className="flex h-full flex-col md:flex-row">
      <ul aria-label={t("Files")} className="max-h-40 shrink-0 overflow-auto border-b border-border p-2 md:max-h-none md:w-64 md:border-e md:border-b-0">
        <li className="sticky top-0 mb-2 bg-background"><input type="search" className="w-full rounded-md border border-border bg-card px-3 py-2 text-sm" aria-label={t("Find file")} placeholder={t("Find file")} value={search} onChange={e => filter(e.target.value)} /></li>
        {paths.filter(name => name.toLowerCase().includes(search.trim().toLowerCase())).map((name) => (
          <li key={name}><button type="button" aria-current={name === path || undefined} onClick={() => setChosen(name)} className={cn("w-full truncate rounded-sm px-2 py-1.5 text-start text-xs text-muted-foreground hover:bg-subtle", name === path && "bg-subtle font-medium text-foreground")}>{name}</button></li>
        ))}
      </ul>
      <section className="flex min-h-0 min-w-0 flex-1 flex-col">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2"><code className="break-all text-xs">{path}</code><CopyButton label={t("Copy file")} text={files[path]} /></div>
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
    <div className="mx-auto flex max-w-3xl flex-col gap-10 p-6">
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

function Snippet({ text, wrap }: { text: string; wrap?: boolean }) {
  const { t } = useWords();
  return <div className="panel flex items-start gap-3 rounded-lg p-3"><pre tabIndex={0} aria-label={text.slice(0, 40)} className={cn("min-w-0 flex-1 overflow-x-auto py-1.5 text-xs leading-relaxed", wrap && "whitespace-pre-wrap")}>{text}</pre><CopyButton text={text} label={t("Copy")} /></div>;
}

function YourAi({ save, spec, files, code }: { save: ReactNode; spec: Spec; files: Record<string, string>; code: (path: string) => void }) {
  const brief = useMemo(() => handoff(spec, files), [spec, files]);
  const { t } = useWords();
  const step = "flex flex-col gap-3";
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-10 p-6">
      <div><h2 className="text-xl font-semibold">{t("Continue with your AI")}</h2><p className="mt-2 text-muted-foreground">{t("The project is a start. Your AI takes it from here, with the parts already tested.")}</p></div>
      <section className={step}>
        <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold">{t("Brief for AI")}</h3><CopyButton text={brief} label={t("Copy brief")} /></div>
        <p className="text-sm text-muted-foreground">{t("Review the screen text and notes before sharing. CSV records are not copied.")}</p>
        <pre tabIndex={0} className="max-h-80 overflow-auto rounded-lg border border-border bg-card p-4 text-xs leading-relaxed whitespace-pre-wrap break-words">{brief}</pre>
      </section>
      <section className={step}>
        <h3 className="font-semibold">{t("Where to edit")}</h3>
        <p className="text-sm text-muted-foreground">{t("Edit the layout in nowhere.json. Keep custom code in src/parts or src/code. Regenerating can replace screen files.")}</p>
        <div className="divide-y divide-border">{editMap(spec, files).map(({label, path}) => <button key={path} className="flex w-full flex-wrap items-center gap-2 rounded px-2 py-2 text-start text-sm hover:bg-subtle" onClick={() => code(path)}><code className="flex-1 break-all text-primary">{path}</code>{label}<ArrowLeftIcon className="rotate-180" aria-hidden /></button>)}</div>
      </section>
      <section className={step}><h3 className="font-semibold">{t("Download project")}</h3><p className="text-sm text-muted-foreground">{t("The ZIP contains the code, your data files, AI-BRIEF.md and NEXT-STEPS.md.")}</p><div>{save}</div></section>
      {ON_NPM && <section className={step}>
        <h3 className="font-semibold">{t("2. Connect your AI")}</h3>
        <p className="text-sm font-medium">Claude Code</p><Snippet text="claude mcp add nowhere-ui -- npx -y nowhere-ui mcp" />
        <p className="text-sm font-medium">Codex</p><Snippet text="codex mcp add nowhere-ui -- npx -y nowhere-ui mcp" />
      </section>}
    </div>
  );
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

function Header({ children }: { children?: ReactNode }) {
  const { t, language, setLanguage } = useWords();
  return (
    <header className="border-b border-border bg-card">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2">
        <p className="me-auto font-semibold">Nowhere UI</p>
        <select aria-label={t("Language")} className="rounded-md border border-border bg-card px-2 py-2 text-sm" value={language} onChange={(e) => setLanguage(e.target.value as Language)}>
          {Object.entries(LANGUAGE_NAMES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        {HOME && <a href={HOME.href[language] ?? HOME.href.en} className="inline-flex h-10 items-center gap-2 rounded-md px-2 text-sm hover:bg-subtle"><ArrowLeftIcon aria-hidden className="size-4" />{t("Back to {name}", { name: HOME.name })}</a>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-border px-4 py-2">{children}</div>}
    </header>
  );
}

function Editor({ project, onLeave }: { project: Project; onLeave: () => void }) {
  const { t } = useWords();
  const [{ text, past, future }, turn] = useReducer(history, { text: project.text, past: [], future: [], at: 0 });
  const setText = (next: string) => turn({ do: "write", text: next, at: Date.now() });
  const [tab, setTab] = useState(project.sketch ? "sketch" : "preview");
  const [chosen, setChosen] = useState("");
  function code(path: string) { setChosen(path); setTab("code"); }
  const [wide, widen] = useState(false);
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
    if (project.example && text === project.text) return;
    const save = () => setKept(saveDraft({ ...project, text }));
    const timer = setTimeout(save, 450);
    window.addEventListener("pagehide", save);
    return () => { clearTimeout(timer); window.removeEventListener("pagehide", save); };
  }, [project, text]);
  function leave() {
    if (!(project.example && text === project.text) && !saveDraft({ ...project, text }) && !window.confirm(t("Draft not saved. Leave anyway?"))) return;
    onLeave();
  }
  // What is missing has its own tab, in the language of the person.
  const warnings = result.warnings.filter((warning) => !warning.startsWith("site.url"));
  const save = <Button tone="primary" disabled={broken} onClick={() => { download(packed(spec, result.files, project.assumed)); notify(t("Project ZIP ready")); }}><DownloadSimpleIcon aria-hidden />{t("Download project")}</Button>;
  return (
    <Tabs.Root value={tab} onValueChange={visit} className="flex min-h-dvh flex-col lg:h-dvh">
      <Toaster />
      <Header>
        <Tabs.List aria-label={t("Result")} className="flex max-w-full gap-1 overflow-x-auto">
          {Object.entries(TABS).map(([id, label]) => <Tabs.Trigger key={id} value={id} className="flex shrink-0 items-center gap-2 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-subtle data-[state=active]:bg-subtle data-[state=active]:font-medium data-[state=active]:text-foreground">{t(label)}{id === "missing" && lacks.length > 0 && <Badge>{lacks.length}</Badge>}</Tabs.Trigger>)}
        </Tabs.List>
        <div className="flex flex-wrap gap-2 lg:ms-auto">
          {tab === "preview" && options && <><Navigation spec={options} change={pick} /><Button onClick={() => widen(!wide)}>{t(wide ? "Show controls" : "Wide preview")}</Button></>}
          <Button size="icon" tone="quiet" aria-label={t("Undo")} title={t("Undo")} disabled={!past.length} onClick={() => turn({ do: "undo" })}><ArrowCounterClockwiseIcon aria-hidden /></Button>
          <Button size="icon" tone="quiet" aria-label={t("Redo")} title={t("Redo")} disabled={!future.length} onClick={() => turn({ do: "redo" })}><ArrowClockwiseIcon aria-hidden /></Button>
          <Button onClick={leave}>{t(project.sketch ? "Projects" : "Start over")}</Button>
          {save}
        </div>
      </Header>
      {kept === false && <p role="alert" className="px-4 py-2 text-danger">{t("Draft not saved. Download a copy before leaving.")}</p>}
      {tab === "preview" && options && <DesignBar spec={options} onChange={pick} />}
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {(tab !== "sketch" && tab !== "ai" && tab !== "code" && !(tab === "preview" && wide) || broken) && <aside aria-label={t("Options")} className="relative shrink-0 border-b border-border bg-card p-4 lg:w-80 lg:overflow-y-auto lg:border-e lg:border-b-0">
          {broken && <div className="mb-4"><Alert tone="danger" title={options ? [...new Set(current.problems.map(({ message }) => message))].slice(0, 3).join(". ") : t("Fix nowhere.json to use the options")} action={<Button size="sm" onClick={() => setText(written(spec))}>{t("Undo changes")}</Button>} /></div>}
          {options && <Controls spec={options} base={project.base} onChange={pick} onShow={(address) => { go.current = address; }} />}
          <div className="mt-6 flex flex-col items-start gap-2 border-t border-border pt-4 text-xs text-muted-foreground">
            <p role="status">{t("{files} files, {packages} packages", { files: Object.keys(result.files).length, packages: Object.values(result.packages).filter(({ dev }) => !dev).length })}</p>
            {kept && <><p>{t("Your draft is kept only in this browser.")}</p></>}
          </div>
        </aside>}
        <main className="order-first flex min-h-[70dvh] min-w-0 flex-1 flex-col lg:order-none lg:min-h-0">
          {warnings.length > 0 && <details className="max-h-40 shrink-0 overflow-y-auto border-b border-border px-4 py-2 text-sm">
            <summary className="cursor-pointer font-medium">{t("Design checks")} · {warnings.length}</summary>
            {warnings.map((warning) => <div key={warning} className="py-1"><Alert tone="warning" title={warning} /></div>)}
          </details>}
          {tab === "preview" && shown.invented && <p className="border-b border-border px-4 py-2 text-xs text-muted-foreground">{t("The records in the preview are invented. Your project starts empty.")}</p>}
          <Tabs.Content value="sketch" forceMount className="min-h-0 flex-1 data-[state=inactive]:hidden">
            {!broken && visited && <Canvas code={code} active={tab === "sketch"} spec={spec} change={(next, typing) => turn({ do: "write", text: written(next), at: typing ? Date.now() : 0 })} show={address => { go.current = address; visit("preview"); }} ai={() => setTab("ai")} />}
          </Tabs.Content>
          <Tabs.Content value="preview" forceMount className="relative min-h-0 flex-1 data-[state=inactive]:hidden"><div className="absolute inset-0">{seen && <Preview spec={spec} files={shown.files} go={go} active={tab === "preview"} />}</div></Tabs.Content>
          <Tabs.Content value="missing" className="min-h-0 flex-1 overflow-auto"><MissingList spec={spec} project={project} items={lacks} onChange={pick} /></Tabs.Content>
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

export function Playground() {
  const [project, setProject] = useState<Project>();
  if (project) return <Editor project={project} onLeave={() => { setProject(undefined); window.scrollTo(0, 0); }} />;
  return <><Header /><Start onBuild={(next) => { setProject({ ...next, draftId: next.draftId ?? crypto.randomUUID() }); window.scrollTo(0, 0); }} /></>;
}
