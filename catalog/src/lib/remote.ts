import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";
import { ApiError, request } from "@/lib/api";
import { toRows, type DataState, type FieldType } from "@/lib/data";

export type RawRecord = Record<string, unknown>;
/** The last answer of an address. `message` is why there is none. */
interface Answer { at: number; list?: RawRecord[]; message?: string }
const KEY = "nowhere:remote:";
const answers = new Map<string, Answer>();
const listeners = new Set<() => void>();
const forgetters = new Set<() => void>();
/** Changes when something changes on the server. An answer asked for before that is old, and is not used. */
const versions = new Map<string, number>();
let epoch = 0;
const versionOf = (url: string) => `${epoch}:${versions.get(url) ?? 0}`;
const asking = new Map<string, { version: string; promise: Promise<void> }>();
/** Addresses with changes on their way. Their list is only read again after the last one. */
const held = new Set<string>();

/** The last answers also survive a reload, until the tab closes. The browser may refuse to keep them, and that is fine. */
const kept = {
  get(url: string): Answer | undefined {
    try {
      const found = JSON.parse(sessionStorage.getItem(KEY + url) ?? "null") as Answer | null;
      return Array.isArray(found?.list) ? found : undefined;
    } catch { return undefined; }
  },
  set(url: string, answer: Answer) { try { sessionStorage.setItem(KEY + url, JSON.stringify(answer)); } catch { kept.remove(url); } },
  remove(url: string) { try { sessionStorage.removeItem(KEY + url); } catch { /* nothing was kept */ } },
};

export const changed = () => { for (const listener of listeners) listener(); };
export const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
export const answerOf = (url: string) => answers.get(url);
export function keep(url: string, list: RawRecord[], at = Date.now()) {
  answers.set(url, { at, list });
  kept.set(url, { at, list });
  changed();
}
/** While an address is held, no answer replaces its list. */
export function hold(url: string, on: boolean) {
  versions.set(url, (versions.get(url) ?? 0) + 1);
  if (on) held.add(url); else held.delete(url);
}
export const onForget = (run: () => void) => { forgetters.add(run); };

/** Forgets every answer. Call it when the person signs out, so the next one does not see them. */
export function forgetRemote() {
  epoch++;
  answers.clear();
  asking.clear();
  held.clear();
  try { for (const key of Object.keys(sessionStorage)) if (key.startsWith(KEY)) sessionStorage.removeItem(key); } catch { /* nothing was kept */ }
  for (const forget of forgetters) forget();
  changed();
}

/** Asks for the list again. Parts that ask at the same time share one request. */
export function load(url: string): Promise<void> {
  if (held.has(url)) return Promise.resolve();
  const same = asking.get(url);
  const asked = versionOf(url);
  if (same?.version === asked) return same.promise;
  const promise = (async () => {
    try {
      const answer = await request<unknown>(url);
      const list = Array.isArray(answer) ? answer : (answer as { data?: unknown } | undefined)?.data;
      if (!Array.isArray(list)) throw new Error(`${url} did not answer with a list`);
      if (asked === versionOf(url)) keep(url, list as RawRecord[]);
    } catch (error) {
      if (asked !== versionOf(url)) return;
      // Who can no longer see it must not keep seeing the last answer.
      if (error instanceof ApiError && (error.status === 401 || error.status === 403)) { answers.delete(url); kept.remove(url); }
      if (!answers.get(url)?.list) { answers.set(url, { at: 0, message: (error as Error).message }); changed(); }
    }
  })().finally(() => { if (asking.get(url)?.promise === promise) asking.delete(url); });
  asking.set(url, { version: asked, promise });
  return promise;
}

const nothing = () => undefined;
/** The last answer, asked again when it is older than `refresh` seconds. */
export function useAnswer(url: string, refresh: number) {
  // The page written on the server has no answer yet, so the first one in the browser does not either.
  const answer = useSyncExternalStore(subscribe, () => answers.get(url), nothing);
  useEffect(() => {
    if (!answers.has(url)) {
      const saved = kept.get(url);
      if (saved) keep(url, saved.list!, saved.at);
    }
    const check = () => {
      if (Date.now() - (answers.get(url)?.at ?? 0) >= refresh * 1000) load(url);
    };
    const back = () => { if (document.visibilityState === "visible") check(); };
    check();
    const timer = setInterval(back, Math.max(5, refresh) * 1000);
    document.addEventListener("visibilitychange", back);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", back); };
  }, [url, refresh]);
  const retry = useCallback(() => {
    if (!answers.get(url)?.list) { answers.delete(url); changed(); }
    load(url);
  }, [url]);
  return { answer, retry };
}

/**
 * Records from your server: a JSON list, or an object with the list in `data`.
 * The last answer shows at once while a new one is on its way. If the new one fails, the last good one stays.
 * `refresh` is how many seconds an answer is good for. It is also checked when the person comes back to the tab.
 */
export function useRemote(url: string, fields: Record<string, FieldType>, refresh = 60) {
  const { answer, retry } = useAnswer(url, refresh);
  const state = useMemo<DataState>(() => (answer?.list ? { status: "ready", ...toRows(answer.list, fields) } : answer?.message !== undefined ? { status: "error", message: answer.message } : { status: "loading" }), [answer, fields]);
  return { state, retry };
}
