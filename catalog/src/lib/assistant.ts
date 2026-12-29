import { useEffect, useRef, useState } from "react";
import { addEvent, toMessages, type Agent, type Entry, type Interrupt, type Resume } from "@/lib/agent";

const newId = () => `${Date.now()}-${Math.random().toString(36).slice(2)}`;

/** One conversation. It lives in the page: reloading or leaving starts a new one. Define `agent` outside the component. */
export function useAssistant(agent: Agent) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [interrupts, setInterrupts] = useState<Interrupt[]>([]);
  const [status, setStatus] = useState<"idle" | "running">("idle");
  const [error, setError] = useState<string | null>(null);
  const thread = useRef(newId());
  const current = useRef<AbortController | null>(null);
  useEffect(() => () => current.current?.abort(), []);

  async function run(before: Entry[], waiting: Interrupt[] = [], resume?: Resume[]) {
    const request = new AbortController();
    current.current = request;
    setEntries(before);
    setStatus("running");
    setError(null);
    let now = before;
    let next: Interrupt[] | null = null;
    try {
      const input = { threadId: thread.current, runId: newId(), messages: toMessages(before, waiting.flatMap(({ toolCallId }) => toolCallId ?? [])), tools: [] as [], context: [] as [], state: {}, forwardedProps: {}, ...(resume ? { resume } : {}) };
      for await (const event of agent(input, request.signal)) {
        if (request.signal.aborted) return;
        if (event.type === "RUN_ERROR") throw new Error(event.message);
        if (event.type === "RUN_FINISHED") next = event.outcome?.type === "interrupt" ? event.outcome.interrupts : [];
        now = addEvent(now, event);
        setEntries(now);
      }
      if (request.signal.aborted) return;
      if (!next) throw new Error("The answer was cut off");
      setInterrupts(next);
    } catch (problem) {
      if (!request.signal.aborted) setError(problem instanceof Error ? problem.message : String(problem));
    } finally {
      if (current.current === request) setStatus("idle");
    }
  }

  return {
    entries,
    /** Decisions the agent waits for. While there is one, it takes no new message. */
    interrupts,
    status,
    error,
    send: (text: string) => run([...entries, { kind: "text", id: newId(), role: "user", text }]),
    /** The protocol wants the answers to all open decisions together. */
    answer: (resume: Resume[]) => run(entries, interrupts, resume),
    /** Asks for the last answer again. After a decision, the agent may have acted already: check before repeating. */
    retry: () => run(entries.slice(0, entries.findLastIndex((entry) => entry.kind === "text" && entry.role === "user") + 1)),
    stop() {
      current.current?.abort();
      setStatus("idle");
    },
    clear() {
      current.current?.abort();
      thread.current = newId();
      setEntries([]);
      setInterrupts([]);
      setError(null);
      setStatus("idle");
    },
  };
}
export type Assistant = ReturnType<typeof useAssistant>;
