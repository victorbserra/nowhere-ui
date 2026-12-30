import { ArrowClockwiseIcon, ArrowCounterClockwiseIcon, ArrowLeftIcon, DownloadSimpleIcon } from "@phosphor-icons/react";
import { Tabs } from "radix-ui";
import { useEffect, useMemo, useReducer, useRef, useState, type ReactNode, type RefObject } from "react";
import { cn } from "@/lib/cn";
import { Alert } from "@/ui/alert/alert";
import { Badge } from "@/ui/badge/badge";
import { Button } from "@/ui/button/button";
import { CopyButton } from "@/ui/copy-button/copy-button";
import { ToggleGroup } from "@/ui/toggle-group/toggle-group";
import type { Composition } from "../../composer/compose.mjs";
import { edit } from "../../composer/edit.mjs";
import { addModule, missing, type Missing } from "../../composer/modules.mjs";
import { catalog, type Spec } from "./catalog";
import { Controls } from "./controls";
import { DesignBar } from "./design";
import { useWords } from "./i18n";
import type { PreviewMessage } from "./preview";
import { deleteDraft, download, forPreview, packed, read, saveDraft, written, type Project } from "./project";
import { Start } from "./start";
import { LANGUAGE_NAMES, type Language } from "./words";

/** Turn it on in the release that goes to npm. */
const ON_NPM = false;
/** The site around this page, when there is one: `VITE_HOME={"name":"…","href":{"en":"…"}}` in the build. */
const HOME = import.meta.env.VITE_HOME ? (JSON.parse(import.meta.env.VITE_HOME) as { name: string; href: Partial<Record<Language, string>> & { en: string } }) : undefined;
const TABS = { preview: "Preview", missing: "What is missing", ai: "Your AI", code: "Code", spec: "nowhere.json" };

/** `go` is where to open the next version, once. */
function Preview({ spec, files, go }: { spec: Spec; files: Record<string, string>; go: RefObject<string | undefined> }) {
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
    if (!opened) return;
    const { mode = "system", density = "comfortable", look = "soft" } = spec.theme ?? {};
    const message: PreviewMessage = { files, open: go.current, attributes: { lang: spec.format?.locale ?? "en-US", "data-theme": mode === "system" ? "" : mode, "data-density": density === "compact" ? density : "", "data-look": look === "soft" ? "" : look } };
    frame.current?.contentWindow?.postMessage(message, window.location.origin);
    go.current = undefined;
  }, [opened, visit, files, spec, go]);
  return (
    <div className="flex size-full flex-col">
      {state === "failed" && <div className="p-4"><Alert tone="danger" title={t("The preview did not open")} action={<Button size="sm" onClick={() => { setState("opening"); setVisit(visit + 1); }}>{t("Try again")}</Button>} /></div>}
      <iframe key={visit} ref={frame} title={t("Preview")} src="preview.html" className="min-h-0 w-full flex-1 border-0" />
    </div>
  );
}

function Code({ files }: { files: Record<string, string> }) {
  const { t } = useWords();
  const paths = Object.keys(files).sort();
  const [chosen, setChosen] = useState("");
  const path = chosen in files ? chosen : paths.find((name) => name.startsWith("src/screens/")) ?? paths[0];
  return (
    <div className="flex h-full flex-col md:flex-row">
      <ul aria-label={t("Files")} className="max-h-40 shrink-0 overflow-auto border-b border-border p-2 md:max-h-none md:w-64 md:border-e md:border-b-0">
        {paths.map((name) => (
          <li key={name}><button type="button" aria-current={name === path || undefined} onClick={() => setChosen(name)} className={cn("w-full truncate rounded-sm px-2 py-1.5 text-start text-xs text-muted-foreground hover:bg-subtle", name === path && "bg-subtle font-medium text-foreground")}>{name}</button></li>
        ))}
      </ul>
      <pre tabIndex={0} aria-label={path} className="min-h-0 flex-1 overflow-auto p-4 text-xs leading-relaxed"><code>{files[path]}</code></pre>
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

function YourAi({ save }: { save: ReactNode }) {
  const { t } = useWords();
  const step = "flex flex-col gap-3";
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-10 p-6">
      <div><h2 className="text-xl font-semibold">{t("Continue with your AI")}</h2><p className="mt-2 text-muted-foreground">{t("The project is a start. Your AI takes it from here, with the parts already tested.")}</p></div>
      <section className={step}><h3 className="font-semibold">{t("1. Download the project")}</h3><p className="text-sm text-muted-foreground">{t("It brings NEXT-STEPS.md, with what is still open and who can answer.")}</p><div>{save}</div></section>
      <section className={step}>
        <h3 className="font-semibold">{t("2. Connect your AI")}</h3>
        <p className="text-sm text-muted-foreground">{t("Run it in the folder of the project. It lets the AI change the project by itself, only inside that folder.")}</p>
        {!ON_NPM && <Alert title={t("The npm package is not out yet. These commands work after it is.")} />}
        <p className="text-sm font-medium">Claude Code</p><Snippet text="claude mcp add nowhere-ui -- npx -y nowhere-ui mcp" />
        <p className="text-sm font-medium">Codex</p><Snippet text="codex mcp add nowhere-ui -- npx -y nowhere-ui mcp" />
      </section>
      <section className={step}><h3 className="font-semibold">{t("3. Paste this request")}</h3><Snippet wrap text={t("Read nowhere.json and NEXT-STEPS.md. Ask me what only I know, one question at a time. Then do the rest in order, with the Nowhere UI tools, and check each screen before going on.")} /></section>
    </div>
  );
}

interface History { text: string; past: string[]; future: string[]; at: number }
type Step = { do: "write"; text: string; at: number } | { do: "undo" | "redo" };
/** Changes made one right after the other, such as typing or dragging a color, are undone together. */
export function history(state: History, step: Step): History {
  if (step.do === "write") return step.text === state.text ? state : { text: step.text, past: step.at - state.at < 700 && state.past.length ? state.past : [...state.past.slice(-99), state.text], future: [], at: step.at };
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
        <ToggleGroup label={t("Language")} value={language} onValueChange={(value) => setLanguage(value as Language)} options={Object.entries(LANGUAGE_NAMES).map(([value, label]) => ({ value, label }))} />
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
  const [tab, setTab] = useState("preview");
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

  const [kept, setKept] = useState(false);
  useEffect(() => {
    // An example nobody changed is not a draft.
    if (project.example && text === project.text) return;
    const timer = setTimeout(() => setKept(saveDraft({ ...project, text })), 500);
    return () => clearTimeout(timer);
  }, [project, text]);

  // What is missing has its own tab, in the language of the person.
  const warnings = result.warnings.filter((warning) => !warning.startsWith("site.url"));
  const save = <Button tone="primary" disabled={broken} onClick={() => download(packed(spec, result.files, project.assumed))}><DownloadSimpleIcon aria-hidden />{t("Download project")}</Button>;
  return (
    <Tabs.Root value={tab} onValueChange={setTab} className="flex min-h-dvh flex-col lg:h-dvh">
      <Header>
        <Tabs.List aria-label={t("Result")} className="flex max-w-full gap-1 overflow-x-auto">
          {Object.entries(TABS).map(([id, label]) => <Tabs.Trigger key={id} value={id} className="flex shrink-0 items-center gap-2 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-subtle data-[state=active]:bg-subtle data-[state=active]:font-medium data-[state=active]:text-foreground">{t(label)}{id === "missing" && lacks.length > 0 && <Badge>{lacks.length}</Badge>}</Tabs.Trigger>)}
        </Tabs.List>
        <div className="flex flex-wrap gap-2 lg:ms-auto">
          <Button size="icon" tone="quiet" aria-label={t("Undo")} title={t("Undo")} disabled={!past.length} onClick={() => turn({ do: "undo" })}><ArrowCounterClockwiseIcon aria-hidden /></Button>
          <Button size="icon" tone="quiet" aria-label={t("Redo")} title={t("Redo")} disabled={!future.length} onClick={() => turn({ do: "redo" })}><ArrowClockwiseIcon aria-hidden /></Button>
          <Button onClick={onLeave}>{t("Start over")}</Button>
          {save}
        </div>
      </Header>
      {tab === "preview" && options && <DesignBar spec={options} onChange={pick} />}
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <aside aria-label={t("Options")} className="relative shrink-0 border-b border-border bg-card p-4 lg:w-80 lg:overflow-y-auto lg:border-e lg:border-b-0">
          {broken && <div className="mb-4"><Alert tone="danger" title={options ? [...new Set(current.problems.map(({ message }) => message))].slice(0, 3).join(". ") : t("Fix nowhere.json to use the options")} action={<Button size="sm" onClick={() => setText(written(spec))}>{t("Undo changes")}</Button>} /></div>}
          {options && <Controls spec={options} base={project.base} onChange={pick} onShow={(address) => { go.current = address; }} />}
          <div className="mt-6 flex flex-col items-start gap-2 border-t border-border pt-4 text-xs text-muted-foreground">
            <p role="status">{t("{files} files, {packages} packages", { files: Object.keys(result.files).length, packages: Object.values(result.packages).filter(({ dev }) => !dev).length })}</p>
            {kept && <><p>{t("Your draft is kept only in this browser.")}</p><Button size="sm" onClick={() => { deleteDraft(); onLeave(); }}>{t("Delete draft")}</Button></>}
          </div>
        </aside>
        <main className="order-first flex min-h-[70dvh] min-w-0 flex-1 flex-col lg:order-none lg:min-h-0">
          {warnings.map((warning) => <div key={warning} className="p-4 pb-0"><Alert tone="warning" title={warning} /></div>)}
          {tab === "preview" && shown.invented && <p className="border-b border-border px-4 py-2 text-xs text-muted-foreground">{t("The records in the preview are invented. Your project starts empty.")}</p>}
          <Tabs.Content value="preview" forceMount className="relative min-h-0 flex-1 data-[state=inactive]:hidden"><div className="absolute inset-0"><Preview spec={spec} files={shown.files} go={go} /></div></Tabs.Content>
          <Tabs.Content value="missing" className="min-h-0 flex-1 overflow-auto"><MissingList spec={spec} project={project} items={lacks} onChange={pick} /></Tabs.Content>
          <Tabs.Content value="ai" className="min-h-0 flex-1 overflow-auto"><YourAi save={save} /></Tabs.Content>
          <Tabs.Content value="code" className="min-h-0 flex-1"><Code files={result.files} /></Tabs.Content>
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
  return <><Header /><Start onBuild={(next) => { setProject(next); window.scrollTo(0, 0); }} /></>;
}
