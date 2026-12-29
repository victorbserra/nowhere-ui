import { useRef, type ClipboardEvent, type KeyboardEvent } from "react";
import { cn } from "@/lib/cn";
import { useLocale } from "@/lib/locale";

export interface CodeInputProps {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  /** Called when the last digit is in. */
  onComplete?: (value: string) => void;
  length?: number;
  disabled?: boolean;
  invalid?: boolean;
}

/** The code that arrives by email or phone. Can be pasted whole, and the phone offers it. */
export function CodeInput({ label, value, onValueChange, onComplete, length = 6, disabled, invalid }: CodeInputProps) {
  const { t } = useLocale();
  const boxes = useRef<(HTMLInputElement | null)[]>([]);
  function put(at: number, typed: string) {
    const digits = typed.replace(/\D/g, "");
    if (!digits) return;
    const start = Math.min(at, value.length);
    const next = (value.slice(0, start) + digits + value.slice(start + digits.length)).slice(0, length);
    onValueChange(next);
    boxes.current[Math.min(start + digits.length, length - 1)]?.focus();
    if (next.length === length) onComplete?.(next);
  }
  function press(event: KeyboardEvent, at: number) {
    const move = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (move) { event.preventDefault(); boxes.current[at + move]?.focus(); }
    if (event.key === "Backspace") {
      event.preventDefault();
      const gone = value[at] ? at : at - 1;
      onValueChange(value.slice(0, Math.max(0, gone)) + value.slice(gone + 1));
      boxes.current[Math.max(0, gone)]?.focus();
    }
  }
  return (
    <div role="group" aria-label={label} dir="ltr" className="flex gap-2" onPaste={(event: ClipboardEvent) => { event.preventDefault(); put(0, event.clipboardData.getData("text")); }}>
      {Array.from({ length }, (_, at) => (
        <input key={at} ref={(box) => { boxes.current[at] = box; }} aria-label={t("digitOf", { n: at + 1, total: length })} aria-invalid={invalid || undefined} inputMode="numeric" autoComplete={at === 0 ? "one-time-code" : "off"} disabled={disabled} value={value[at] ?? ""} onFocus={(event) => event.target.select()} onChange={(event) => { const { value: typed } = event.target; put(at, typed.length === 2 && value[at] ? typed.replace(value[at], "") : typed); }} onKeyDown={(event) => press(event, at)} className={cn("h-12 w-full max-w-11 min-w-0 rounded-md border border-input bg-card text-center text-lg font-semibold text-foreground outline-none focus:border-primary focus:ring-3 focus:ring-primary/25 aria-invalid:border-danger disabled:opacity-50", length === 6 && at === 3 && "ms-3")} />
      ))}
    </div>
  );
}
