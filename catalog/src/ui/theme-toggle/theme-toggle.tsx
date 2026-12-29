import { DesktopIcon, MoonIcon, SunIcon } from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import { useLocale } from "@/lib/locale";
import { useStored } from "@/lib/storage";

const modes = { light: SunIcon, dark: MoonIcon, system: DesktopIcon };
type Mode = keyof typeof modes;
const isMode = (value: unknown): value is Mode => typeof value === "string" && value in modes;

/** Light, dark, or what the device uses. The choice stays in this browser. */
export function ThemeToggle() {
  const { t } = useLocale();
  const [saved, update] = useStored<Mode>("theme", isMode);
  // The HTML of a page was made without knowing the choice.
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const mode = saved ?? "system";
  useEffect(() => {
    if (saved === null) return;
    if (mode === "system") document.documentElement.removeAttribute("data-theme"); else document.documentElement.setAttribute("data-theme", mode);
  }, [saved, mode]);
  return (
    <div role="group" aria-label={t("theme")} className="inline-flex w-fit gap-0.5 rounded-full border border-border bg-card p-0.5">
      {(Object.keys(modes) as Mode[]).map((name) => { const Icon = modes[name]; return <button key={name} type="button" aria-label={t(`theme_${name}`)} title={t(`theme_${name}`)} aria-pressed={ready && mode === name} onClick={() => update(() => name)} className={cn("grid size-8 place-items-center rounded-full text-muted-foreground transition-colors hover:text-foreground", ready && mode === name && "bg-subtle text-foreground")}><Icon aria-hidden className="size-4" /></button>; })}
    </div>
  );
}
