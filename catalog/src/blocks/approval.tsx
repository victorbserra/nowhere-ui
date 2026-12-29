import { useEffect, useRef, useState } from "react";
import type { Entry, Interrupt, Resume } from "@/lib/agent";
import { useLocale } from "@/lib/locale";
import { Button } from "@/ui/button/button";
import { prettyJson } from "@/ui/tool-call/tool-call";

export interface ApprovalProps {
  interrupts: Interrupt[];
  /** Where the call behind each decision is, to show exactly what will run. */
  entries: Entry[];
  /** Receives all answers together, after the last decision. */
  onAnswer: (resume: Resume[]) => void;
}

/** Yes or no is all this block can answer. It never answers by itself. */
const canDecide = ({ reason, responseSchema }: Interrupt) => (responseSchema?.properties ? "approved" in responseSchema.properties : reason === "tool_call" || reason === "confirmation");

export function Approval({ interrupts, entries, onAnswer }: ApprovalProps) {
  const { t, locale } = useLocale();
  const [answers, setAnswers] = useState<Record<string, Resume>>({});
  const [now, setNow] = useState(() => Date.now());
  const area = useRef<HTMLDivElement>(null);
  useEffect(() => { area.current?.focus(); }, []);
  useEffect(() => {
    const clock = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(clock);
  }, []);

  function decide(id: string, answer: Resume) {
    const next = { ...answers, [id]: answer };
    setAnswers(next);
    if (interrupts.every((interrupt) => next[interrupt.id])) onAnswer(interrupts.map((interrupt) => next[interrupt.id]));
  }

  return (
    <div ref={area} tabIndex={-1} role="group" aria-label={t("approvalTitle")} className="flex flex-col gap-3 outline-none">
      {interrupts.map((interrupt) => {
        const { id, message, toolCallId, expiresAt } = interrupt;
        const call = entries.find((entry) => entry.kind === "tool" && entry.id === toolCallId);
        const expired = expiresAt !== undefined && Date.parse(expiresAt) <= now;
        const answer = answers[id];
        const yes = answer?.status === "resolved" && (answer.payload as { approved: boolean }).approved;
        return (
          <section key={id} aria-label={message ?? t("approvalTitle")} className="flex flex-col gap-3 rounded-lg border border-warning bg-card p-4 text-sm text-foreground">
            <p className="font-medium">{message ?? t("approvalTitle")}</p>
            {call?.kind === "tool" && (
              <div>
                <p className="text-xs text-muted-foreground">{call.name.replace(/_/g, " ")}</p>
                <pre tabIndex={0} className="mt-1 max-h-60 overflow-auto rounded-md bg-subtle p-3 font-mono text-xs break-words whitespace-pre-wrap">{prettyJson(call.args)}</pre>
              </div>
            )}
            {expiresAt && !expired && <p className="text-xs text-muted-foreground">{t("approvalExpires", { time: new Date(expiresAt).toLocaleString(locale) })}</p>}
            {expired ? <p className="text-danger">{t("approvalExpired")}</p>
              : answer ? <p role="status" className="text-muted-foreground">{t(yes ? "approved" : "refused")}</p>
              : canDecide(interrupt) ? (
                <div className="flex flex-wrap gap-2">
                  <Button tone="primary" onClick={() => decide(id, { interruptId: id, status: "resolved", payload: { approved: true } })}>{t("approve")}</Button>
                  <Button onClick={() => decide(id, { interruptId: id, status: "resolved", payload: { approved: false } })}>{t("refuse")}</Button>
                </div>
              ) : (
                <div className="flex flex-col items-start gap-2">
                  <p className="text-muted-foreground">{t("approvalUnknown")}</p>
                  <Button onClick={() => decide(id, { interruptId: id, status: "cancelled" })}>{t("cancel")}</Button>
                </div>
              )}
          </section>
        );
      })}
    </div>
  );
}
