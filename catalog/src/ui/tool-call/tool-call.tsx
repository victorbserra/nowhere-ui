import { CheckCircle, CircleNotch, HandPalm, MinusCircle } from "@phosphor-icons/react";
import { useLocale } from "@/lib/locale";
import { Button } from "@/ui/button/button";

export interface ToolCallProps {
  name: string;
  /** JSON text. */
  args: string;
  result?: string;
  status: "running" | "waiting" | "done" | "stopped";
  /** Shows the result somewhere with more room. */
  onOpen?: () => void;
}

const icons = { running: CircleNotch, waiting: HandPalm, done: CheckCircle, stopped: MinusCircle };

/** Easier to read when it is JSON. Otherwise, as it came. */
export function prettyJson(text: string) {
  try { return JSON.stringify(JSON.parse(text), null, 2); } catch { return text; }
}

export function ToolCall({ name, args, result, status, onOpen }: ToolCallProps) {
  const { t } = useLocale();
  const Icon = icons[status];
  const box = "max-h-60 overflow-auto rounded-md bg-subtle p-3 font-mono text-xs whitespace-pre-wrap break-words";
  return (
    <div className="flex items-start justify-between gap-3 rounded-lg panel p-3 text-sm">
      <details className="min-w-0 flex-1">
        <summary className="rounded-sm">
          <Icon aria-hidden className={`me-2 inline size-4 align-text-bottom ${status === "running" ? "animate-spin" : ""}`} />
          <span className="font-medium text-foreground">{name.replace(/_/g, " ")}</span> <span className="text-muted-foreground">{t(`tool_${status}`)}</span>
        </summary>
        <div className="mt-3 flex flex-col gap-2 text-foreground">
          <p className="text-xs text-muted-foreground">{t("toolInput")}</p>
          <pre tabIndex={0} className={box}>{prettyJson(args) || "–"}</pre>
          {result !== undefined && <><p className="text-xs text-muted-foreground">{t("toolResult")}</p><pre tabIndex={0} className={box}>{prettyJson(result) || "–"}</pre></>}
        </div>
      </details>
      {onOpen && result !== undefined && <Button size="sm" onClick={onOpen}>{t("openResult")}</Button>}
    </div>
  );
}
