import { Grid } from "@/layouts/grid";
import { Row } from "@/layouts/row";
import { Stack } from "@/layouts/stack";
import demos from "../../composer/demo-images.json";
import { darkPrimary, readable, surfaces } from "../../composer/color.mjs";
import { Command } from "@/ui/command/command";
import { Navigation, SketchNav } from "./navigation";
import { HarmonyPicker } from "./harmony-picker";
import { useEffect, useRef, useState, type DragEvent, type ReactNode } from "react";
import { ArrowDownIcon, ArrowUpIcon, CopyIcon, TrashIcon, PlusIcon, CaretUpIcon, DotsSixVerticalIcon, ArrowRightIcon } from "@phosphor-icons/react";
import { Button } from "@/ui/button/button";
import { cn } from "@/lib/cn";
import { validate } from "../../composer/compose.mjs";
import { hrefOf, takeApart } from "../../composer/page.mjs";
import { catalog, type Spec } from "./catalog";
import { useWords } from "./i18n";
import { useWide } from "./use-wide";
import { childrenAt, move, parts, questions, screenSource, type Note, type Part, type Screen } from "./sketch";

export const labels: Record<string, string> = {
  tools: "Tool grid", hero: "Opening section", features: "Highlights", "call-to-action": "Action banner", faq: "Questions and answers", section: "Page section",
  heading: "Heading", text: "Text", button: "Button", link: "Link", badge: "Badge", divider: "Divider",
  image: "Image", list: "Checklist", spinner: "Loading indicator", drawer: "Drawer",
  card: "Card", row: "Row", grid: "Grid", stack: "Vertical group",
  metric: "Metric", "simple-table": "Table", alert: "Alert", "empty-state": "Empty state",
};
const field = "block w-full min-w-0 rounded-md border border-input bg-card px-2.5 py-2 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-primary";
const tab = "rounded-md border border-input bg-card px-3 py-2 text-sm hover:bg-subtle aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:font-medium aria-pressed:text-primary-foreground";
type Path = number[];
type Drag = { from: Path } | { insert: Part };

function Appearance({node,change}:{node: Part; change:(v:Record<string,unknown>)=>void}) {
  const {t}=useWords();
  const props = catalog.items[node.use]?.props ?? {};
  const labels:Record<string,string>={tone:t("Tone"),size:t("Size"),shape:t("Shape"),look:t("Appearance"),align:t("Alignment"),gap:t("Spacing"),justify:t("Distribution")};
  const names:Record<string,string>={
    primary:t("Primary"), neutral:t("Neutral"), soft:t("Soft"), quiet:t("Quiet"), danger:t("Danger"), link:t("Link"),
    normal:t("Standard"), round:t("Round"), none:t("None"), small:t("Small"), large:t("Large"),
    sm:t("Small"), md:t("Medium"), lg:t("Large"), xl:t("Extra large"),
    start:t("Start edge"), center:t("Center"), end:t("End edge"), between:t("Space between"), stretch:t("Stretch")
  };
  return <div className="grid grid-cols-2 gap-2">{Object.entries(labels).map(([key,label])=>{
    const prop=props[key] as {type:string;options?:string[];default?:string}|undefined;
    if(prop?.type!=="choice"||!prop.options) return null;
    return <label key={key} className="min-w-0 text-xs font-medium">{label}<select className={field} value={node[key]??prop.default??""} onChange={e=>change({[key]:e.target.value})}>
      {!prop.default && <option value="" disabled>—</option>}{prop.options.map(v=><option key={v} value={v}>{names[v]??v}</option>)}</select></label>
  })}{node.use==="button"&&<label className="col-span-2 flex items-center gap-2 text-sm"><input type="checkbox" checked={!!node.full} onChange={e=>change({full:e.target.checked})}/>{t("Full width")}</label>}</div>
}

function Figure({ node }: { node: Part }) {
  const { use, text, label, title, description } = node;
  // Never mount interactive controls, links or arbitrary custom content inside the selection button.
  if (use === "simple-table") return <span className="block overflow-x-auto rounded-md border border-border">
    {[node.columns, ...node.rows.slice(0, 4)].map((row: string[], i) =>
      <span key={i} className="flex border-b border-border last:border-none first:bg-subtle first:font-semibold">
        {row.map((v, j) => <span key={j} className="min-w-20 flex-1 p-2">{v}</span>)}
      </span>)}
  </span>;
  if (use === "button") return <Button asChild tone={node.tone} size={node.size} shape={node.shape} full={node.full}
    className="max-w-full whitespace-normal break-words"><span>{text}</span></Button>;
  if (use === "image" && demos.some(d=>d.src===node.src)) return <img src={"."+node.src} alt={node.alt} className="aspect-video w-full rounded-lg object-cover" loading="lazy"/>;
  if (use === "image") return <span className="grid aspect-video place-items-center rounded-md bg-subtle">{node.alt}</span>;
  if (use === "drawer" && node.trigger?.[0]?.use === "button") return <span className="grid gap-2">{title}<Figure node={node.trigger[0]}/></span>;
  if (use === "list") return <span>{node.items.map((item: string, n: number) => <span key={n} className="block">✓ {item}</span>)}</span>;
  if (use === "divider") return <span className="block border-t border-border" />;
  const copy = [text, title, label, node.name, node.alt].find(v => typeof v === "string");
  return <span className={cn("block break-words", {
    "text-2xl font-semibold tracking-tight": use === "heading",
    "w-fit rounded-full bg-subtle px-3 py-1 text-xs font-medium": use === "badge",
    "text-primary underline": use === "link",
    "rounded-md border border-border bg-subtle p-4": use === "alert" || use === "empty-state",
    "font-semibold": use === "card",
    "p-3 text-2xl font-semibold": use === "hero",
    "p-2 text-lg font-medium": ["features","call-to-action","faq","section"].includes(use),
  })}>{copy}
    {typeof description === "string" && <span className="block text-sm text-muted-foreground">{description}</span>}
    {(use === "features" || use === "faq") && <span className={cn("mt-3 grid gap-2",use === "features" && "grid-cols-[repeat(auto-fit,minmax(min(100%,10rem),1fr))]")}>
      {node.items.map((item: Part, n: number) => <span key={n} className="flex min-w-0 flex-col gap-2 rounded-lg border border-border bg-background p-3 text-sm font-normal">
        <strong>{item.title ?? item.question}</strong><span className="text-muted-foreground">{item.text ?? item.answer}</span>
        {item.href && <span className="mt-auto font-medium text-primary">{item.linkText || item.href} →</span>}
      </span>)}
    </span>}
    {Array.isArray(node.actions) && <span className="mt-3 flex flex-wrap gap-2">{node.actions.map((a:Part,n:number)=>a.use==="button"?<Figure key={n} node={a}/>:<span key={n}>{a.text ?? a.label ?? a.use}</span>)}</span>}
    {use === "metric" && <span className="block text-2xl font-semibold">{node.value}</span>}
  </span>;
}

export function Canvas({ spec, change, show, ai, active, code }: {
  active: boolean;
  code: (path: string) => void;
  spec: Spec; change: (next: Spec, typing?: boolean) => void; show: (address: string) => void; ai: () => void;
}) {
  const { t, language } = useWords();
  const screens = spec.screens ?? {};
  const menu = spec.kind === "site" ? spec.layout?.menu ?? "top" : spec.layout?.app ?? "side";
  const [current, select] = useState("");
  const id = Object.hasOwn(screens, current) ? current : Object.keys(screens)[0];
  const screen = screens[id];
  const page = screen?.structure === "page";
  const root: Part[] = page ? screen.zones.content : [];
  const [path, choose] = useState<Path>([]);
  const [error, warn] = useState("");
  const [width, resize] = useState(0);
  const [prefersDark, setDark] = useState(() => window.matchMedia?.("(prefers-color-scheme: dark)")?.matches ?? false);
  useEffect(() => {
    const media = window.matchMedia?.("(prefers-color-scheme: dark)");
    const follow = () => setDark(Boolean(media?.matches));
    media?.addEventListener?.("change", follow);
    return () => media?.removeEventListener?.("change", follow);
  }, []);
  const dark = spec.theme?.mode === "dark" || (prefersDark && spec.theme?.mode !== "light");
  const palette = spec.theme?.colors?.[dark ? "dark" : "light"];
  const primary = spec.theme?.primary && dark ? darkPrimary(spec.theme.primary, palette) : spec.theme?.primary;
  const [commands, open] = useState(false);
  useEffect(() => {
    if (!active) return;
    function keys(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault(); open(true);
      }
    }
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  }, [active]);
  const desktop = useWide("desktop");
  const tablet = useWide("tablet");
  /** What the side panel shows. Only a narrow page has the parts in it. */
  const [panel, setPanel] = useState<"edit" | "notes" | "insert">("edit");
  const notes = panel === "notes";
  const inserting = panel === "insert" && !desktop;
  const describe = (on: boolean) => setPanel(on ? "notes" : "edit");
  // On a phone the panel stays at the bottom, and opens when there is something to do in it.
  const [lifted, lift] = useState(false);
  const shownPanel = tablet || lifted;
  const [over, hover] = useState("");
  const drag = useRef<Drag | null>(null);
  const board = useRef<HTMLElement>(null);
  // The panel of a phone takes half of the page: what was touched stays in sight above it.
  useEffect(() => {
    if (!tablet && lifted) board.current?.querySelector("[draggable][aria-pressed=true]")?.scrollIntoView?.({ block: "nearest" });
  }, [tablet, lifted, path]);
  const parent = path.slice(0, -1);
  const i = path.at(-1) ?? -1;
  const siblings = childrenAt(root, parent);
  const selected = siblings?.[i];
  const choices = parts(t);
  const commit = (next: Spec, target = path, typing = false) => {
    const [problem] = validate(next, catalog);
    if (problem) { warn(t("Change not applied.") + " " + problem.message); return false; }
    warn(""); choose(target); change(next, typing); return true;
  };
  const update = (patch: Partial<Screen>) => commit({ ...spec, screens: { ...screens, [id]: { ...screen, ...patch } } }, path, "brief" in patch);
  const write = (content: Part[], target: Path) => commit({ ...spec, screens: { ...screens, [id]: { ...screen, zones: { content } } } }, target);
  function addScreen() {
    let n = Object.keys(screens).length + 1;
    while (screens["page-" + n]) n++;
    const key = "page-" + n;
    const title = t("Screen {n}", { n });
    const next = { title, structure: "page", zones: { content: [{ use: "heading", level: 1, text: title }] } };
    if (commit({ ...spec, screens: { ...screens, [key]: next } }, [])) { select(key); describe(false); }
  }
  function insert(part: Part, into: Path, pos: number) {
    const list = structuredClone(root);
    const target = childrenAt(list, into);
    if (!target) return;
    target.splice(pos, 0, structuredClone(part));
    if (write(list, [...into, pos])) describe(false);
  }
  function transfer(from: Path, into: Path, pos: number) {
    const result = move(root, from, into, pos);
    if (result) write(result.content, result.path);
  }
  function patch(values: Record<string, unknown> | null) {
    const list = structuredClone(root);
    const target = childrenAt(list, parent);
    if (!target?.[i]) return;
    if (values) Object.assign(target[i], values); else target.splice(i, 1);
    write(list, values ? path : parent);
  }
  function start(e: DragEvent, item: Drag) {
    e.stopPropagation(); drag.current = item;
    e.dataTransfer.setData("text/plain", "nowhere-ui");
    e.dataTransfer.effectAllowed = "from" in item ? "move" : "copy";
  }
  function drop(into: Path, pos: number) {
    const key = into.join(".") + ":" + pos;
    return {
      onDragOver(e: DragEvent) {
        if (!drag.current) return;
        e.stopPropagation(); e.preventDefault(); hover(key);
      },
      onDrop(e: DragEvent) {
        e.stopPropagation(); e.preventDefault();
        const item = drag.current; drag.current = null; hover("");
        if (!item) return;
        if ("from" in item) transfer(item.from, into, pos);
        else insert(item.insert, into, pos);
      },
      "data-over": over === key,
    };
  }
  function draw(nodes: Part[], at: Path, group?: Part): ReactNode {
    const items = nodes.map((node, index) => {
        const here = [...at, index];
        const active = selected === node;
        const nested = Array.isArray(node.children);
        const name = t(labels[node.use] ?? node.use);
        return <div key={index} className={cn("min-w-0 max-w-full rounded-lg border bg-card p-1 data-[over=true]:border-t-4 data-[over=true]:border-t-primary",
          active ? "border-primary ring-2 ring-primary/15" : nested ? "border-border" : "border-transparent hover:border-border")}
          {...drop(at, index)}>
          <button type="button" aria-pressed={active} draggable onDragStart={e => start(e, { from: here })}
            className="block w-full cursor-grab rounded p-1 text-start focus-visible:outline-2 focus-visible:outline-primary active:cursor-grabbing"
            onClick={() => { choose(here); describe(false); lift(true); warn(""); }}>
            <span className={cn("mb-1 flex items-center gap-1 text-xs", active ? "font-semibold text-primary" : "text-muted-foreground")}><DotsSixVerticalIcon aria-hidden />{name}</span>{" "}
            <Figure node={node} />
          </button>
          {nested && <div className="p-1"><div className="rounded data-[over=true]:bg-primary/10" {...drop(here, node.children!.length)}>
            {draw(node.children!, here, node)}
            <div className="min-h-3 rounded border-dashed data-[over=true]:border data-[over=true]:border-primary" {...drop(here, node.children!.length)} />
          </div></div>}
        </div>;
      });
    if (group?.use === "grid") return <Grid columns={group.columns} align={group.align} gap={group.gap}>{items}</Grid>;
    if (group?.use === "row") return <Row align={group.align} gap={group.gap} justify={group.justify}>{items}</Row>;
    if (group?.use === "stack") return <Stack align={group.align} gap={group.gap}>{items}</Stack>;
    return <div className="grid min-w-0 gap-2">{items}</div>;
  }
  const inside = selected && Array.isArray(selected.children);
  const into = inside ? path : selected ? parent : [];
  const pos = inside ? selected.children!.length : selected ? i + 1 : root.length;
  const input = (name: string, value: string, apply: (value: string) => void) =>
    <label className="block space-y-1 text-xs font-medium">{name}<input className={field} key={value} defaultValue={value}
      onKeyDown={e => { if (e.key === "Enter") e.currentTarget.blur(); if (e.key === "Escape") { e.currentTarget.value = value; e.currentTarget.blur(); } }}
      onBlur={e => { const next = e.currentTarget.value.trim(); e.currentTarget.value = value; if (next && next !== value) apply(next); }} /></label>;
  const collection = selected?.use === "faq" || selected?.use === "features";
  const actions: Part[] = Array.isArray(selected?.actions) ? selected.actions : [];
  const acceptsActions = selected && (["hero","call-to-action"].includes(selected.use) || (selected.use === "card" && !selected.href));
  function editEntry(key: "items" | "actions", index: number, values?: Record<string, unknown>) {
    if (!selected) return;
    const entries = [...(selected[key] ?? [])];
    if (values) entries[index] = { ...entries[index], ...values };
    else entries.splice(index, 1);
    patch({[key]: entries.length ? entries : undefined});
  }
  const info = screen?.brief ?? {};
  const targets: { path: Path; name: string; length: number }[] = [];
  function collect(list: Part[], at: Path) {
    list.forEach((node, index) => {
      if (!Array.isArray(node.children) || node === selected) return;
      const next = [...at, index];
      targets.push({ path: next, name: next.map(i => i + 1).join(".") + " · " + t(labels[node.use] ?? node.use), length: node.children.length });
      collect(node.children, next);
    });
  }
  if (selected) collect(root, []);
  const turn = (next: typeof panel) => { lift(next !== panel || !lifted); setPanel(next); };
  const adding = <>
    {page && <>
      <p className="my-2 text-xs leading-relaxed text-muted-foreground">{inside ? t("Inside the selected group") : selected ? t("After the selection") : t("At the end of the screen")}</p>
      <div className="grid grid-cols-2 gap-1.5 lg:grid-cols-1">{Object.entries(choices).map(([key, part]) =>
        <button key={key} draggable className="flex cursor-grab items-center gap-2 rounded-md border border-border bg-card px-2 py-1.5 text-start hover:border-primary hover:bg-subtle focus-visible:ring-2 focus-visible:ring-primary" onDragStart={e => start(e, { insert: part })} onClick={() => insert(part, into, pos)}><PlusIcon aria-hidden className="shrink-0 text-primary"/>{t(labels[key])}</button>)}</div>
    </>}
    {!page && screen?.structure === "dashboard" && <Button onClick={() => commit(takeApart(spec, id), [])}>{t("Separate dashboard blocks")}</Button>}
  </>;
  return <div className="flex h-full min-h-0 flex-col text-sm" onDragEnd={() => { drag.current = null; hover(""); }}>
    <div className="surface slide-row shrink-0 gap-2 border-b border-border bg-card px-4">
      {active && <Command label={t("Commands")} open={commands} onOpenChange={open} options={[
        { id: "add", label: t("Add screen"), run: addScreen },
        { id: "ai", label: t("Brief for AI"), run: ai },
        ...Object.entries(screens).map(([key, one]) => ({ id: "screen-" + key, group: t("Go to screen"), label: one.title, words: [key], run: () => { select(key); choose([]); warn(""); } })),
        ...(page ? Object.entries(choices).map(([key, part]) => ({ id: "part-" + key, group: t("Insert"), label: t(labels[key]), words: [key, t("Insert")], run: () => insert(part, into, pos) })) : []),
      ]} />}
      <select className={cn(field, "w-40 sm:w-48")} aria-label={t("Screens")} value={id ?? ""} onChange={e => { select(e.target.value); choose([]); warn(""); }}>
        {Object.entries(screens).map(([key, one]) => <option value={key} key={key}>{one.title}</option>)}
      </select>
      <Button size="sm" onClick={addScreen}><PlusIcon aria-hidden />{t("Add screen")}</Button>
      <Button size="sm" onClick={() => open(true)}>{t("Commands")} <kbd className="text-xs text-muted-foreground max-lg:hidden">Ctrl K</kbd></Button>
      <Navigation spec={spec} change={next => commit(next)} />
      <HarmonyPicker theme={spec.theme} apply={theme => commit({ ...spec, theme }, path, true)} />
      <div className="mx-auto flex gap-1 max-md:hidden">{[0, 768, 390].map((w, k) => <button key={w} className={cn(tab, "py-1.5 text-xs")} aria-pressed={width === w} onClick={() => resize(w)}>{t(["Fit", "Tablet", "Mobile"][k])}</button>)}</div>
      <Button size="sm" tone="primary" className="max-md:hidden" onClick={ai}>{t("Brief for AI")}<ArrowRightIcon aria-hidden /></Button>
    </div>
    {error && <p role="alert" className="border-b border-border px-4 py-2 text-danger">{error}</p>}
    <div className="flex min-h-0 flex-1 flex-col md:grid md:grid-cols-[minmax(0,1fr)_18rem] md:grid-rows-[minmax(0,1fr)] lg:grid-cols-[12rem_minmax(0,1fr)_17rem]">
      {desktop && <aside className="surface overflow-y-auto border-e border-border bg-card p-4"><h2 className="font-semibold">{t("Insert")}</h2><div>{adding}</div></aside>}
      <section ref={board} className="min-h-0 min-w-0 flex-1 overflow-auto bg-subtle p-3 lg:p-6">
        {screen && <div className="mx-auto rounded-xl border border-border bg-background text-foreground shadow-sm" style={{ width: width || "100%", ...(primary ? { "--primary": primary, "--primary-foreground": readable(primary) } : {}),
          ...Object.fromEntries(Object.entries(palette ? surfaces(palette) : {}).map(([k, v]) => [k === "muted" ? "--muted-foreground" : "--" + k, v])) }}>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
            <button className="min-w-0 truncate font-semibold" onClick={() => choose([])}>{screen.title}</button>
            <div className="flex flex-wrap gap-2"><Button size="sm" onClick={() => code(screenSource(id))}>{t("Screen code")}</Button>
              <Button size="sm" onClick={() => show(hrefOf(spec, id))}>{t("Preview")}<ArrowRightIcon aria-hidden /></Button></div>
          </div>
          <div className={cn("flex flex-col", width !== 390 && (menu === "side" || menu === "rail" || (menu === "floating" && spec.kind !== "site")) && "sm:flex-row")}>
          <SketchNav spec={spec} id={id} compact={width === 390} go={key => { select(key); choose([]); warn(""); }} />
          <div className="min-w-0 flex-1 p-3">
            {page ? draw(root, []) : <>{Object.entries(screen.zones).map(([zone, blocks]) => <div className="mb-3 rounded-md border border-border p-3" key={zone}><b>{zone}</b><div className="mt-2">{blocks.map(b => b.use).join(" · ")}</div></div>)}<p>{t("These blocks share data. Edit them in Preview or add a free screen.")}</p></>}
            {page && <button className="mt-3 w-full rounded-md border border-dashed border-border px-3 py-3 text-xs text-muted-foreground hover:bg-subtle data-[over=true]:border-primary data-[over=true]:bg-primary/10" {...drop([], root.length)} onClick={() => choose([])}>{t("Insert at the end")}</button>}
          </div>
          </div>
        </div>}
      </section>
      <aside className="surface max-h-[55%] shrink-0 space-y-4 overflow-y-auto border-border bg-card p-3 max-md:border-t md:max-h-none md:border-s md:p-4">
        <div className="flex flex-wrap gap-1.5">
          {!desktop && <button className={tab} aria-pressed={inserting && shownPanel} onClick={() => turn("insert")}>{t("Insert")}</button>}
          <button className={tab} aria-pressed={panel === "edit" && shownPanel} onClick={() => turn("edit")}>{t("Edit")}</button>
          <button className={cn(tab, "whitespace-nowrap")} aria-pressed={notes && shownPanel} onClick={() => turn("notes")}>{t("Behavior")}{" "}<span className="max-[25rem]:hidden">· {Object.keys(info).length}/7</span></button>
          {!tablet && <Button size="icon" className="ms-auto" aria-label={t("Show controls")} aria-expanded={lifted} onClick={() => lift(!lifted)}><CaretUpIcon aria-hidden className={cn("transition-transform", lifted && "rotate-180")} /></Button>}
        </div>
        {inserting && shownPanel && <div>{adding}</div>}
        {notes && shownPanel && screen && (Object.keys(questions) as Note[]).map(key => <label className="block space-y-1 text-xs font-medium" key={id + key}>{t(questions[key])}
          <textarea className={field} rows={3} value={info[key] ?? ""} onChange={e => {
            const brief = { ...info }; const value = e.target.value;
            if (value.trim()) brief[key] = value; else delete brief[key];
            update({ brief });
          }}/></label>)}
        {panel === "edit" && shownPanel && <div key={id + ":" + path.join(".")} className="space-y-4">
          {input(t("Name of the project"), spec.name, name => commit({ ...spec, name }))}
          {screen && input(t("Screen title"), screen.title, title => update({ title }))}
          {selected ? <>
            {parent.length>0 && <nav aria-label={t("Parent groups")} className="flex flex-wrap items-center gap-1">
              {parent.map((index,depth)=>{
                const ancestor=childrenAt(root,parent.slice(0,depth))![index];
                return <Button key={depth} size="sm" tone="soft" onClick={()=>{choose(parent.slice(0,depth+1));warn("")}}>
                  <CaretUpIcon aria-hidden/>{t(labels[ancestor.use] ?? ancestor.use)} {index+1}
                </Button>
              })}
            </nav>}
            <h3 className="border-t border-border pt-3 font-semibold">{t(labels[selected.use] ?? selected.use)}</h3>
            {selected.use==="image" && <div className="space-y-2">
              <p className="text-xs font-medium">{t("AI demo images")}</p>
              <div className="grid grid-cols-2 gap-2">{demos.map(d=><button type="button" className="rounded-lg border-2 border-transparent aria-pressed:border-primary" key={d.id} aria-pressed={selected.src===d.src} onClick={()=>patch({src:d.src,alt:d.alt[language]})}><img loading="lazy" className="aspect-[3/2] rounded-md object-cover" src={"."+d.src} alt={d.alt[language]}/></button>)}</div>
              {input(t("Description"),selected.alt,value=>patch({alt:value}))}
            </div>}
            <Appearance node={selected} change={patch}/>
            {inside && <div className="space-y-2">
              <p className="text-xs font-medium">{t("Add inside")}</p>
              <div className="flex flex-wrap gap-1">
                {(selected.use === "grid" ? ["card","metric","button"] : ["text","button","grid","card","row"]).map(k=>
                  <Button key={k} size="sm" onClick={()=>insert(choices[k as keyof typeof choices],path,pos)}><PlusIcon aria-hidden/>{t(k === "card" ? "Add a card" : labels[k])}</Button>)}
              </div>
            </div>}
            {["text", "title", "label", "description", "alt", "href", "value"].map(key => typeof selected[key] === "string" || typeof selected[key] === "number" ?
              <div key={key}>{input(t(({ text: "Text", title: "Title", label: "Label", description: "Description", alt: "Alt text", href: "Link", value: "Value" } as Record<string,string>)[key]), String(selected[key]), v => patch({ [key]: typeof selected[key] === "number" ? Number(v) : v }))}</div> : null)}
            {(collection || acceptsActions) && <div className="space-y-3">
              <h4 className="font-medium">{t("Edit contents")}</h4>
              {(collection ? selected.items : actions).map((item: Part, n: number) => {
                const key = collection ? "items" : "actions";
                const updateItem = (values: Record<string, unknown>) => editEntry(key,n,values);
                const faq = selected.use === "faq";
                const fields = faq ? [["question","Question text"],["answer","Answer text"]] : collection ? [["title","Title"],["text","Description"]] : [["text","Button"]];
                const min = selected.use === "features" ? 2 : faq || selected.use === "call-to-action" ? 1 : 0;
                return <fieldset key={n} className="min-w-0 space-y-2 rounded-lg border border-border bg-background p-3">
                  <legend className="px-1 font-semibold">{n+1}</legend>
                  {fields.map(([prop,label])=><div key={prop}>{input(t(label),item[prop] ?? "",value=>updateItem({[prop]:value}))}</div>)}
                  {!collection && <Appearance node={item} change={updateItem}/>}
                  {!faq && <>
                    {collection && input(t("Button"),item.linkText ?? "",linkText=>updateItem({linkText,href:item.href||"#"}))}
                    {input(t("Link"),item.href ?? "",href=>updateItem({href,...(collection && !item.linkText ? {linkText:t("Details")} : {})}))}
                    <label className="block text-xs font-medium">{t("Go to screen")}
                      <select className={field} value={item.href??"#"} onChange={e=>updateItem({href:e.target.value,...(collection && !item.linkText ? {linkText:t("Details")} : {})})}>
                        <option value="#">{t("No destination")}</option>
                        {item.href && item.href!=="#" && !Object.keys(screens).some(k=>hrefOf(spec,k)===item.href) && <option value={item.href}>{item.href}</option>}
                        {Object.entries(screens).map(([k,s])=><option key={k} value={hrefOf(spec,k)}>{s.title}</option>)}
                      </select>
                    </label>
                    {collection && item.href && <Button size="sm" onClick={()=>updateItem({linkText:undefined,href:undefined})}>{t("Remove link")}</Button>}
                  </>}
                  <Button size="sm" disabled={(collection?selected.items:actions).length<=min} onClick={()=>editEntry(key,n)}>{t("Remove")}</Button>
                </fieldset>;
              })}
              {collection ? <Button size="sm" disabled={selected.items.length >= (selected.use==="faq"?30:12)} onClick={()=>editEntry("items",selected.items.length,selected.use==="faq"?{question:t("Question text"),answer:t("Answer text")}:{title:t("Details"),text:t("Supporting text")})}>{t("Add an item")}</Button>
                : <Button size="sm" disabled={actions.length >= 2} onClick={()=>editEntry("actions",actions.length,{use:"button",text:t("Continue"),href:"#",...(actions.length?{}:{tone:"primary"})})}>{t("Add a button")}</Button>}
            </div>}
            {typeof selected.href === "string" && <label className="block space-y-1 text-xs font-medium">{t("Go to screen")}<select className={field} value={selected.href} onChange={e => patch({ href: e.target.value })}>
              <option value="#">{t("No destination")}</option>
              {!Object.keys(screens).some(key => hrefOf(spec, key) === selected.href) && selected.href !== "#" && <option value={selected.href}>{selected.href}</option>}
              {Object.entries(screens).map(([key, one]) => <option key={key} value={hrefOf(spec,key)}>{one.title}</option>)}
            </select></label>}
            {selected.use === "heading" && <label className="block space-y-1 text-xs font-medium">{t("Heading level")}<select className={field} value={selected.level ?? 2} onChange={e => patch({ level: Number(e.target.value) })}>{[1,2,3,4].map(n => <option key={n} value={n}>H{n}</option>)}</select></label>}
            {selected.use === "list" && input(t("Checklist"), selected.items.join(" | "), value => patch({ items: value.split("|").map(v => v.trim()) }))}
            {selected.use === "drawer" && selected.trigger?.[0]?.use === "button" && <>
              {input(t("Button"), selected.trigger[0].text, value => patch({ trigger: [{ ...selected.trigger[0], text: value }] }))}
              <Appearance node={selected.trigger[0]} change={values=>patch({trigger:[{...selected.trigger[0],...values}]})}/>
            </>}
            {selected.use === "grid" && <label>{t("Columns")}<select className={field} value={selected.columns ?? 3} onChange={e => patch({ columns: Number(e.target.value) })}>{[1,2,3,4,5,6].map(n => <option key={n}>{n}</option>)}</select></label>}
            {selected.use === "simple-table" && <>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" onClick={() => patch({ rows: [...selected.rows, selected.columns.map(() => "—")] })}>{t("Add row")}</Button>
                <Button size="sm" disabled={selected.rows.length < 2} onClick={() => patch({ rows: selected.rows.slice(0, -1) })}>{t("Remove last row")}</Button>
              </div>
              {input(t("Columns"), selected.columns.join(" | "), value => {
                const columns = value.split("|").map(v => v.trim());
                if (columns.length < selected.columns.length && !window.confirm(t("Remove the extra columns and their values?"))) return;
                patch({ columns, rows: selected.rows.map((r: string[]) => columns.map((_, j) => r[j] ?? "—")) });
              })}
              {selected.rows.map((row: string[], index: number) => <div key={index}>{input(t("Row") + " " + (index + 1), row.join(" | "), value => {
                const cells = value.split("|").map(v => v.trim());
                if (cells.length !== selected.columns.length) return warn(t("Use one value per column, separated by |."));
                patch({ rows: selected.rows.map((r: string[], n: number) => n === index ? cells : r) });
              })}</div>)}
            </>}
            {targets.length > 0 && <label className="block space-y-1 text-xs font-medium">{t("Move into group")}
              <select className={field} value="" onChange={e => {
                const target = targets[Number(e.target.value)];
                if (target) transfer(path, target.path, target.length);
              }}>
                <option value="" disabled>{t("Select a group")}</option>
                {targets.map(({name}, n) => <option key={n} value={n}>{name}</option>)}
              </select>
            </label>}
            <div className="flex flex-wrap gap-2">
              <Button size="icon" aria-label={t("Move up")} disabled={i < 1} onClick={() => transfer(path, parent, i - 1)}><ArrowUpIcon /></Button>
              <Button size="icon" aria-label={t("Move down")} disabled={i >= siblings!.length - 1} onClick={() => transfer(path, parent, i + 2)}><ArrowDownIcon /></Button>
              <Button size="icon" aria-label={t("Duplicate")} onClick={() => insert(selected.use === "heading" && selected.level === 1 ? { ...selected, level: 2 } : selected, parent, i + 1)}><CopyIcon /></Button>
              <Button size="icon" aria-label={t("Remove")} disabled={siblings!.length === 1} onClick={() => patch(null)}><TrashIcon /></Button>
              {parent.length > 0 && <Button size="sm" onClick={() => transfer(path, parent.slice(0, -1), parent.at(-1)! + 1)}>{t("Move out of group")}</Button>}
            </div>
          </> : <p className="text-muted-foreground">{t("Select a block to edit it. Drag it above another block to reorder.")}</p>}
        </div>}
      </aside>
    </div>
  </div>;
}

