/**
 * Talks to agents with AG-UI, an open protocol (https://docs.ag-ui.com). Covers text, tools, errors and approvals.
 * Events it does not know are ignored, as the protocol asks.
 */
export interface Interrupt {
  id: string;
  reason: string;
  message?: string;
  toolCallId?: string;
  responseSchema?: { properties?: Record<string, unknown> };
  /** ISO date and time. */
  expiresAt?: string;
}
export type Resume = { interruptId: string; status: "resolved"; payload: unknown } | { interruptId: string; status: "cancelled" };

interface ToolCall { id: string; type: "function"; function: { name: string; arguments: string } }
export type AgentMessage =
  | { id: string; role: "user"; content: string }
  | { id: string; role: "assistant"; content?: string; toolCalls?: ToolCall[] }
  | { id: string; role: "tool"; toolCallId: string; content: string };

export interface RunInput {
  threadId: string;
  runId: string;
  messages: AgentMessage[];
  tools: [];
  context: [];
  state: Record<string, never>;
  forwardedProps: Record<string, never>;
  resume?: Resume[];
}

export type AgentEvent =
  | { type: "TEXT_MESSAGE_START"; messageId: string; role?: string }
  | { type: "TEXT_MESSAGE_CONTENT"; messageId: string; delta: string }
  | { type: "TEXT_MESSAGE_CHUNK"; messageId?: string; role?: string; delta?: string }
  | { type: "TOOL_CALL_START"; toolCallId: string; toolCallName: string }
  | { type: "TOOL_CALL_ARGS"; toolCallId: string; delta: string }
  | { type: "TOOL_CALL_CHUNK"; toolCallId?: string; toolCallName?: string; delta?: string }
  | { type: "TOOL_CALL_RESULT"; toolCallId: string; content: string }
  | { type: "MESSAGES_SNAPSHOT"; messages: AgentMessage[] }
  | { type: "RUN_FINISHED"; outcome?: { type: "success" } | { type: "interrupt"; interrupts: Interrupt[] } }
  | { type: "RUN_ERROR"; message: string };

/** Answers one input with a stream of events. */
export type Agent = (input: RunInput, signal: AbortSignal) => AsyncIterable<AgentEvent>;

export type TextEntry = { kind: "text"; id: string; role: "user" | "assistant"; text: string };
export type ToolEntry = { kind: "tool"; id: string; name: string; args: string; result?: string };
export type Entry = TextEntry | ToolEntry;

/** What the person sees after one more event. */
export function addEvent(entries: Entry[], event: AgentEvent): Entry[] {
  const change = (id: string, edit: (entry: Entry) => Entry) => entries.map((entry) => (entry.id === id ? edit(entry) : entry));
  const text = (id: string, delta: string): Entry[] => (entries.some((entry) => entry.id === id) ? change(id, (entry) => (entry.kind === "text" ? { ...entry, text: entry.text + delta } : entry)) : [...entries, { kind: "text", id, role: "assistant", text: delta }]);
  const tool = (id: string, name: string, delta: string): Entry[] => (entries.some((entry) => entry.id === id) ? change(id, (entry) => (entry.kind === "tool" ? { ...entry, args: entry.args + delta } : entry)) : [...entries, { kind: "tool", id, name, args: delta }]);
  // A chunk without an id belongs to the last one of its kind.
  const last = (kind: Entry["kind"]) => entries.findLast((entry) => entry.kind === kind)?.id;
  switch (event.type) {
    case "TEXT_MESSAGE_CONTENT":
      return text(event.messageId, event.delta);
    case "TEXT_MESSAGE_CHUNK": {
      const id = event.messageId ?? last("text");
      return id && event.delta && (event.role ?? "assistant") === "assistant" ? text(id, event.delta) : entries;
    }
    case "TOOL_CALL_START":
      return tool(event.toolCallId, event.toolCallName, "");
    case "TOOL_CALL_ARGS":
      return tool(event.toolCallId, "", event.delta);
    case "TOOL_CALL_CHUNK": {
      const id = event.toolCallId ?? last("tool");
      return id ? tool(id, event.toolCallName ?? "", event.delta ?? "") : entries;
    }
    case "TOOL_CALL_RESULT":
      return change(event.toolCallId, (entry) => (entry.kind === "tool" ? { ...entry, result: event.content } : entry));
    case "MESSAGES_SNAPSHOT":
      return fromMessages(event.messages);
    default:
      return entries;
  }
}

function fromMessages(messages: AgentMessage[]): Entry[] {
  const results = new Map(messages.flatMap((message) => (message.role === "tool" ? [[message.toolCallId, message.content] as const] : [])));
  return messages.flatMap((message): Entry[] => {
    if (message.role !== "user" && message.role !== "assistant") return [];
    const text: Entry[] = typeof message.content === "string" && message.content ? [{ kind: "text", id: message.id, role: message.role, text: message.content }] : [];
    const calls = message.role === "assistant" ? message.toolCalls ?? [] : [];
    return [...text, ...calls.map(({ id, function: { name, arguments: args } }): Entry => ({ kind: "tool", id, name, args, result: results.get(id) }))];
  });
}

/** `waiting`: calls that an approval holds. Other calls without a result were stopped, and models refuse those. */
export function toMessages(entries: Entry[], waiting: string[] = []): AgentMessage[] {
  return entries.flatMap((entry): AgentMessage[] => {
    if (entry.kind === "text") return [{ id: entry.id, role: entry.role, content: entry.text }];
    if (entry.result === undefined && !waiting.includes(entry.id)) return [];
    return [
      { id: `${entry.id}-call`, role: "assistant", toolCalls: [{ id: entry.id, type: "function", function: { name: entry.name, arguments: entry.args } }] },
      ...(entry.result === undefined ? [] : [{ id: `${entry.id}-result`, role: "tool" as const, toolCallId: entry.id, content: entry.result }]),
    ];
  });
}

/** Reads a stream of server-sent events, wherever the network cuts it. */
export async function* readEvents(body: ReadableStream<Uint8Array>): AsyncGenerator<AgentEvent> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      buffer += done ? `${decoder.decode()}\n\n` : decoder.decode(value, { stream: true });
      const blocks = buffer.split(/\r?\n\r?\n/);
      buffer = blocks.pop()!;
      for (const block of blocks) {
        const data = block.split(/\r?\n/).filter((line) => line.startsWith("data:")).map((line) => line.slice(5).trimStart()).join("\n");
        if (data) yield JSON.parse(data);
      }
      if (done) return;
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
}

/** An agent behind an AG-UI address of your server. Keep model keys on the server: everything here is visible to visitors. */
export const connect = (url: string): Agent => async function* (input, signal) {
  const response = await fetch(url, { method: "POST", headers: { "content-type": "application/json", accept: "text/event-stream" }, body: JSON.stringify(input), signal });
  if (!response.ok || !response.body || !response.headers.get("content-type")?.includes("text/event-stream")) throw new Error(`The agent did not answer (${response.status})`);
  yield* readEvents(response.body);
};
