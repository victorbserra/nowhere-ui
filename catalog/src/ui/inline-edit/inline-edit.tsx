import { CheckIcon, PencilSimpleIcon, XIcon } from "@phosphor-icons/react";
import { useRef, useState } from "react";
import { useLocale } from "@/lib/locale";
import { Button } from "@/ui/button/button";
import { Input } from "@/ui/input/input";

export interface InlineEditProps {
  label: string;
  value: string;
  /** When it fails, the message is shown and nothing typed is lost. */
  onSave: (value: string) => void | Promise<void>;
}

/** Changes one text where it is, without opening a form. Enter saves and Escape gives up. */
export function InlineEdit({ label, value, onSave }: InlineEditProps) {
  const { t } = useLocale();
  const [draft, setDraft] = useState<string | null>(null);
  const [state, setState] = useState<{ busy?: boolean; problem?: string }>({});
  const opener = useRef<HTMLButtonElement>(null);
  function close() { setDraft(null); setState({}); requestAnimationFrame(() => opener.current?.focus()); }
  async function save() {
    const text = draft!.trim();
    if (!text) return setState({ problem: t("required") });
    if (text === value) return close();
    setState({ busy: true });
    try { await onSave(text); close(); } catch (error) { setState({ problem: error instanceof Error ? error.message : String(error) }); }
  }
  if (draft === null) return <button ref={opener} type="button" onClick={() => setDraft(value)} className="group -mx-2 inline-flex max-w-full items-center gap-2 rounded-md px-2 py-1 text-start text-foreground hover:bg-subtle"><span className="truncate">{value}</span><PencilSimpleIcon aria-hidden className="size-3.5 shrink-0 text-muted-foreground" /><span className="sr-only">{t("editItem", { name: label })}</span></button>;
  return (
    <form onSubmit={(event) => { event.preventDefault(); void save(); }} onKeyDown={(event) => { if (event.key === "Escape") close(); }} className="flex flex-wrap items-center gap-2">
      <Input autoFocus aria-label={label} aria-invalid={state.problem ? true : undefined} value={draft} onChange={(event) => setDraft(event.target.value)} className="flex-1" />
      <Button type="submit" size="icon" tone="primary" loading={state.busy} aria-label={t("save")}><CheckIcon aria-hidden /></Button>
      <Button size="icon" tone="quiet" aria-label={t("cancel")} onClick={close}><XIcon aria-hidden /></Button>
      {state.problem && <p role="alert" className="w-full text-xs text-danger">{state.problem}</p>}
    </form>
  );
}
