import { useEffect, useRef } from "react";
import { Approval } from "@/blocks/approval";
import type { Assistant } from "@/lib/assistant";
import { useLocale } from "@/lib/locale";
import { Alert } from "@/ui/alert/alert";
import { Button } from "@/ui/button/button";
import { Message, type MessageFormat } from "@/ui/message/message";
import { Prompt } from "@/ui/prompt/prompt";
import { ToolCall } from "@/ui/tool-call/tool-call";

export interface ConversationProps {
  assistant: Assistant;
  /** First words, before any message. */
  greeting: string;
  /** Questions to start with. */
  suggestions?: string[];
  format?: MessageFormat;
  /** Receives the id of the tool call. */
  onOpenResult?: (id: string) => void;
}

export function Conversation({ assistant, greeting, suggestions = [], format, onOpenResult }: ConversationProps) {
  const { t } = useLocale();
  const { entries, interrupts, status, error, send, answer, retry, stop } = assistant;
  const running = status === "running";
  const area = useRef<HTMLDivElement>(null);
  const following = useRef(true);
  // Follows the answer, unless the person went up to read something.
  useEffect(() => { if (following.current && area.current) area.current.scrollTop = area.current.scrollHeight; }, [entries, interrupts, error]);
  const say = (text: string) => { following.current = true; void send(text); };
  const last = entries.at(-1);

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      <div ref={area} tabIndex={0} role="log" aria-label={t("conversation")} aria-busy={running} onScroll={({ currentTarget: { scrollHeight, scrollTop, clientHeight } }) => { following.current = scrollHeight - scrollTop - clientHeight < 40; }} className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-1">
        {!entries.length && (
          <div className="m-auto flex max-w-md flex-col items-center gap-4 py-8 text-center">
            <p className="text-foreground">{greeting}</p>
            <div className="flex flex-wrap justify-center gap-2">{suggestions.map((text) => <Button key={text} className="h-auto min-h-10 py-2 whitespace-normal" onClick={() => say(text)}>{text}</Button>)}</div>
          </div>
        )}
        {entries.map((entry) => entry.kind === "text"
          ? <Message key={entry.id} role={entry.role} text={entry.text} format={format} />
          : <ToolCall key={entry.id} name={entry.name} args={entry.args} result={entry.result} status={entry.result !== undefined ? "done" : interrupts.some(({ toolCallId }) => toolCallId === entry.id) ? "waiting" : running ? "running" : "stopped"} onOpen={onOpenResult && (() => onOpenResult(entry.id))} />)}
        {running && last?.kind === "text" && last.role === "user" && <p role="status" className="text-sm text-muted-foreground">{t("thinking")}</p>}
        {!running && interrupts.length > 0 && <Approval key={interrupts.map(({ id }) => id).join()} interrupts={interrupts} entries={entries} onAnswer={answer} />}
        {error !== null && <Alert tone="danger" title={t("agentError")} action={interrupts.length ? undefined : <Button size="sm" onClick={retry}>{t("retry")}</Button>}>{error}</Alert>}
      </div>
      <Prompt onSend={say} onStop={stop} running={running} blocked={!running && interrupts.length ? t("approvalFirst") : undefined} />
    </div>
  );
}
