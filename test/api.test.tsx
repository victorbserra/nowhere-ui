// @vitest-environment jsdom
import "./setup";
import { act, renderHook, screen, waitFor, render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test, vi } from "vitest";
import { AskForm } from "@/blocks/ask-form";
import { SendForm } from "@/blocks/send-form";
import { ApiError, read, request } from "@/lib/api";
import { forgetRemote, useRemote } from "@/lib/remote";

const answer = (body: unknown, status = 200, headers: Record<string, string> = {}) => new Response(typeof body === "string" ? body : JSON.stringify(body), { status, headers: { "content-type": typeof body === "string" ? "text/html" : "application/json", ...headers } });
const server = (...answers: (() => Response | Promise<Response>)[]) => { const mock = vi.fn(async (_url: string, _options?: RequestInit) => (answers.length > 1 ? answers.shift()! : answers[0])()); vi.stubGlobal("fetch", mock); return mock; };
afterEach(() => { vi.unstubAllGlobals(); sessionStorage.clear(); });

test("a read is tried again when the problem can pass, after the time the server asks", async () => {
  const mock = server(() => answer({}, 503, { "retry-after": "0" }), () => answer([1]));
  await expect(request("/a")).resolves.toEqual([1]);
  expect(mock).toHaveBeenCalledTimes(2);
});
test("gives up at once when trying again cannot help, or is a risk", async () => {
  const missing = server(() => answer({ message: "Not yours" }, 403));
  await expect(request("/a")).rejects.toThrow("Not yours");
  expect(missing).toHaveBeenCalledTimes(1);
  const busy = server(() => answer({}, 503));
  await expect(request("/a", { method: "POST", body: {} })).rejects.toBeInstanceOf(ApiError);
  expect(busy).toHaveBeenCalledTimes(1);
  const patient = server(() => answer({}, 429, { "retry-after": "3600" }));
  await expect(request("/a")).rejects.toMatchObject({ status: 429 });
  expect(patient).toHaveBeenCalledTimes(1);
});
test("an HTML page is not an answer", async () => {
  server(() => answer("<html>"));
  await expect(request("/a", { tries: 1 })).rejects.toThrow("JSON");
});
test("parts that ask at the same time share one request", async () => {
  const mock = server(() => answer({ ok: true }));
  await Promise.all([read("/same"), read("/same"), read("/same")]);
  expect(mock).toHaveBeenCalledTimes(1);
});
test("records from a server keep the last good answer when the next one fails", async () => {
  const FIELDS = { shop: "text", total: "number" } as const;
  const mock = server(() => answer({ data: [{ shop: "A", total: 2 }, { shop: "B", total: "x" }] }), () => answer({}, 400));
  const { result } = renderHook(() => useRemote("/rows", FIELDS, 5));
  await waitFor(() => expect(result.current.state).toMatchObject({ status: "ready", invalid: 1, rows: [{ rowId: "1", total: 2 }, { total: null }] }));
  act(() => result.current.retry());
  await waitFor(() => expect(mock).toHaveBeenCalledTimes(2));
  await waitFor(() => expect(result.current.state.status).toBe("ready"));
});
test("a form sends the same key when the same message is sent again", async () => {
  const mock = server(() => answer({ message: "Try later" }, 500), () => answer({}, 200));
  render(<SendForm endpoint="/api/contact" fields={[{ id: "name", label: "Name", required: true }]} />);
  await userEvent.type(screen.getByLabelText("Name *"), "Ana");
  await userEvent.click(screen.getByRole("button", { name: "Send" }));
  await screen.findByText("Try later");
  await userEvent.click(screen.getByRole("button", { name: "Send" }));
  await screen.findByText("Your message was sent");
  const keys = mock.mock.calls.map(([, options]) => (options!.headers as Record<string, string>)["Idempotency-Key"]);
  expect(keys[0]).toMatch(/^\w{10,}$/);
  expect(keys[1]).toBe(keys[0]);
  expect(JSON.parse(mock.mock.calls[0][1]!.body as string)).toEqual({ name: "Ana" });
});

test("the last answer shows at once after a reload, and is forgotten when the person loses access", async () => {
  const FIELDS = { total: "number" as const };
  server(() => answer([{ total: 7 }]));
  const first = renderHook(() => useRemote("/api/kept", FIELDS));
  await waitFor(() => expect(first.result.current.state.status).toBe("ready"));
  first.unmount();
  const saved = { ...sessionStorage };
  forgetRemote();
  expect(sessionStorage.length).toBe(0);
  for (const [key, value] of Object.entries(saved)) sessionStorage.setItem(key, value as string);
  server(() => new Promise<Response>(() => {}));
  const second = renderHook(() => useRemote("/api/kept", FIELDS, 0));
  expect(second.result.current.state).toMatchObject({ status: "ready", rows: [{ total: 7 }] });
  second.unmount();
  forgetRemote();
  for (const [key, value] of Object.entries(saved)) sessionStorage.setItem(key.replace("kept", "lost"), (value as string).replace(/"at":\d+/, '"at":0'));
  server(() => answer({}, 403));
  renderHook(() => useRemote("/api/lost", FIELDS));
  await waitFor(() => expect(sessionStorage.length).toBe(0));
});

test("ask form: shows the answer with its warning, and never an old answer for a new question", async () => {
  server(() => answer({ summary: "Exam on May 3" }), () => answer({ message: "Too long" }, 422), () => answer({ other: 1 }));
  render(<AskForm endpoint="/api/summary" answer="summary" note="Check the dates" fields={[{ id: "text", label: "Text", value: "Notice" }]} />);
  expect(screen.getByLabelText("Text")).toHaveProperty("value", "Notice");
  await userEvent.click(screen.getByRole("button", { name: "Send" }));
  await screen.findByText("Exam on May 3");
  screen.getByText("Check the dates");
  await userEvent.click(screen.getByRole("button", { name: "Send" }));
  await screen.findByText("Too long");
  expect(screen.queryByText("Exam on May 3")).toBeNull();
  await userEvent.click(screen.getByRole("button", { name: "Send" }));
  await screen.findByText(/did not send an answer/);
});
