import { useState } from "react";
import { cn } from "@/lib/cn";

export interface ColorInputProps {
  label: string;
  hexLabel?: string;
  /** "#1F6C9F". */
  value: string;
  onValueChange: (value: string) => void;
  /** Colors to pick with one click. */
  swatches?: { name: string; color: string }[];
}

/** A color, picked from the palette of the system, typed, or from the ones you offer. */
export function ColorInput({ label, value, onValueChange, swatches = [], hexLabel }: ColorInputProps) {
  const [draft, setDraft] = useState<string | null>(null);
  function type(text: string) {
    const full = text.startsWith("#") ? text : `#${text}`;
    if (/^#[0-9a-f]{6}$/i.test(full)) { setDraft(null); onValueChange(full.toUpperCase()); } else setDraft(text);
  }
  return (
    <div role="group" aria-label={label} className="flex flex-col gap-3">
      <div className="flex h-10 items-center gap-2 rounded-md border border-input bg-card px-2 focus-within:border-primary focus-within:ring-3 focus-within:ring-primary/25">
        <input type="color" aria-label={label} value={value} onChange={(event) => onValueChange(event.target.value.toUpperCase())} className="size-7 shrink-0 cursor-pointer rounded-sm border border-border bg-transparent p-0 [&::-webkit-color-swatch]:border-0 [&::-webkit-color-swatch-wrapper]:p-0" />
        <input aria-label={hexLabel ?? `${label}, #`} value={draft ?? value} maxLength={7} spellCheck={false} onChange={(event) => type(event.target.value)} onBlur={() => setDraft(null)} className="min-w-0 flex-1 bg-transparent font-mono text-sm text-foreground outline-none" />
      </div>
      {swatches.length > 0 && <div className="flex flex-wrap gap-2">{swatches.map(({ name, color }) => <button key={color} type="button" aria-label={name} title={name} aria-pressed={color.toUpperCase() === value.toUpperCase()} onClick={() => onValueChange(color.toUpperCase())} className={cn("size-8 rounded-full border border-border", color.toUpperCase() === value.toUpperCase() && "ring-2 ring-foreground ring-offset-2 ring-offset-card")} style={{ backgroundColor: color }} />)}</div>}
    </div>
  );
}
