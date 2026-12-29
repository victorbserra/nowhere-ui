// @vitest-environment jsdom
import "./setup";
import { act, render, renderHook, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { SyncNotice } from "@/blocks/sync-notice";
import { forgetRemote, useRemote } from "@/lib/remote";
import { useServerRecords } from "@/lib/server-records";

const FIELDS = { name: "text", total: "number" } as const;
type Call = { method: string; path: string; body: any; key?: string; answer: (status?: number, body?: unknown) => Promise<void> };
/** A server where each change waits until the test answers. */
function serve() {
  const db = new Map<number, any>([[1, { id: 1, name: "Ana", total: 10 }], [2, { id: 2, name: "Bia", total: 20 }]]);
  const calls: Call[] = [];
  let next = 3;
  const reply = (status: number, body?: unknown) => new Response(status === 204 ? null : JSON.stringify(body ?? {}), { status, headers: { "content-type": "application/json" } });
  vi.stubGlobal("fetch", vi.fn((url: string, options: RequestInit = {}) => {
    const method = options.method ?? "GET";
    if (method === "GET") return Promise.resolve(reply(200, [...db.values()]));
    return new Promise<Response>((resolve) => {
      const body = options.body ? JSON.parse(options.body as string) : undefined;
      const id = Number(url.split("/").at(-1));
      calls.push({ method, path: url, body, key: (options.headers as any)["Idempotency-Key"], async answer(status = 200, said) {
        let result: any = said;
        if (status < 300) {
          if (method === "POST") { result = { id: next, ...body }; db.set(next++, result); }
          if (method === "PATCH") { result = { ...db.get(id), ...body }; db.set(id, result); }
          if (method === "DELETE") { db.delete(id); status = 204; }
        }
        await act(async () => { resolve(reply(status, result)); await new Promise((done) => setTimeout(done, 5)); });
      } });
    });
  }));
  return { db, calls };
}
let server: ReturnType<typeof serve>;
beforeEach(() => { server = serve(); });
afterEach(() => { forgetRemote(); vi.unstubAllGlobals(); });
const open = async (options?: { wait?: boolean }) => {
  const hook = renderHook(() => useServerRecords("/api/people", FIELDS, options));
  await waitFor(() => expect(hook.result.current.state.status).toBe("ready"));
  const rows = () => (hook.result.current.state as any).rows as any[];
  return { hook, now: () => hook.result.current, rows, names: () => rows().map(({ name }) => name) };
};

test("a change shows before the server answers, in every screen, and sends only what changed", async () => {
  const { now, rows } = await open();
  const other = renderHook(() => useServerRecords("/api/people", FIELDS));
  await act(async () => { await now().save({ name: "Ana", total: 11 }, "1"); });
  expect(rows()[0].total).toBe(11);
  expect((other.result.current.state as any).rows[0].total).toBe(11);
  expect(now().sync.saving).toBe(true);
  expect(server.calls).toMatchObject([{ method: "PATCH", path: "/api/people/1", body: { total: 11 } }]);
  await server.calls[0].answer();
  expect(now().sync).toMatchObject({ saving: false });
  expect(rows()[0].total).toBe(11);
  await act(async () => { await now().save({ name: "Ana", total: 11 }, "1"); });
  expect(server.calls).toHaveLength(1);
});

test("what the server refuses goes back, says why, and can be tried again", async () => {
  const { now, rows } = await open();
  await act(async () => { await now().save({ total: 99 }, "1"); });
  await act(async () => { await now().save({ total: 21 }, "2"); });
  await server.calls[0].answer(422, { message: "Too much" });
  expect(rows().map(({ total }) => total)).toEqual([10, 21]);
  expect(now().sync.failed).toEqual({ count: 1, message: "Too much", rowIds: [expect.any(String)] });
  await server.calls[1].answer();
  const discarded = vi.fn();
  const view = render(<SyncNotice {...now().sync} onDiscard={discarded} />);
  expect(screen.getByRole("alert").textContent).toContain("Too much");
  await userEvent.click(screen.getByRole("button", { name: "Try again" }));
  expect(rows()[0].total).toBe(99);
  await server.calls[2].answer(422, { message: "Still too much" });
  view.rerender(<SyncNotice {...now().sync} onDiscard={discarded} />);
  await userEvent.click(screen.getByRole("button", { name: "Discard" }));
  expect(now().sync.failed).toBeUndefined();
  expect(discarded).toHaveBeenCalled();
  expect(rows()[0].total).toBe(10);
});

test("a new record can be changed before the server gives its id, and keeps its place", async () => {
  const { now, rows } = await open();
  let created: any;
  await act(async () => { created = await now().save({ name: "Caio", total: 1 }); });
  await act(async () => { await now().save({ total: 2 }, created.rowId); });
  expect(rows()[0]).toMatchObject({ name: "Caio", total: 2, rowId: created.rowId });
  await server.calls[0].answer(201);
  expect(server.calls[1]).toMatchObject({ method: "PATCH", path: "/api/people/3", body: { total: 2 } });
  await server.calls[1].answer();
  await waitFor(() => expect(rows().filter(({ name }) => name === "Caio")).toEqual([{ name: "Caio", total: 2, rowId: created.rowId }]));
});

test("a new record that was refused is saved with the new values, once", async () => {
  const { now, names } = await open();
  let created: any;
  await act(async () => { created = await now().save({ name: "", total: 1 }); });
  await server.calls[0].answer(422, { message: "Name is missing" });
  expect(names()).toEqual(["Ana", "Bia"]);
  await act(async () => { await now().save({ name: "Caio", total: 1 }, created.rowId); });
  expect(server.calls[1]).toMatchObject({ method: "POST", body: { name: "Caio", total: 1 } });
  await server.calls[1].answer(201);
  expect(now().sync.failed).toBeUndefined();
  expect(names().filter((name) => name === "Caio")).toHaveLength(1);
});

test("undo puts a removed record back, before or after it left the server", async () => {
  const { now, names } = await open();
  let putBack: any;
  await act(async () => { await now().save({ total: 12 }, "1"); putBack = await now().remove("2"); });
  expect(names()).toEqual(["Ana"]);
  await act(async () => { await putBack(); });
  expect(names()).toEqual(["Ana", "Bia"]);
  await server.calls[0].answer();
  expect(server.calls).toHaveLength(1);

  await act(async () => { putBack = await now().remove("2"); });
  await server.calls[1].answer();
  expect(server.db.has(2)).toBe(false);
  await act(async () => { await putBack(); });
  expect(server.calls[2]).toMatchObject({ method: "POST", body: { name: "Bia", total: 20 } });
  await server.calls[2].answer(201);
  await waitFor(() => expect(names().sort()).toEqual(["Ana", "Bia"]));
});

test("with wait, saving ends only when the server confirms, and trying again repeats the key", async () => {
  const { now, names } = await open({ wait: true });
  let first: Promise<unknown> | undefined;
  await act(async () => { first = now().save({ name: "Caio", total: 1 }); first.catch(() => {}); });
  await server.calls[0].answer(500, { message: "Try later" });
  await expect(first).rejects.toThrow("Try later");
  expect(now().sync.failed).toBeUndefined();
  expect(names()).toEqual(["Ana", "Bia"]);
  await act(async () => { first = now().save({ name: "Caio", total: 1 }); });
  expect(server.calls[1].key).toBe(server.calls[0].key);
  await server.calls[1].answer(201);
  await expect(first).resolves.toMatchObject({ name: "Caio" });
});

test("signing out forgets the changes, and an answer that comes later does not bring them back", async () => {
  const { now, hook } = await open();
  await act(async () => { await now().save({ total: 99 }, "1"); });
  hook.unmount();
  act(() => forgetRemote());
  await server.calls[0].answer();
  expect(sessionStorage.length).toBe(0);
});

test("a list without ids cannot be changed, and says so", async () => {
  vi.stubGlobal("fetch", async () => new Response('[{"name":"Ana"},{"name":"Bia"}]', { headers: { "content-type": "application/json" } }));
  const { result } = renderHook(() => useServerRecords("/api/none", FIELDS));
  await waitFor(() => expect(result.current.state).toMatchObject({ status: "error", message: expect.stringContaining("its own id") }));
  const reading = renderHook(() => useRemote("/api/none", FIELDS));
  expect(reading.result.current.state.status).toBe("ready");
});
