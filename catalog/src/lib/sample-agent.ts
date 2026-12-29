import type { Agent, AgentEvent } from "@/lib/agent";

const ORDERS = [
  { order: "1041", customer: "Acme Foods", status: "Late", total: 1840.5 },
  { order: "1057", customer: "Birch Labs", status: "Late", total: 920 },
  { order: "1062", customer: "Harbor Works", status: "Late", total: 3115.9 },
];

/** Written answers, to show the screen working. There is no AI here. Replace it with `connect` from "@/lib/agent". */
export const sampleAgent: Agent = async function* ({ messages, resume, runId }, signal) {
  const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
  async function* say(text: string): AsyncGenerator<AgentEvent> {
    for (const delta of text.match(/\S+\s*|\s+/g) ?? []) {
      if (signal.aborted) return;
      await pause(20);
      yield { type: "TEXT_MESSAGE_CONTENT", messageId: `${runId}-text`, delta };
    }
  }
  const question = messages.findLast((message) => message.role === "user")?.content?.toLowerCase() ?? "";
  const call = `${runId}-call`;

  if (resume) {
    const waiting = messages.findLast((message) => message.role === "assistant" && message.toolCalls);
    const approved = resume.every((entry) => entry.status === "resolved" && (entry.payload as { approved?: boolean }).approved === true);
    const toolCallId = waiting?.role === "assistant" ? waiting.toolCalls![0].id : "";
    yield { type: "TOOL_CALL_RESULT", toolCallId, content: approved ? "Sample only: no message was sent." : "Refused by the person." };
    yield* say(approved ? "Approved. This is a sample, so **nothing was sent**." : "All right, nothing was sent.");
  } else if (/remind|send|message/.test(question)) {
    yield* say("I wrote a reminder. Please check it before it goes out.");
    yield { type: "TOOL_CALL_START", toolCallId: call, toolCallName: "send_reminder" };
    yield { type: "TOOL_CALL_ARGS", toolCallId: call, delta: JSON.stringify({ to: "Acme Foods", text: "Order 1041 is late. Can we help?" }) };
    yield { type: "RUN_FINISHED", outcome: { type: "interrupt", interrupts: [{ id: `${runId}-ask`, reason: "tool_call", toolCallId: call, message: "Send this reminder to Acme Foods?", responseSchema: { properties: { approved: { type: "boolean" } } } }] } };
    return;
  } else if (/late|order/.test(question)) {
    yield { type: "TOOL_CALL_START", toolCallId: call, toolCallName: "find_orders" };
    yield { type: "TOOL_CALL_ARGS", toolCallId: call, delta: JSON.stringify({ status: "Late" }) };
    await pause(500);
    yield { type: "TOOL_CALL_RESULT", toolCallId: call, content: JSON.stringify(ORDERS) };
    yield* say("Three orders are late. The largest is **1062**, from Harbor Works.\n\n| Order | Customer |\n|---|---|\n| 1041 | Acme Foods |\n| 1057 | Birch Labs |\n| 1062 | Harbor Works |\n\nOpen the result to see all columns.");
  } else {
    yield* say("This is a sample with written answers. Ask about **late orders**, or ask me to **send a reminder**.");
  }
  yield { type: "RUN_FINISHED", outcome: { type: "success" } };
};
