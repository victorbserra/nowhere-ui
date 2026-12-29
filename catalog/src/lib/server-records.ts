import { useMemo, useSyncExternalStore } from "react";
import { ApiError, request } from "@/lib/api";
import { toRows, type DataRow, type DataState, type FieldType } from "@/lib/data";
import { answerOf, hold, keep, load, onForget, subscribe, changed, useAnswer, type RawRecord } from "@/lib/remote";

type Values = Record<string, unknown>;
interface Change { kind: "add" | "set" | "remove"; rowId: string; values: Values; key: string }
interface Batch { changes: Change[]; started?: boolean; finish?: (error?: Error) => void }
interface Queue {
  waiting: Batch[];
  failed: { change: Change; message: string }[];
  /** A new record keeps the id it had here, so nothing jumps when the server gives the real one. */
  names: Map<string, string>;
  /** The same new record, sent again after a failure, has the same key. */
  keys: Map<string, string>;
  stamp: number;
}

const queues = new Map<string, Queue>();
let stamps = 0;
onForget(() => { queues.clear(); watch(); });

const newKey = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
const queueOf = (url: string) => {
  let queue = queues.get(url);
  if (!queue) queues.set(url, (queue = { waiting: [], failed: [], names: new Map(), keys: new Map(), stamp: ++stamps }));
  return queue;
};
const idOf = (queue: Queue, record: RawRecord) => queue.names.get(String(record.id)) ?? String(record.id);

const warn = (event: BeforeUnloadEvent) => event.preventDefault();
/** Closing the tab now would lose changes. */
function watch() {
  const risky = [...queues.values()].some(({ waiting, failed }) => waiting.length || failed.length);
  if (risky) window.addEventListener("beforeunload", warn); else window.removeEventListener("beforeunload", warn);
}
function touch(queue: Queue) { queue.stamp = ++stamps; watch(); changed(); }

function apply(queue: Queue, list: RawRecord[], { kind, rowId, values }: Change): RawRecord[] {
  const at = list.findIndex((record) => idOf(queue, record) === rowId);
  if (kind === "remove") return at < 0 ? list : list.filter((_, index) => index !== at);
  if (at < 0) return kind === "add" ? [{ ...values, id: rowId }, ...list] : list;
  return list.map((record, index) => (index === at ? { ...record, ...values } : record));
}
/** What the server has, with the changes that are on their way. Dropping a change is all it takes to go back. */
const viewOf = (url: string, queue: Queue) => queue.waiting.reduce((list, batch) => batch.changes.reduce((next, change) => apply(queue, next, change), list), answerOf(url)?.list ?? []);

async function send(url: string, queue: Queue, change: Change) {
  const { kind, rowId, values, key } = change;
  const here = answerOf(url)?.list?.find((record) => idOf(queue, record) === rowId);
  let answer: unknown;
  if (kind === "add") {
    // It never left the server: this was the undo of a removal that failed.
    if (here) return;
    answer = await request(url, { method: "POST", body: values, headers: { "Idempotency-Key": key } });
  } else {
    if (!here) throw new Error("This record is not on the server");
    const address = `${url.replace(/\/$/, "")}/${encodeURIComponent(String(here.id))}`;
    // Sent twice, these two still have the same result.
    if (kind === "set") answer = await request(address, { method: "PATCH", body: values, tries: 3 });
    else await request(address, { method: "DELETE", tries: 3 }).catch((error) => { if (!(error instanceof ApiError && error.status === 404)) throw error; });
  }
  const list = answerOf(url)?.list;
  if (queues.get(url) !== queue || !list) return;
  const found = (answer as { data?: unknown } | undefined)?.data ?? answer;
  const record = found && typeof found === "object" && !Array.isArray(found) ? (found as RawRecord) : {};
  if (kind !== "add") return keep(url, apply(queue, list, { ...change, values: { ...values, ...record, ...(here ? { id: here.id } : {}) } }));
  // Without the id, the record shows up when the list is read again.
  if (record.id === undefined || record.id === null) return;
  queue.names.set(String(record.id), rowId);
  keep(url, [{ ...values, ...record }, ...list]);
}

const TOGETHER = 6;
async function drain(url: string, queue: Queue) {
  hold(url, true);
  while (queue.waiting.length) {
    const batch = queue.waiting[0];
    batch.started = true;
    const failed: Queue["failed"] = [];
    for (let at = 0; at < batch.changes.length; at += TOGETHER) {
      await Promise.all(batch.changes.slice(at, at + TOGETHER).map((change) => send(url, queue, change).catch((error: Error) => { failed.push({ change, message: error.message }); })));
    }
    if (queues.get(url) !== queue) { batch.finish?.(new Error("Signed out")); return; }
    queue.waiting.shift();
    if (batch.finish) for (const { change } of failed) queue.keys.set(JSON.stringify(change.values), change.key);
    else queue.failed.push(...failed);
    touch(queue);
    batch.finish?.(failed.length ? new Error(failed[0].message) : undefined);
  }
  hold(url, false);
  // The server may have changed more than what was sent.
  void load(url);
}
function enqueue(url: string, batch: Batch) {
  const queue = queueOf(url);
  queue.waiting.push(batch);
  touch(queue);
  if (queue.waiting.length === 1) void drain(url, queue);
}

export interface Sync {
  /** Some change is still on its way. */
  saving: boolean;
  /** How many changes the server refused, and why. The list no longer shows them. */
  failed?: { count: number; message: string; rowIds: string[] };
  again: () => void;
  discard: () => void;
}

/**
 * Records that live on your server and can be changed. A change shows at once, and goes back if the server refuses it.
 *
 * Your server answers, always checking who is asking:
 * - `GET url`: a JSON list, or an object with the list in `data`. Each record has its own `id`.
 * - `POST url`: adds a record, and answers with it, `id` included. A repeated `Idempotency-Key` must not add it twice.
 * - `PATCH url/id`: gets only the fields that changed.
 * - `DELETE url/id`: removes it.
 * To refuse, answer with an error status and a `message`: people read it.
 *
 * With `wait`, saving only ends when the server confirms. Use it where being sure matters more than being fast.
 * Several records go as one request each, so some can be saved and others not. `sync` says which happened.
 */
export function useServerRecords(url: string, fields: Record<string, FieldType>, { refresh = 60, wait = false }: { refresh?: number; wait?: boolean } = {}) {
  const { answer, retry } = useAnswer(url, refresh);
  const stamp = useSyncExternalStore(subscribe, () => queues.get(url)?.stamp ?? 0, () => 0);
  const queue = queues.get(url);

  const rowsOf = (list: RawRecord[]) => {
    const { rows, invalid } = toRows(list, fields);
    const current = queueOf(url);
    return { invalid, rows: rows.map((row, index): DataRow => ({ ...row, rowId: idOf(current, list[index]) })) };
  };
  const state = useMemo<DataState>(() => {
    if (!answer?.list) return answer?.message !== undefined ? { status: "error", message: answer.message } : { status: "loading" };
    const ids = new Set(answer.list.map(({ id }) => (id === undefined || id === null ? "" : String(id))));
    if (ids.has("") || ids.size < answer.list.length) return { status: "error", message: `Every record of ${url} needs its own id` };
    return { status: "ready", ...rowsOf(viewOf(url, queueOf(url))) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answer, stamp, url, fields]);

  function run(changes: Change[]): Promise<void> {
    if (!changes.length) return Promise.resolve();
    if (!wait) { enqueue(url, { changes }); return Promise.resolve(); }
    return new Promise((resolve, reject) => enqueue(url, { changes, finish: (error) => (error ? reject(error) : resolve()) }));
  }

  /** Without `rowId`, adds a record. Fields that are not in `values` keep what they had. */
  async function saveMany(items: { rowId?: string; values: Values }[]): Promise<DataRow[]> {
    const current = queueOf(url);
    const before = new Map(rowsOf(viewOf(url, current)).rows.map((row) => [row.rowId, row]));
    const changes: Change[] = [];
    const ids = items.map(({ rowId, values }) => {
      // Saving again replaces what the server refused.
      const lost = current.failed.filter(({ change }) => change.rowId === rowId);
      if (lost.length) current.failed = current.failed.filter((one) => !lost.includes(one));
      const known = rowId !== undefined ? before.get(rowId) : undefined;
      if (rowId !== undefined && known) {
        const different = Object.fromEntries(Object.entries(values).filter(([name, value]) => (known[name] ?? null) !== (value ?? null)));
        if (Object.keys(different).length) changes.push({ kind: "set", rowId, values: different, key: newKey() });
        return rowId;
      }
      if (rowId !== undefined && !lost.some(({ change }) => change.kind === "add")) throw new Error("This record is not on the server");
      const all = Object.assign({}, ...lost.map(({ change }) => change.values), values) as Values;
      const same = JSON.stringify(all);
      const key = current.keys.get(same) ?? newKey();
      current.keys.delete(same);
      const id = rowId ?? `new-${key}`;
      changes.push({ kind: "add", rowId: id, values: all, key });
      return id;
    });
    const saved = run(changes);
    const after = new Map(rowsOf(viewOf(url, current)).rows.map((row) => [row.rowId, row]));
    touch(current);
    await saved;
    return ids.map((id) => after.get(id)!);
  }
  const save = async (values: Values, rowId?: string) => (await saveMany([{ values, rowId }]))[0];

  /** Returns how to put them back. If they were already gone from the server, they are added again, with a new id there. */
  async function removeMany(rowIds: string[]) {
    const current = queueOf(url);
    const gone = rowsOf(viewOf(url, current)).rows.filter(({ rowId }) => rowIds.includes(rowId));
    current.failed = current.failed.filter(({ change }) => !rowIds.includes(change.rowId));
    const changes = gone.map(({ rowId }): Change => ({ kind: "remove", rowId, values: {}, key: newKey() }));
    const removed = run(changes);
    touch(current);
    await removed;
    return async () => {
      const early = current.waiting.find((batch) => batch.changes === changes && !batch.started);
      current.failed = current.failed.filter(({ change }) => !changes.includes(change));
      if (early) { current.waiting = current.waiting.filter((batch) => batch !== early); touch(current); return; }
      enqueue(url, { changes: gone.map(({ rowId, ...values }) => ({ kind: "add", rowId, values, key: newKey() })) });
    };
  }
  const remove = (rowId: string) => removeMany([rowId]);

  const failed = queue?.failed ?? [];
  const sync: Sync = {
    saving: Boolean(queue?.waiting.length),
    ...(failed.length ? { failed: { count: failed.length, message: failed[0].message, rowIds: failed.map(({ change }) => change.rowId) } } : {}),
    again() {
      const current = queueOf(url);
      const changes = current.failed.map(({ change }) => change);
      current.failed = [];
      if (changes.length) enqueue(url, { changes });
    },
    discard() { const current = queueOf(url); current.failed = []; touch(current); },
  };
  return { state, retry, save, saveMany, remove, removeMany, sync };
}
