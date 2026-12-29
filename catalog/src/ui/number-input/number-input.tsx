import { MinusIcon, PlusIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { cn } from "@/lib/cn";
import { useLocale } from "@/lib/locale";

export interface NumberInputProps {
  label: string;
  value: number;
  onValueChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  size?: "small" | "normal";
  disabled?: boolean;
}

/** A small amount, with buttons to add and take. What is typed counts when the person leaves the field. */
export function NumberInput({ label, value, onValueChange, min = 0, max = Number.MAX_SAFE_INTEGER, step = 1, size = "normal", disabled }: NumberInputProps) {
  const { t } = useLocale();
  const [draft, setDraft] = useState<string | null>(null);
  const change = (next: number) => { setDraft(null); if (Number.isFinite(next)) onValueChange(Math.min(max, Math.max(min, next))); };
  // Decimals such as 0.1 + 0.2 would show their error.
  const by = (amount: number) => change(Number((value + amount).toFixed(6)));
  const button = "grid h-full w-9 shrink-0 place-items-center text-muted-foreground hover:bg-subtle hover:text-foreground disabled:opacity-40 [&_svg]:size-3.5";
  return (
    <div role="group" aria-label={label} className={cn("inline-flex w-fit items-center overflow-hidden rounded-md border border-input bg-card focus-within:border-primary focus-within:ring-3 focus-within:ring-primary/25", size === "small" ? "h-8 text-xs" : "h-10 text-sm")}>
      <button type="button" aria-label={t("decrease", { name: label })} disabled={disabled || value <= min} onClick={() => by(-step)} className={button}><MinusIcon aria-hidden weight="bold" /></button>
      <input aria-label={label} inputMode="decimal" disabled={disabled} value={draft ?? String(value)} onChange={(event) => setDraft(event.target.value)} onBlur={() => { if (draft !== null) change(draft.trim() === "" ? value : Number(draft.replace(",", "."))); }} onKeyDown={(event) => { const amount = { ArrowUp: step, ArrowDown: -step }[event.key]; if (amount) { event.preventDefault(); by(amount); } if (event.key === "Enter") event.currentTarget.blur(); }} className="h-full w-11 bg-transparent text-center text-foreground tabular-nums outline-none" />
      <button type="button" aria-label={t("increase", { name: label })} disabled={disabled || value >= max} onClick={() => by(step)} className={button}><PlusIcon aria-hidden weight="bold" /></button>
    </div>
  );
}
