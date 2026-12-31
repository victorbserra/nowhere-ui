import { performanceOptions } from "@/lib/performance";
/** An answer that was not a success. `status` is undefined when no answer came. */
export class ApiError extends Error {
  constructor(message: string, readonly status?: number, readonly retryAfter?: number) { super(message); }
}

export interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  /** Sent as JSON. */
  body?: unknown;
  headers?: Record<string, string>;
  signal?: AbortSignal;
  /** Milliseconds before giving up on one try. */
  timeout?: number;
  /** Only reads are tried again by default: a change could happen twice. */
  tries?: number;
}

/** Trying again can help with these. With the others, the same request gets the same answer. */
const PASSING = new Set([408, 425, 429, 502, 503, 504]);
const LONGEST_WAIT = 20_000;

/** Seconds or a date, as servers send it. */
function waitOf(header: string | null) {
  if (!header) return undefined;
  const seconds = Number(header);
  const ms = Number.isFinite(seconds) ? seconds * 1000 : Date.parse(header) - Date.now();
  return Number.isNaN(ms) ? undefined : Math.max(0, ms);
}

const pause = (ms: number, signal?: AbortSignal) => new Promise<void>((resolve, reject) => {
  const stop = () => { clearTimeout(timer); reject(signal!.reason); };
  const timer = setTimeout(() => { signal?.removeEventListener("abort", stop); resolve(); }, ms);
  signal?.addEventListener("abort", stop, { once: true });
});

async function once<T>(url: string, { method = "GET", body, headers, signal, timeout = performanceOptions.timeoutMs }: RequestOptions): Promise<T> {
  const limit = AbortSignal.timeout(timeout);
  let response: Response;
  try {
    response = await fetch(url, {
      method, signal: signal ? AbortSignal.any([signal, limit]) : limit,
      headers: { Accept: "application/json", ...(body === undefined ? {} : { "Content-Type": "application/json" }), ...headers },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new ApiError(limit.aborted ? "The server took too long to answer" : "The server could not be reached");
  }
  const json = response.headers.get("content-type")?.includes("json");
  const content = json ? await response.json().catch(() => undefined) : undefined;
  if (!response.ok) {
    const said = content?.message ?? content?.detail ?? content?.error;
    throw new ApiError(typeof said === "string" ? said : `The server answered with error ${response.status}`, response.status, waitOf(response.headers.get("retry-after")));
  }
  // A static host answers unknown addresses with its HTML page and status 200.
  if (!json && response.status !== 204 && method === "GET") throw new ApiError("The server did not answer with JSON", response.status);
  return content as T;
}

/** Talks JSON with a server: gives up in time, tries reads again when the problem can pass, and respects how long the server asks to wait. */
export async function request<T = unknown>(url: string, options: RequestOptions = {}): Promise<T> {
  const tries = options.tries ?? ((options.method ?? "GET") === "GET" ? performanceOptions.readAttempts : 1);
  for (let attempt = 1; ; attempt++) {
    try { return await once<T>(url, options); } catch (error) {
      if (!(error instanceof ApiError) || attempt >= tries || (error.status !== undefined && !PASSING.has(error.status))) throw error;
      // Not all browsers at the same time.
      const wait = error.retryAfter ?? 2 ** attempt * 250 * (0.5 + Math.random());
      if (wait > LONGEST_WAIT) throw error;
      await pause(wait, options.signal);
    }
  }
}

const pending = new Map<string, Promise<unknown>>();
/** Parts that ask for the same address at the same time share one request. */
export function read<T = unknown>(url: string): Promise<T> {
  if (!performanceOptions.shareReads) return request<T>(url);
  let promise = pending.get(url);
  if (!promise) {
    promise = request(url).finally(() => pending.delete(url));
    pending.set(url, promise);
  }
  return promise as Promise<T>;
}
