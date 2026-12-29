import { XIcon } from "@phosphor-icons/react";
import { useId, useRef, useState } from "react";
import { useLocale } from "@/lib/locale";

export interface TagsInputProps {
  label: string;
  value: string[];
  onValueChange: (value: string[]) => void;
  placeholder?: string;
  /** Offered while typing. Others are accepted too. */
  suggestions?: string[];
  max?: number;
}

/** Several short words. Enter or a comma adds one, and Backspace takes the last. */
export function TagsInput({ label, value, onValueChange, placeholder, suggestions, max = 20 }: TagsInputProps) {
  const { t } = useLocale();
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState("");
  function add(text: string) {
    const found = text.split(",").map((part) => part.trim()).filter(Boolean);
    const next = [...value];
    for (const tag of found) if (next.length < max && !next.some((one) => one.toLowerCase() === tag.toLowerCase())) next.push(tag);
    if (next.length !== value.length) onValueChange(next);
    setDraft("");
  }
  return (
    <div className="flex min-h-10 flex-wrap items-center gap-1.5 rounded-md border border-input bg-card p-1.5 text-sm focus-within:border-primary focus-within:ring-3 focus-within:ring-primary/25" onClick={(event) => { if (event.target === event.currentTarget) input.current?.focus(); }}>
      {value.map((tag) => <span key={tag} className="inline-flex items-center gap-1 rounded-sm bg-primary/12 ps-2 text-foreground">{tag}<button type="button" aria-label={t("removeItem", { name: tag })} onClick={() => { onValueChange(value.filter((one) => one !== tag)); input.current?.focus(); }} className="grid size-6 place-items-center text-muted-foreground hover:text-foreground"><XIcon aria-hidden className="size-3" /></button></span>)}
      <input ref={input} aria-label={label} list={suggestions && id} disabled={value.length >= max} placeholder={value.length ? undefined : placeholder} value={draft} onChange={(event) => (event.target.value.includes(",") ? add(event.target.value) : setDraft(event.target.value))} onBlur={() => add(draft)} onKeyDown={(event) => { if (event.key === "Enter" && draft.trim()) { event.preventDefault(); add(draft); } if (event.key === "Backspace" && !draft && value.length) onValueChange(value.slice(0, -1)); }} className="h-7 min-w-24 flex-1 bg-transparent px-1.5 text-foreground outline-none placeholder:text-muted-foreground" />
      {suggestions && <datalist id={id}>{suggestions.filter((one) => !value.includes(one)).map((one) => <option key={one} value={one} />)}</datalist>}
    </div>
  );
}
