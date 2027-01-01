import { useState } from "react";
import { Button } from "@/ui/button/button";
import { Popover } from "@/ui/popover/popover";
import { cn } from "@/lib/cn";
import { LAYOUT } from "../../composer/validate.mjs";
import { navigationCss } from "../../composer/compose.mjs";
import { useWords } from "./i18n";
import { LABELS, Wire } from "./design";
import type { Spec } from "./catalog";

const effects: Record<string, string> = { plain: "Default navigation", underline: "Underline", pill: "Pill", lift: "Lift", glow: "Glow" };
/** How the menu answers to the pointer and marks the page. */
export function NavigationEffects({ spec, change }: { spec: Spec; change: (next: Spec) => void }) {
  const { t } = useWords();
  return <div>
    <p className="mb-2 text-sm font-medium">{t("Navigation effects")}</p>
    <div className="flex flex-wrap gap-2">{LAYOUT.navigation.map(value => <button key={value} className="rounded-md border border-input bg-card px-3 py-2 text-sm hover:bg-subtle aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground" aria-pressed={(spec.layout?.navigation ?? "plain") === value} onClick={() => change({ ...spec, layout: { ...spec.layout, navigation: value } })}>{t(effects[value])}</button>)}</div>
  </div>;
}

export function Navigation({ spec, change }: { spec: Spec; change: (next: Spec) => void }) {
  const { t } = useWords();
  const group = spec.kind === "site" ? "menu" : "app";
  const layout = spec.layout ?? {};
  const select = (key: string, value: string) => change({ ...spec, layout: { ...layout, [key]: value } });
  return <Popover label={t("Navigation")} className="w-[25rem]" trigger={<Button size="sm">{t("Navigation")}</Button>}>
    <div className="grid grid-cols-3 gap-2">{LAYOUT[group].map(value =>
      <button key={value} aria-pressed={(layout[group] ?? LAYOUT[group][0]) === value} className="rounded-md border border-border bg-card p-1 text-xs hover:bg-subtle aria-pressed:border-primary aria-pressed:ring-1 aria-pressed:ring-primary" onClick={() => select(group, value)}>
        <Wire {...{ [group]: value }} color={spec.theme?.primary} />
        <span className="mt-1 block">{t(LABELS[group][value])}</span>
      </button>)}</div>
    <div className="mt-4"><NavigationEffects spec={spec} change={change} /></div>
  </Popover>;
}

export function SketchNav({ spec, id, go, compact }: { spec: Spec; id: string; go: (id: string) => void; compact: boolean }) {
  const { t } = useWords();
  const [open, toggle] = useState(false);
  const kind = spec.kind === "site" ? spec.layout?.menu ?? "top" : spec.layout?.app ?? "side";
  const side = !compact && (kind === "rail" || kind === "side" || (kind === "floating" && spec.kind !== "site"));
  const collapsed = compact || kind === "button";
  const screens = Object.entries(spec.screens ?? {}).filter(([, screen]) => !screen.area && (screen as { menu?: boolean }).menu !== false);
  return <div className={cn("min-w-0 bg-card p-2", side ? "sm:w-36 shrink-0 border-e border-border" : "border-b border-border", kind === "rail" && "sm:w-20", kind === "floating" && "m-2 rounded-xl border border-border shadow-sm")}>
    <style>{navigationCss(spec.layout?.navigation)}</style>
    {collapsed && <button className="rounded-md px-3 py-2 font-medium hover:bg-subtle" aria-expanded={open} onClick={() => toggle(!open)}>{t("Menu")}</button>}
    {(!collapsed || open) && <nav data-ui-nav="" aria-label={t("Navigation")} className={cn("flex gap-1 text-xs", collapsed ? "flex-col" : side ? "flex-wrap sm:flex-col" : "flex-wrap", kind === "centered" && "justify-center")}>
      {screens.map(([key, screen]) => <a key={key} href={"#" + key} aria-current={key === id ? "page" : undefined} className="rounded-md px-2 py-2 break-words hover:bg-subtle aria-[current=page]:bg-primary/10 aria-[current=page]:font-semibold" onClick={e => { e.preventDefault(); toggle(false); go(key); }}>{screen.title}</a>)}
    </nav>}
  </div>;
}
