import { platformBundle, supported, targets } from "../../composer/platform.mjs";
import { download } from "./project";
import { defaults } from "../../composer/performance.mjs";
import { LayoutPreview } from "./layout-preview";
import { BracketsCurlyIcon, CaretDownIcon, DownloadSimpleIcon } from "@phosphor-icons/react";
import { lazy, Suspense, useId, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Alert } from "@/ui/alert/alert";
import { Button } from "@/ui/button/button";
import { Checkbox } from "@/ui/checkbox/checkbox";
import { CopyButton } from "@/ui/copy-button/copy-button";
import { Dialog } from "@/ui/dialog/dialog";
import { Popover } from "@/ui/popover/popover";
import type { Problem } from "../../composer/compose.mjs";
import { applyDesign, checkDesign, DESIGN_REQUEST, designOf, DESIGNS, OPENING, readDesign, SCHEMES, type Design, type Palette } from "../../composer/design.mjs";
import { homeOf } from "../../composer/page.mjs";
import { LAYOUT } from "../../composer/validate.mjs";
import { catalog, type Spec } from "./catalog";
import { HarmonyPanel, wheelIcon } from "./harmony-picker";
import { Tabs } from "@/ui/tabs/tabs";
import { ThemeFields } from "./controls";
import { NavigationEffects } from "./navigation";
import { useWords } from "./i18n";

/** What each choice is called. The ids are the ones of nowhere.json. */
export const LABELS: Record<string, Record<string, string>> = {
  menu: { top: "At the top", centered: "Name in the middle", floating: "Floating bar", side: "At the side", button: "Behind a button" },
  footer: { columns: "Columns of links", line: "One line", centered: "In the middle", large: "Large name" },
  app: { side: "At the side", rail: "Narrow, with icons", top: "At the top", floating: "Floating column" },
  look: { center: "Text in the middle", split: "Text and picture", cover: "Picture behind", editorial: "Large title" },
  backdrop: { none: "Nothing", glow: "Glow", grid: "Grid", dots: "Dots", rays: "Rays" },
  tone: { plain: "Color of the page", subtle: "Soft color", inverse: "Dark color", primary: "Main color" },
  design: { classic: "Classic site", startup: "Startup", magazine: "Magazine", portfolio: "Portfolio", showcase: "Showcase", cover: "Full picture", poster: "Poster" },
  scheme: { ocean: "Ocean", indigo: "Indigo", violet: "Violet", rose: "Rose", red: "Red", orange: "Orange", forest: "Forest", teal: "Teal", ink: "Ink", paper: "Paper", sage: "Sage", night: "Night" },
};

interface WireProps { menu?: string; footer?: string; app?: string; look?: string; color?: string; paper?: string; text?: string }
/** A drawing of the page, with the parts where they are going to be. */
export function Wire({ menu = "top", footer = "columns", app, look = "center", color = "var(--primary)", paper = "var(--background)", text = "var(--foreground)" }: WireProps) {
  const bar = (x: number, y: number, width: number, height = 2, strength = 0.35) => <rect key={`${x} ${y} ${width}`} x={x} y={y} width={width} height={height} rx={Math.min(1, height / 2)} fill={text} opacity={strength} />;
  const main = (x: number, y: number, width = 9, height = 4) => <rect x={x} y={y} width={width} height={height} rx={1.5} fill={color} />;
  const frame = (children: ReactNode) => <svg viewBox="0 0 96 64" aria-hidden className="w-full rounded-sm border border-border"><rect width={96} height={64} fill={paper} />{children}</svg>;
  if (app) {
    const left = app === "side" ? 24 : app === "rail" ? 11 : app === "floating" ? 27 : 0;
    const wide = 96 - left;
    return frame(
      <>
        {app === "top" ? <>{bar(4, 4, 12, 3, 0.7)}{[22, 34, 46].map((x) => bar(x, 4.5, 9))}{bar(0, 10, 96, 0.5)}</>
          : <>{app === "floating" ? <rect x={3} y={3} width={21} height={58} rx={3} fill={text} opacity={0.12} /> : <rect width={left} height={64} fill={text} opacity={0.1} />}{app !== "rail" && bar(6, 7, 12, 3, 0.7)}{[16, 23, 30].map((y, index) => (app === "rail" ? <rect key={y} x={3} y={y - 8} width={5} height={5} rx={1} fill={index ? text : color} opacity={index ? 0.35 : 1} /> : <g key={y}>{index === 0 ? main(6, y, 14, 3) : bar(6, y, 13)}</g>))}</>}
        {[0, 1, 2].map((n) => <rect key={n} x={left + 5 + n * ((wide - 7) / 3)} y={16} width={(wide - 7) / 3 - 3} height={11} rx={1.5} fill={text} opacity={0.12} />)}
        {[33, 39, 45, 51].map((y) => bar(left + 5, y, wide - 10, 2, 0.2))}
      </>,
    );
  }
  const left = menu === "side" ? 20 : 0;
  const middle = left + (96 - left) / 2;
  const top = menu === "side" ? 0 : 11;
  return frame(
    <>
      {look === "cover" && <><rect x={left} y={menu === "side" ? 0 : 9} width={96 - left} height={40} fill={text} opacity={0.75} /><path d={`M${left} 49 l22 -17 14 10 18 -15 ${42 - left} 22 z`} fill={color} opacity={0.6} /></>}
      {menu === "side" && <><rect width={20} height={64} fill={text} opacity={0.08} />{bar(4, 6, 10, 3, 0.7)}{[15, 20, 25].map((y) => bar(4, y, 9))}{main(4, 54, 11)}</>}
      {menu === "top" && <>{bar(5, 4, 12, 3, 0.7)}{[48, 58, 68].map((x) => bar(x, 4.5, 7))}{main(80, 3.5, 11)}</>}
      {menu === "centered" && <>{[5, 15, 25].map((x) => bar(x, 4.5, 7))}{bar(42, 4, 12, 3, 0.7)}{main(80, 3.5, 11)}</>}
      {menu === "floating" && <><rect x={10} y={2.5} width={76} height={8} rx={4} fill={text} opacity={0.14} />{bar(14, 5, 11, 3, 0.7)}{[46, 55, 64].map((x) => bar(x, 5.5, 6))}{main(73, 4.5, 10)}</>}
      {menu === "button" && <>{bar(5, 4, 12, 3, 0.7)}{[3.5, 6, 8.5].map((y) => bar(84, y, 7, 1, 0.7))}</>}
      {look === "center" && <>{bar(middle - 22, top + 8, 44, 5, 0.75)}{bar(middle - 15, top + 16, 30)}{main(middle - 6, top + 22, 12)}</>}
      {look === "split" && <>{bar(left + 5, top + 7, (96 - left) * 0.38, 4, 0.75)}{bar(left + 5, top + 13, (96 - left) * 0.3, 4, 0.75)}{bar(left + 5, top + 20, (96 - left) * 0.32)}{main(left + 5, top + 25, 12)}<rect x={middle + 3} y={top + 5} width={96 - middle - 8} height={27} rx={2} fill={color} opacity={0.35} /></>}
      {look === "cover" && <g style={{ color: paper }}><rect x={left + 5} y={30} width={38} height={5} rx={1} fill={paper} /><rect x={left + 5} y={37} width={26} height={2} rx={1} fill={paper} opacity={0.7} />{main(left + 5, 41.5, 12)}</g>}
      {look === "editorial" && <>{bar(left + 5, top + 6, (96 - left) * 0.55, 6, 0.8)}{bar(left + 5, top + 14, (96 - left) * 0.42, 6, 0.8)}{bar(left + (96 - left) * 0.68, top + 12, (96 - left) * 0.24)}{bar(left + (96 - left) * 0.68, top + 16, (96 - left) * 0.2)}{main(left + (96 - left) * 0.68, top + 21, 11)}</>}
      {footer === "columns" && <><rect x={left} y={51} width={96 - left} height={13} fill={text} opacity={0.08} />{bar(left + 5, 54, 9, 3, 0.6)}{[0.5, 0.66, 0.82].map((part) => <g key={part}>{bar(left + (96 - left) * part, 54, 8, 1.5)}{bar(left + (96 - left) * part, 57, 7, 1.5)}{bar(left + (96 - left) * part, 60, 6, 1.5)}</g>)}</>}
      {footer === "line" && <>{bar(left, 55, 96 - left, 0.5)}{bar(left + 5, 58.5, 9, 2.5, 0.6)}{[20, 29, 38].map((x) => bar(left + x, 59, 6, 1.5))}</>}
      {footer === "centered" && <><rect x={left} y={51} width={96 - left} height={13} fill={text} opacity={0.08} />{bar(middle - 6, 54, 12, 3, 0.6)}{[-14, -4, 6].map((x) => bar(middle + x, 59.5, 8, 1.5))}</>}
      {footer === "large" && <><rect x={left} y={48} width={96 - left} height={16} fill={text} opacity={0.88} /><rect x={left + 5} y={53} width={(96 - left) * 0.75} height={8} rx={1} fill={paper} /></>}
    </>,
  );
}

/** One choice among a few, each with a picture. */
export function Tiles({ legend, hideLegend, options, value, onChange, className }: { legend: string; hideLegend?: boolean; options: { value: string; label: string; picture: ReactNode }[]; value?: string; onChange: (value: string) => void; className?: string }) {
  const name = useId();
  return (
    <fieldset>
      <legend className={cn("mb-2 text-sm font-medium", hideLegend && "sr-only")}>{legend}</legend>
      <div className={cn("grid gap-2", className)}>
        {options.map((option) => (
          <label key={option.value} className={cn("flex cursor-pointer flex-col gap-1.5 rounded-md border border-border bg-card p-2 text-xs has-focus-visible:ring-3 has-focus-visible:ring-primary/40", value === option.value ? "outline-2 outline-primary" : "hover:bg-subtle")}>
            <input type="radio" name={name} value={option.value} checked={value === option.value} onChange={() => onChange(option.value)} className="sr-only" />
            {option.picture}
            <span className={cn(value === option.value && "font-medium")}>{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
const isLike = (one: Design, all: Design, site: boolean) => Object.entries(one.theme ?? {}).every(([key, value]) => same(value, all.theme?.[key as "font"])) && same(one.theme?.colors, all.theme?.colors)
  && (site ? one.layout?.menu === all.layout?.menu && one.layout?.footer === all.layout?.footer && (!all.opening || one.opening?.look === all.opening.look) : one.layout?.app === all.layout?.app);

/** Whole looks to start from. */
export function DesignTiles({ design, site, hideLegend, onChange, className }: { design: Design; site: boolean; hideLegend?: boolean; onChange: (design: Design) => void; className?: string }) {
  const { t } = useWords();
  return <div>
    <p className="mb-2 text-xs text-muted-foreground">{t("Preview images with sample content")}</p>
    <Tiles legend={t("Layouts to start from")} hideLegend={hideLegend} className={className} value={Object.keys(DESIGNS).find((id) => isLike(DESIGNS[id], design, site))} onChange={(id) => onChange(DESIGNS[id])}
      options={Object.entries(DESIGNS).map(([id, preset]) => ({ value: id, label: t(LABELS.design[id]), picture: <LayoutPreview design={preset} site={site} /> }))} />
  </div>;
}

/** Basic colors, and the ones of the page for who has them. */
export function SchemeTiles({ design, onChange, className, hideLegend }: { hideLegend?: boolean; design: Design; onChange: (design: Design) => void; className?: string }) {
  const { t } = useWords();
  return <Tiles hideLegend={hideLegend} legend={t("Color schemes")} className={className} value={Object.keys(SCHEMES).find((id) => SCHEMES[id].primary === design.theme?.primary && same(SCHEMES[id].colors, design.theme?.colors))}
    // Without colors of its own, a scheme takes away the ones that were there.
    onChange={(id) => onChange({ theme: SCHEMES[id] })}
    options={Object.entries(SCHEMES).map(([id, { primary, colors }]) => ({ value: id, label: t(LABELS.scheme[id]), picture: <span aria-hidden className="flex h-6 overflow-hidden rounded-sm border border-border"><i className="flex-[2]" style={{ background: primary }} /><i className="flex-1" style={{ background: colors?.light?.background ?? "#ffffff" }} /><i className="flex-1" style={{ background: colors?.light?.foreground ?? "#1b2330" }} /><i className="flex-1" style={{ background: colors?.dark?.background ?? "#16191d" }} /></span> }))} />;
}

const START: Record<"light" | "dark", Palette> = { light: { background: "#FFFFFF", foreground: "#16191D" }, dark: { background: "#111111", foreground: "#F5F5F5" } };
/** The background and the text of the page. A pair nobody could read is not applied. */
function PageColors({ design, onChange }: { design: Design; onChange: (design: Design) => void }) {
  const { t } = useWords();
  const { primary = "#1F6C9F", colors } = design.theme ?? {};
  const [refused, setRefused] = useState<typeof colors>();
  const shown = refused ?? colors;
  function set(next: typeof colors) {
    const wrong = next && checkDesign({ theme: { colors: next } }, catalog).length > 0;
    setRefused(wrong ? next : undefined);
    if (!wrong) onChange({ theme: { primary, ...(next ? { colors: next } : {}) } });
  }
  const input = (side: "light" | "dark", key: "background" | "foreground", label: string) => (
    <label className="flex items-center justify-between gap-3 text-xs">{t(label)}<input type="color" value={shown?.[side]?.[key] ?? START[side][key]} onChange={(event) => set({ ...START, ...shown, [side]: { background: START[side].background, foreground: START[side].foreground, ...pair(shown?.[side]), [key]: event.target.value.toUpperCase() } })} className="h-8 w-14 rounded-sm border border-input bg-card p-0.5" /></label>
  );
  return (
    <div className="flex flex-col gap-3">
      <Checkbox label={t("Choose the colors of the page")} description={t("Without this, they come from the main color.")} checked={Boolean(shown)} onCheckedChange={(on) => set(on === true ? START : undefined)} />
      {shown && <div className="grid grid-cols-2 gap-x-5 gap-y-2"><p className="text-xs font-medium">{t("In the light")}</p><p className="text-xs font-medium">{t("In the dark")}</p>{input("light", "background", "Background")}{input("dark", "background", "Background")}{input("light", "foreground", "Text")}{input("dark", "foreground", "Text")}</div>}
      <p role="alert" className="text-xs text-danger empty:hidden">{refused && t("This text is hard to read over this background. Nothing changed: choose colors further apart.")}</p>
    </div>
  );
}
/** The other colors of the page come from these two again. */
const pair = (palette?: Palette) => (palette ? { background: palette.background, foreground: palette.foreground } : {});

/** design.json: to copy, to keep, to send to an AI, and to bring back. */
export function DesignFile({ design, onApply }: { design: Design; onApply: (design: Design) => void }) {
  const { t } = useWords();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [problems, setProblems] = useState<Problem[]>([]);
  const file = useRef<HTMLInputElement>(null);
  const now = JSON.stringify(design, null, 2);
  const write = (next: string) => { setText(next); setProblems([]); };
  function apply() {
    const found = readDesign(text, catalog);
    setProblems(found.problems);
    if (!found.design) return;
    onApply(found.design);
    setOpen(false);
  }
  function save() {
    const url = URL.createObjectURL(new Blob([now], { type: "application/json" }));
    Object.assign(document.createElement("a"), { href: url, download: "design.json" }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <Dialog open={open} onOpenChange={(next) => { setOpen(next); if (next) write(now); }} size="large" closable title={t("Design system")} description={t("Colors, letters and layout in one file. Copy it, send it to your AI, or paste another one here.")}
      trigger={<Button size="sm"><BracketsCurlyIcon aria-hidden />{t("Design system")}</Button>} actions={<Button tone="primary" disabled={!text.trim() || text === now} onClick={apply}>{t("Apply to the project")}</Button>}>
      <div className="flex flex-wrap gap-2">
        <CopyButton text={now} label={t("Copy")} />
        <Button size="sm" onClick={save}><DownloadSimpleIcon aria-hidden />{t("Download design.json")}</Button>
        <input ref={file} type="file" accept=".json" hidden onChange={async (event) => { const [given] = event.target.files ?? []; event.target.value = ""; if (given) write(await given.text()); }} />
        <Button size="sm" onClick={() => file.current?.click()}>{t("Open a file")}</Button>
      </div>
      <textarea aria-label="design.json" spellCheck={false} rows={14} value={text} onChange={(event) => write(event.target.value)} className="w-full resize-y rounded-md border border-input bg-card p-3 font-mono text-xs leading-relaxed" />
      {problems.length > 0 && <Alert tone="danger" title={t("This design.json has problems. Send them to your AI, or correct them here.")}><ul className="mt-1 space-y-1 text-xs">{problems.slice(0, 8).map(({ path, message, fix }) => <li key={path + message}><code>{path}</code>: {message}{fix && `. ${fix}`}</li>)}</ul></Alert>}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-md bg-subtle p-3 text-sm"><p className="min-w-0 flex-1 basis-64">{t("Do you have a brand? Copy this request, send it to any AI with your logo or your site, and paste the answer above.")}</p><CopyButton text={DESIGN_REQUEST} label={t("Copy the request")} /></div>
    </Dialog>
  );
}

function Part({ name, children, className }: { name: string; children: ReactNode; className?: string }) {
  return <Popover label={name} className={cn("w-[34rem] p-4", className)} trigger={<Button size="sm">{name}<CaretDownIcon aria-hidden /></Button>}><div className="flex flex-col gap-5">{children}</div></Popover>;
}

const LiveCombos = lazy(() => import("./live-combos"));
const ScreenEditor = lazy(() => import("./screen-editor"));

function FrameworkExport({title, accent}: {title:string; accent?:string}) {
  const { t, language } = useWords();
  const [portable, show] = useState(false);
  const [drafts, setDrafts] = useState<Record<string,string>>({});
  const [preset, selectPreset] = useState("form");
  const update = (text:string) => setDrafts(old=>({...old,[preset]:text}));
  const [format, changeFormat] = useState("react");
  const items = [12,18,9].map((value,index)=>({label:t("Day")+" "+(index+1),value}));
  const base={version:1,language,accent:accent ?? "#154b80"};
  const dashboard={...base,title,layout:"grid",blocks:[
    {type:"menu",label:t("Menu"),items:[{id:"overview",label:t("Overview")},{id:"orders",label:t("Orders")}]},
    {type:"bar-chart",label:t("Orders by day"),items},
    {type:"table",label:t("Daily report"),columns:[t("Day"),t("Orders")],rows:items.map(item=>[item.label,item.value])}
  ]};
  const form={...base,title,layout:"stack",blocks:[
    {type:"input",id:"name",label:t("Name")},
    {type:"disclosure",label:t("Details"),text:t("Your app handles this request.")},
    {type:"button",id:"continue",label:t("Continue")}
  ]};
  const mobile={kind:"portable-app",version:1,name:t("Orders"),pages:[
    {id:"overview",screen:{...dashboard,title:t("Overview")}},
    {id:"orders",screen:{...form,title:t("Orders"),blocks:[{type:"heading",text:t("Order preferences")},
      {type:"progress",label:t("Order progress"),value:50},
      {type:"divider"},{type:"switch",id:"updates",label:t("Send updates")},
      {type:"textarea",id:"notes",label:t("Notes")},...form.blocks,{type:"button",id:"overview",label:t("Overview")}]}}
  ]};
  const methods=[{label:t("Delivery"),text:t("Two business days")},{label:t("Pickup"),text:t("Available today")}];
  const gallery={...mobile,pages:[
    {id:"overview",screen:{...dashboard,title:t("Overview"),blocks:[
      {type:"menu",label:t("Menu"),items:[{id:"orders",label:t("Orders")},{id:"options",label:t("Options")},{id:"summary",label:t("Summary")},{id:"details",label:t("Details")}]},
      ...dashboard.blocks.slice(1)]}},
    mobile.pages[1],
    {id:"options",screen:{...base,title:t("Options"),blocks:[
      {type:"checkbox",id:"gift",label:t("Gift wrap")},
      {type:"number-input",id:"quantity",label:t("Quantity")},
      {type:"radio-group",id:"shipping",label:t("Shipping"),options:methods.map(m=>m.label)},
      {type:"rating",id:"score",label:t("Service"),options:["★","★★","★★★"]},
      {type:"button",id:"summary",label:t("Continue")},{type:"button",id:"overview",label:t("Overview")}
    ]}},
    {id:"summary",screen:{...base,title:t("Summary"),blocks:[
      {type:"page-header",label:t("Orders"),text:"#123"},
      {type:"metric",label:t("Quantity"),text:"3"},{type:"badge",text:t("Pickup")},
      {type:"banner",...methods[0]},{type:"card",...methods[1]},
      {type:"alert",label:t("Pickup"),text:t("Available today")},
      {type:"message",label:t("Service"),text:"★★★★★"},
      {type:"empty-state",label:t("Notes"),text:"—"},{type:"button",id:"overview",label:t("Overview")}
    ]}},
    {id:"details",screen:{...base,title:t("Details"),blocks:[
      {type:"text",text:t("Shipping")},{type:"list",items:methods.map(m=>m.label)},
      ...["accordion","faq","description-list","stats","timeline"].map(type=>({type,items:methods})),
      {type:"quote",text:t("Available today")},{type:"kbd",text:"Enter"},{type:"code-block",text:"order.status"},
      {type:"spinner",label:t("Order progress")},{type:"button",id:"overview",label:t("Overview")}
    ]}}
  ]};
  const example=JSON.stringify(preset==="gallery"?gallery:preset==="mobile"?mobile:preset==="dashboard"?dashboard:form,null,2);
  const [parts, choose] = useState<string[]>(["deferred-panel"]);
  const [src, setSrc] = useState(false);
  const [target, changeTarget] = useState("next");
  const [nuxtApp, setNuxtApp] = useState(true);
  const root = (src ? "src/" : "") + (target === "nuxt" && nuxtApp ? "app/" : "");
  const bundle = platformBundle(catalog, target, parts.length ? parts : ["button"], root);
  return <Part name="Framework" className="w-[25rem]">
    <Suspense fallback={null}><LiveCombos /></Suspense>
    <Checkbox label={t("Portable screen")} checked={portable} onCheckedChange={v=>show(v===true)} />
    {portable ? <Suspense fallback={<p role="status">…</p>}><label className="grid gap-2">{t("Screen example")}
        <select className="min-h-11 rounded border border-border bg-card px-2" value={preset} onChange={e=>selectPreset(e.target.value)}>
          <option value="form">{t("Form")}</option>
          <option value="dashboard">{t("Dashboard")}</option>
          <option value="gallery">{t("Mobile app · 34 blocks")}</option>
          <option value="mobile">{t("Mobile app with two screens")}</option>
        </select>
      </label>
      <ScreenEditor key={preset} text={drafts[preset] ?? example} setText={update} target={format} setTarget={changeFormat}/></Suspense> : <>
    <label className="grid gap-2">{t("Existing project")}
      <select className="min-h-11 rounded border border-border bg-card px-2" value={target} onChange={event => {
        changeTarget(event.target.value);
        choose(["button"]);
        setSrc(event.target.value === "vue");
      }}>
        {targets.map((id, i) => <option key={id} value={id}>{["Next.js", "Vue 3", "Nuxt", "React Native / Expo"][i]}</option>)}
      </select>
    </label>
    {target === "nuxt" && <Checkbox label="app/" checked={nuxtApp} onCheckedChange={v => setNuxtApp(v === true)} />}
    <code className="text-sm">{root}components/nowhere/</code>
    <Checkbox label="src/" checked={src} onCheckedChange={v => setSrc(v === true)} />
    <div className="grid max-h-64 grid-cols-2 gap-3 overflow-y-auto break-words">{supported(target).map(id =>
      <Checkbox key={id} label={id} checked={parts.includes(id)} onCheckedChange={v => choose(v ? [...parts, id] : parts.filter(part => part !== id))} />
    )}</div>
    {parts.length > 0 && <>
      <code className="break-words text-sm">nowhere-ui {target} plan {parts.join(" ")}</code>
      <Button onClick={() => download({ ...bundle.files, [target + "-plan.json"]: JSON.stringify({ target, entries: bundle.entries, dependencies: bundle.dependencies, guidance: bundle.guidance }, null, 2) })}>{t("Download selected parts")}</Button>
    </>}
    </>}
  </Part>;
}

/** The second menu: how the project looks, seen at once in the preview. */
export function DesignBar({ spec, onChange, before, after }: { spec: Spec; onChange: (spec: Spec) => void; before?: ReactNode; after?: ReactNode }) {
  const { t } = useWords();
  const bar = "surface slide-row shrink-0 gap-2 border-b border-border bg-card px-4";
  if (spec.kind === "components") return <div role="toolbar" aria-label={t("Appearance")} className={bar}>{before}{after}</div>;
  const site = spec.kind === "site";
  const speed = { ...defaults, ...spec.performance };
  const patch = (values: Spec["performance"]) => onChange({ ...spec, performance: { ...spec.performance, ...values } });
  const toggle = (key: Exclude<keyof typeof defaults, "timeoutMs" | "readAttempts">, label: string) =>
    <Checkbox label={label} checked={speed[key]} onCheckedChange={(checked) => patch({ [key]: checked === true })} />;
  const numberOption = (key: "timeoutMs" | "readAttempts", label: string, values: number[]) =>
    <label className="flex flex-col gap-1 text-sm">{label}
      <select className="min-h-11 rounded-md border border-border bg-card px-2" value={speed[key]} onChange={(event) => patch({ [key]: Number(event.target.value) })}>
        {[...new Set([...values, speed[key]])].sort((a,b) => a-b).map(value => <option key={value}>{value}</option>)}
      </select>
    </label>;
  const inside = !site || Object.values(spec.areas ?? {}).some(({ frame }) => frame === "app");
  const design = designOf(spec);
  const { theme, layout, opening } = design;
  const set = (next: Design) => onChange(applyDesign(spec, next));
  const color = theme?.primary;
  const tiles = (group: "menu" | "footer" | "app", legend: string) => <Tiles legend={t(legend)} className="grid-cols-2 sm:grid-cols-3" value={layout?.[group] ?? LAYOUT[group][0]} onChange={(value) => set({ layout: { [group]: value } })} options={LAYOUT[group].map((value) => ({ value, label: t(LABELS[group][value]), picture: <Wire {...(site && group !== "app" ? { menu: layout?.menu, footer: layout?.footer, look: opening?.look } : {})} {...{ [group]: value }} color={color} /> }))} />;
  const options = (group: "backdrop" | "tone", legend: string) => <Tiles legend={t(legend)} className="grid-cols-3 sm:grid-cols-5" value={opening?.[group]} onChange={(value) => set({ opening: { [group]: value } })} options={OPENING[group].map((value) => ({ value, label: t(LABELS[group][value]), picture: null }))} />;
  const home = site ? homeOf(spec) : undefined;
  return (
    <div role="toolbar" aria-label={t("Appearance")} className={bar}>
      {before}
      {before && <span aria-hidden className="h-6 border-s border-border" />}
      <Part name={t("Layouts")}><DesignTiles design={design} site={site} onChange={set} className="grid-cols-2 sm:grid-cols-3" /></Part>
      <Part name={t("Menu")}>{site && tiles("menu", "Menu of the site")}{inside && tiles("app", site ? "Menu of the screens of the team" : "Menu")}<NavigationEffects spec={spec} change={onChange} /></Part>
      {home && opening && (
        <Part name={t("Opening")}>
          <Tiles legend={t("First band of the home page")} className="grid-cols-2 sm:grid-cols-4" value={opening.look} onChange={(value) => set({ opening: { look: value } })} options={OPENING.look.map((value) => ({ value, label: t(LABELS.look[value]), picture: <Wire menu={layout?.menu} footer={layout?.footer} look={value} color={color} /> }))} />
          {options("backdrop", "Drawing behind")}{options("tone", "Color of the band")}
        </Part>
      )}
      {site && <Part name={t("Footer")}>{tiles("footer", "Footer")}</Part>}
      <Popover label={t("Colors")} className="w-[32rem] p-4" trigger={
        <Button size="sm"><span aria-hidden className="size-4 rounded-full" style={{ background: wheelIcon }} />{t("Colors")}<CaretDownIcon aria-hidden /></Button>
      }>
        <Tabs label={t("Colors")} look="pills" items={[
          { title: t("Color harmony"), content: <HarmonyPanel theme={theme} apply={theme => onChange({ ...spec, theme })} /> },
          { title: t("Style"), content: <div className="grid gap-3 sm:grid-cols-2"><ThemeFields theme={theme} onChange={(next) => onChange({ ...spec, theme: next })} /></div> },
          { title: t("Color schemes"), content: <><SchemeTiles design={design} onChange={set} className="grid-cols-3 sm:grid-cols-4" /><PageColors design={design} onChange={set} /></> },
        ]} />
      </Popover>
      <FrameworkExport title={spec.name} accent={color} />
      <Part name={t("Performance")} className="w-[26rem]">
        <div className="flex flex-col gap-3">
          <strong>{t("Generated project")}</strong>
          {site && toggle("clientNavigation", t("Navigate without reloading"))}
          {(!site || speed.clientNavigation) && toggle("prefetch", t("Load pages on hover or focus"))}
          {site && toggle("preloadFonts", t("Preload fonts"))}
          {site && toggle("preloadModules", t("Preload page modules"))}
        </div>
        <div className="flex flex-col gap-3 border-t border-border pt-3">
          {toggle("shareReads", t("Share simultaneous reads"))}
          <div className="grid grid-cols-2 gap-3">
            {numberOption("timeoutMs", t("Timeout (ms)"), [500,1000,3000,5000,10000,15000,30000,60000])}
            {numberOption("readAttempts", t("Read attempts"), [1,2,3,4])}
          </div>
          {toggle("serverTiming", t("Include Node timing helper"))}
          <p className="text-sm text-muted-foreground">{t("See SPEED.md after export. Server timing requires backend setup.")}</p>
          <Button tone="quiet" onClick={() => onChange({ ...spec, performance: {} })}>{t("Reset performance settings")}</Button>
        </div>
      </Part>

      <DesignFile design={design} onApply={set} />
      <p className="text-xs text-muted-foreground max-2xl:hidden">{t("A starting point for your AI, not a finished site.")}</p>
      {after}
    </div>
  );
}
