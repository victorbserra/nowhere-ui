import { useRef, useState } from "react";
import { ArrowCounterClockwiseIcon, ShuffleIcon, StarIcon } from "@phosphor-icons/react";
import { Button } from "@/ui/button/button";
import { Drawer } from "@/ui/drawer/drawer";
import { useWide } from "./use-wide";
import { Popover } from "@/ui/popover/popover";
import { CopyButton } from "@/ui/copy-button/copy-button";
import { ColorInput } from "@/ui/color-input/color-input";
import { ColorWheel, wheelPoint } from "@/ui/color-wheel/color-wheel";
import { contrast, fromOklch, readable, toOklch } from "../../composer/color.mjs";
import type { DesignTheme } from "../../composer/design.mjs";
import { harmonies, harmonize, matched, wheels, type Harmony } from "./harmony";
import { useWords } from "./i18n";

function Diagram({ mode }: { mode: Harmony }) {
  const dots = wheels[mode].map((offset, i) => wheelPoint(offset, mode === "Monochromatic" ? 36 - i * 14 : 36));
  const line = mode === "Analogous" ? [dots[1], [50, 50], dots[0], [50, 50], dots[2]] : dots;
  return <svg viewBox="0 0 100 100" aria-hidden className="size-full">
    <circle cx="50" cy="50" r="36" fill="none" stroke="currentColor" strokeOpacity=".15" strokeWidth="11" />
    <polyline points={(mode === "Analogous" ? line : [...line, line[0]]).map(p => p.join(",")).join(" ")} fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinejoin="round" />
    {dots.map(([cx, cy], i) => <circle key={i} cx={cx} cy={cy} r="6.5" fill="currentColor" />)}
  </svg>;
}

const describe = (hex: string) => {
  const { l, c, h } = toOklch(hex);
  return { h: c < .001 ? 0 : h, l, radius: c < .001 ? 0 : Math.min(1, c / gamut(l, h)) };
};
const gamut = (l: number, h: number) => Math.max(.001, toOklch(fromOklch({ l, h, c: .33 })).c);

export function HarmonyPanel({ theme, apply }: { theme?: DesignTheme; apply: (next: DesignTheme) => void }) {
  const { t } = useWords();
  const [seed, setSeed] = useState(theme?.primary ?? "#1F6C9F");
  const [point, position] = useState(() => describe(seed));
  const [mode, setMode] = useState<Harmony>(() => matched(theme)?.mode ?? "Analogous");
  const [original] = useState(() => ({ ...theme }));
  const [hovered, hover] = useState<Harmony>();
  const pointer = useRef(false);
  const last = useRef(0);
  const { primary, colors, swatches } = harmonize(seed, mode);
  function update(next: string, scheme: Harmony, coords = describe(next)) {
    setSeed(next); setMode(scheme); position(coords);
    if (pointer.current && performance.now() - last.current < 80) return;
    last.current = performance.now();
    const palette = harmonize(next, scheme);
    apply({ ...theme, primary: palette.primary, colors: palette.colors });
  }
  function adjust(h: number, radius: number, l?: number) {
    const light = l ?? Math.min(.96, Math.max(.12, point.l));
    update(fromOklch({ h, c: radius * gamut(light, h), l: light }), mode, { h, radius, l: light });
  }
  const finish = () => {
    if (!pointer.current) return;
    pointer.current = false;
    update(seed, mode, point);
  };
  const offsets = [...new Set(wheels[mode])];
  const ramp = (color: (v: number) => string) => "linear-gradient(to right," + Array.from({ length: 11 }, (_, i) => color(i / 10)).join(",") + ")";
  const tone = (l: number, r: number) => fromOklch({ h: point.h, l, c: r * gamut(l, point.h) });
  const slider = (label: string, value: number, min: number, max: number, change: (next: number) => void, background: string) =>
    <label className="block text-xs">
      <span className="flex flex-wrap justify-between gap-1">{label}<span className="text-muted-foreground tabular-nums">{Math.round(value * 100)}%</span></span>
      <input type="range" min={min} max={max} aria-label={label} value={Math.round(value * 100)} onChange={e => change(Number(e.target.value) / 100)}
        className="my-2 block h-3 w-full cursor-pointer appearance-none rounded-full border border-border accent-primary" style={{ background }} />
    </label>;
  return <div className="flex flex-col gap-2 text-sm">
    <div className="flex flex-wrap items-center justify-between gap-1">
      <strong>{t("Color harmony")}</strong>
      <span className="text-muted-foreground" aria-live="polite">{t(hovered ?? mode)}</span>
    </div>
    <div role="group" aria-label={t("Color harmony")} className="grid grid-cols-7 gap-1.5 sm:max-w-[26rem]" onMouseLeave={() => hover(undefined)}>
      {harmonies.map(key => <button type="button" key={key} aria-label={t(key)} title={t(key)} aria-pressed={mode === key}
        onMouseEnter={() => hover(key)} onClick={() => update(seed, key, point)}
        className="aspect-square min-w-0 cursor-pointer rounded-md border border-transparent bg-subtle p-1 text-muted-foreground hover:border-border hover:text-foreground aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-primary">
        <Diagram mode={key} />
      </button>)}
    </div>
    <div className="grid grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)] items-center gap-3"
      onPointerDown={e => { if (e.target instanceof HTMLInputElement && e.target.type === "range" || (e.target as Element).closest('[role="slider"]')) { pointer.current = true; last.current = -100; } }}
      onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish}>
      <ColorWheel label={t("Hue")} hue={point.h} radius={point.radius} offsets={offsets} colors={[seed, ...swatches.slice(1)]} onValueChange={adjust} />
      <div className="min-w-0 space-y-2">
        <div className="space-y-1">
          <div className="flex justify-between gap-1 text-xs font-medium">{t("Base color")}<span className="text-muted-foreground tabular-nums">{Math.round(point.h) % 360}°</span></div>
          <ColorInput label={t("Base color")} hexLabel="HEX" value={seed.toUpperCase()} onValueChange={hex => update(hex.toLowerCase(), mode)} />
        </div>
        {slider(t("Chroma"), point.radius, 0, 100, value => adjust(point.h, value), ramp(r => tone(point.l, r)))}
        {slider(t("Lightness"), point.l, 0, 100, value => adjust(point.h, point.radius, value), ramp(l => tone(l, point.radius)))}
      </div>
    </div>
    <div>
      <div className="mb-1 flex flex-wrap items-center justify-between gap-1">
        <strong>{t("Palette")}</strong>
        <div className="flex items-center gap-1">
          <Button size="sm" tone="quiet" className="px-1.5" onClick={() => {
            const h = (point.h + 45 + Math.floor(Math.random() * 271)) % 360;
            adjust(h, .65 + .3 * Math.random(), .45 + .1 * Math.random());
          }}><ShuffleIcon aria-hidden />{t("Shuffle palette")}</Button>
          <Button size="sm" tone="quiet" className="size-8 px-0" title={t("Restore previous palette")} aria-label={t("Restore previous palette")} onClick={() => {
            const base = original.primary ?? "#1F6C9F";
            setSeed(base); position(describe(base)); setMode(matched(original)?.mode ?? "Analogous"); apply(original);
          }}><ArrowCounterClockwiseIcon aria-hidden /></Button>
          <CopyButton label={t("Copy colors")} text={swatches.map(hex => hex.toUpperCase()).join(", ")} />
        </div>
      </div>
      <div role="group" aria-label={t("Palette")} className="flex overflow-hidden rounded-lg border border-border">
        {swatches.map((hex, i) => <button key={i} type="button" onClick={() => update(hex, mode)}
          aria-label={t(i ? "Use {hex} as base" : "Primary {hex}", { hex: hex.toUpperCase() })}
          title={t(i ? "Use {hex} as base" : "Primary {hex}", { hex: hex.toUpperCase() })}
          className="flex h-14 min-w-0 flex-1 cursor-pointer flex-col items-center justify-between py-1.5 font-mono text-[11px] sm:text-xs font-semibold focus-visible:-outline-offset-4"
          style={{ background: hex, color: readable(hex) }}>
          {i === 0 ? <StarIcon className="size-4" aria-hidden weight="fill" /> : <span />}
          {hex.toUpperCase()}
        </button>)}
      </div>
      <p className="mt-1.5 text-xs text-muted-foreground">{t("Pick a swatch to make it the base.")}</p>
    </div>
    {primary.toLowerCase() !== seed.toLowerCase() && <p className="text-xs text-muted-foreground">{t("The primary color was darkened for readable links.")}</p>}
    <div className="grid grid-cols-2 gap-2">
      {([colors.light, colors.dark]).map((side, i) => <div key={i} className="rounded-md border p-2 text-xs" style={{ background: side.background, color: side.foreground, borderColor: side.border }}>
        <div className="flex flex-wrap items-center justify-between gap-1">
          <strong>{t(i ? "In the dark" : "In the light")}</strong>
          <span title={t("Background contrast")} className="tabular-nums" style={{color: side.muted}}>{contrast(side.foreground, side.background).toFixed(1)}:1</span>
        </div>
        <div aria-hidden className="mt-1.5 flex items-end gap-2 rounded-md border px-2 py-1.5" style={{ background: side.card, borderColor: side.border }}>
          <div className="flex flex-1 flex-col gap-1">
            <span className="h-1 w-3/4 rounded-full" style={{background: side.foreground}} />
            <span className="h-1 w-full rounded-full" style={{background: side.border}} />
            <span className="mt-1 h-2 w-2/3 rounded-full" style={{background: primary}} />
          </div>
          <div className="flex h-8 w-2/5 items-end gap-0.5">
            {[40, 72, 56, 100].map((height, j) => <span key={height} className="flex-1 rounded-t-sm" style={{height: height + "%", background: swatches[j % swatches.length]}} />)}
          </div>
        </div>
      </div>)}
    </div>
  </div>;
}

export const wheelIcon = "conic-gradient(#f45,#fa3,#ed4,#3b7,#5cf,#65f,#c5f,#f45)";

export function HarmonyPicker(props: { theme?: DesignTheme; apply: (next: DesignTheme) => void }) {
  const { t } = useWords();
  const desktop = useWide("desktop");
  const title = t("Color harmony");
  const trigger = <Button size="sm"><span aria-hidden className="size-4 rounded-full border border-border" style={{ background: wheelIcon }} />{title}</Button>;
  if (!desktop) {
    return <Drawer title={t("Colors")} side="bottom" trigger={trigger}>
      <div className="mx-auto w-full max-w-md pb-[env(safe-area-inset-bottom,0px)]">
        <HarmonyPanel {...props} />
      </div>
    </Drawer>;
  }
  return <Popover label={title} className="w-[24rem] p-3" trigger={trigger}>
    <HarmonyPanel {...props} />
  </Popover>;
}
