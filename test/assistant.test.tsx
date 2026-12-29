// @vitest-environment jsdom
import "./setup";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { BulkActions } from "@/blocks/bulk-actions";
import { Conversation } from "@/blocks/conversation";
import { ToolResult } from "@/blocks/tool-result";
import { addEvent, connect, readEvents, toMessages, type Agent, type AgentEvent, type Entry, type RunInput } from "@/lib/agent";
import { useAssistant } from "@/lib/assistant";
import { sampleAgent } from "@/lib/sample-agent";
import { markdown } from "@/ui/message/markdown";
import { Table } from "@/ui/table/table";
import { filter } from "@/ui/table/filter";
import { select } from "@/ui/table/select";

afterEach(() => { vi.unstubAllGlobals(); });
const bytes = (parts: Uint8Array[]) => new ReadableStream<Uint8Array>({ start(control) { parts.forEach((part) => control.enqueue(part)); control.close(); } });
const all = async (events: AsyncIterable<AgentEvent>) => { const list: AgentEvent[] = []; for await (const event of events) list.push(event); return list; };
const FINISHED: AgentEvent = { type: "RUN_FINISHED" };
const ask = (id: string, more = {}) => ({ id, reason: "tool_call", toolCallId: "t1", message: `Allow ${id}?`, ...more });

test("reads the stream wherever it is cut, even inside a letter", async () => {
  const data = new TextEncoder().encode(': hello\n\nevent: x\r\ndata: {"type":"TEXT_MESSAGE_CONTENT","messageId":"1","delta":"João"}\r\n\r\ndata: {"type":"RUN_FINISHED"}');
  const whole = await all(readEvents(bytes([data])));
  expect(whole).toEqual([{ type: "TEXT_MESSAGE_CONTENT", messageId: "1", delta: "João" }, FINISHED]);
  expect(await all(readEvents(bytes([...data].map((byte) => new Uint8Array([byte])))))).toEqual(whole);
});

test("events become the conversation, and the conversation becomes messages again", () => {
  const events: AgentEvent[] = [
    { type: "TEXT_MESSAGE_START", messageId: "a", role: "assistant" }, { type: "TEXT_MESSAGE_CONTENT", messageId: "a", delta: "Hi " }, { type: "TEXT_MESSAGE_CHUNK", delta: "there" },
    { type: "TOOL_CALL_START", toolCallId: "t1", toolCallName: "find" }, { type: "TOOL_CALL_ARGS", toolCallId: "t1", delta: '{"a":' }, { type: "TOOL_CALL_CHUNK", delta: "1}" }, { type: "TOOL_CALL_RESULT", toolCallId: "t1", content: "ok" },
    { type: "SOMETHING_NEW" } as never,
  ];
  const entries = events.reduce(addEvent, [] as Entry[]);
  expect(entries).toEqual([{ kind: "text", id: "a", role: "assistant", text: "Hi there" }, { kind: "tool", id: "t1", name: "find", args: '{"a":1}', result: "ok" }]);
  expect(addEvent([], { type: "MESSAGES_SNAPSHOT", messages: toMessages(entries) })).toEqual(entries);
  const stopped: Entry[] = [{ kind: "tool", id: "t2", name: "find", args: "{}" }];
  expect(toMessages(stopped)).toEqual([]);
  expect(toMessages(stopped, ["t2"])).toHaveLength(1);
});

test("connect: posts the input, and refuses an answer that is not a stream", async () => {
  const fetch = vi.fn(async (_url: string, _options: RequestInit) => new Response('data: {"type":"RUN_FINISHED"}\n\n', { headers: { "content-type": "text/event-stream" } }));
  vi.stubGlobal("fetch", fetch);
  const input = { threadId: "t", messages: [] } as unknown as RunInput;
  expect(await all(connect("/api/agent")(input, new AbortController().signal))).toEqual([FINISHED]);
  expect(JSON.parse(fetch.mock.calls[0][1].body as string)).toEqual(input);
  vi.stubGlobal("fetch", async () => new Response("<html>", { status: 200, headers: { "content-type": "text/html" } }));
  await expect(all(connect("/api/agent")(input, new AbortController().signal))).rejects.toThrow("did not answer (200)");
});

/** Each run takes the next script. */
function show(...runs: AgentEvent[][]) {
  const inputs: RunInput[] = [];
  const agent: Agent = async function* (input) { inputs.push(input); yield* runs[inputs.length - 1]; };
  function Screen() { return <Conversation assistant={useAssistant(agent)} greeting="Hello" suggestions={["Find it"]} format={markdown} />; }
  render(<Screen />);
  return inputs;
}
const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const CALL: AgentEvent[] = [{ type: "TOOL_CALL_START", toolCallId: "t1", toolCallName: "send_it" }, { type: "TOOL_CALL_ARGS", toolCallId: "t1", delta: '{"to":"Acme"}' }];
const wait = (...interrupts: ReturnType<typeof ask>[]): AgentEvent => ({ type: "RUN_FINISHED", outcome: { type: "interrupt", interrupts } });

test("approval: shows what will run, blocks new messages, and answers everything together", async () => {
  const inputs = show([...CALL, wait(ask("one"), ask("two"))], [{ type: "TOOL_CALL_RESULT", toolCallId: "t1", content: "sent" }, FINISHED]);
  click("Find it");
  const one = await screen.findByRole("region", { name: "Allow one?" });
  expect(one.textContent).toContain('"to": "Acme"');
  fireEvent.change(screen.getByLabelText("Message"), { target: { value: "More" } });
  expect(screen.getByRole<HTMLButtonElement>("button", { name: "Send" }).disabled).toBe(true);
  fireEvent.click(within(one).getByRole("button", { name: "Approve" }));
  expect(inputs).toHaveLength(1);
  fireEvent.click(within(screen.getByRole("region", { name: "Allow two?" })).getByRole("button", { name: "Refuse" }));
  await waitFor(() => expect(screen.queryByRole("region")).toBeNull());
  expect(inputs[1].resume).toEqual([{ interruptId: "one", status: "resolved", payload: { approved: true } }, { interruptId: "two", status: "resolved", payload: { approved: false } }]);
  expect(inputs[1].threadId).toBe(inputs[0].threadId);
  expect(inputs[1].messages.at(-1)).toMatchObject({ role: "assistant", toolCalls: [{ id: "t1" }] });
});

test("approval: an expired one or an unknown kind never gets a yes", async () => {
  const inputs = show([...CALL, wait(ask("late", { expiresAt: "2020-01-01T00:00:00Z" }), ask("form", { responseSchema: { properties: { amount: {} } } }))]);
  click("Find it");
  expect(await screen.findByText(/time to decide is over/)).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Approve" })).toBeNull();
  click("Cancel");
  expect(inputs).toHaveLength(1);
});

test("an error keeps the question, and trying again does not repeat it", async () => {
  const inputs = show([{ type: "TEXT_MESSAGE_CONTENT", messageId: "x", delta: "Half" }, { type: "RUN_ERROR", message: "Model is away" }], [{ type: "TEXT_MESSAGE_CONTENT", messageId: "y", delta: "Whole" }, FINISHED]);
  click("Find it");
  expect(await screen.findByText("Model is away")).toBeTruthy();
  click("Try again");
  expect(await screen.findByText("Whole")).toBeTruthy();
  expect(screen.queryByText("Half")).toBeNull();
  expect(inputs[1].messages.map(({ role }) => role)).toEqual(["user"]);
});

test("a stream that ends without the end event is an error", async () => {
  show([{ type: "TEXT_MESSAGE_CONTENT", messageId: "x", delta: "Half" }]);
  click("Find it");
  expect(await screen.findByText("The answer was cut off")).toBeTruthy();
});

test("stop: nothing else arrives", async () => {
  let go = () => {};
  const agent: Agent = async function* () { yield { type: "TEXT_MESSAGE_CONTENT", messageId: "x", delta: "First" }; await new Promise<void>((resolve) => { go = resolve; }); yield { type: "TEXT_MESSAGE_CONTENT", messageId: "x", delta: " second" }; yield FINISHED; };
  function Screen() { return <Conversation assistant={useAssistant(agent)} greeting="Hello" suggestions={["Go"]} />; }
  render(<Screen />);
  click("Go");
  await screen.findByText("First");
  click("Stop");
  await act(async () => { go(); });
  expect(screen.getByText("First")).toBeTruthy();
  expect(screen.queryByRole("alert")).toBeNull();
  expect(screen.getByRole("button", { name: "Send" })).toBeTruthy();
});

test("Enter sends, Shift + Enter does not", async () => {
  const inputs = show([FINISHED]);
  const box = screen.getByLabelText("Message");
  fireEvent.change(box, { target: { value: " Hi " } });
  fireEvent.keyDown(box, { key: "Enter", shiftKey: true });
  expect(inputs).toHaveLength(0);
  fireEvent.keyDown(box, { key: "Enter" });
  await waitFor(() => expect(inputs[0].messages[0]).toMatchObject({ role: "user", content: "Hi" }));
});

test("Markdown never runs HTML, loads images or follows script links", () => {
  const Format = markdown;
  const { container } = render(<Format text={'<img src=x onerror=alert(1)> <script>alert(1)</script>\n\n![chart](https://evil.example/?q=secret) [bad](javascript:alert(1)) **bold**'} />);
  expect(container.querySelector("img, script")).toBeNull();
  expect(screen.getByText("bad").getAttribute("href") ?? "").not.toContain("javascript");
  expect(container.querySelector("strong")?.textContent).toBe("bold");
});

test("a result that is a list becomes a table, and the rest stays as text", () => {
  const entry = (result: string): Entry => ({ kind: "tool", id: "1", name: "find_orders", args: "", result });
  const { rerender } = render(<ToolResult title="Result" entry={entry('[{"order_id":1,"who":"A"},{"order_id":2,"late":true}]')} onClose={() => {}} />);
  expect(screen.getAllByRole("columnheader").map((head) => head.textContent)).toEqual(["order id", "who", "late"]);
  rerender(<ToolResult title="Result" entry={entry("plain words")} onClose={() => {}} />);
  expect(screen.queryByRole("table")).toBeNull();
  expect(screen.getByText("plain words")).toBeTruthy();
});

test("the sample says it sent nothing", async () => {
  const input = { runId: "r", messages: [{ id: "1", role: "user", content: "Send a reminder" }] } as unknown as RunInput;
  const events = await all(sampleAgent(input, new AbortController().signal));
  expect(events.at(-1)).toMatchObject({ type: "RUN_FINISHED", outcome: { type: "interrupt" } });
});

test("bulk: only reaches rows of the current search, and asks first", async () => {
  const rows = [{ rowId: "1", name: "Acme" }, { rowId: "2", name: "Birch" }];
  const remove = vi.fn(async (_ids: string[]) => {});
  render(<Table label="People" columns={[{ id: "name", label: "Name" }]} rows={rows} getRowId={(row) => row.rowId} features={FEATURES} selectionActions={(chosen) => <BulkActions count={chosen.length} choices={[{ id: "status", label: "Status", options: ["Paused"] }]} onSet={async () => {}} onRemove={() => remove(chosen.map(({ rowId }) => rowId))} />} />);
  expect(screen.queryByRole("button", { name: "Delete" })).toBeNull();
  fireEvent.click(screen.getByRole("checkbox", { name: "Select all rows" }));
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "Birch" } });
  await screen.findByText("1 selected");
  click("Delete");
  expect(screen.getByText(/Records that will be deleted: 1/)).toBeTruthy();
  expect(remove).not.toHaveBeenCalled();
  fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Delete" }));
  await waitFor(() => expect(remove).toHaveBeenCalledWith(["2"]));
});
const FEATURES = [filter, select];

test("bulk: choosing a value with Enter opens the question, and Enter does not reach its buttons", async () => {
  const set = vi.fn(async () => {});
  render(<BulkActions count={2} choices={[{ id: "status", label: "Status", options: ["Paused"] }]} onSet={set} onRemove={async () => {}} />);
  fireEvent.keyDown(screen.getByRole("combobox", { name: "Set Status" }), { key: "Enter" });
  // False means the browser will not turn this Enter into a click.
  expect(fireEvent.keyDown(await screen.findByRole("option", { name: "Paused" }), { key: "Enter" })).toBe(false);
  expect(screen.getByText("Change Status to Paused?")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Change" }));
  await waitFor(() => expect(set).toHaveBeenCalledWith("status", "Paused"));
});
