// Shared by the editor, the project generator and both MCP transports.
const flag = (value) => ({ type: "boolean", default: value });
export const settings = {
  prefetch: flag(true), clientNavigation: flag(true), preloadFonts: flag(true), preloadModules: flag(true),
  shareReads: flag(true), serverTiming: flag(false),
  timeoutMs: { type: "integer", minimum: 500, maximum: 60000, default: 15000 },
  readAttempts: { type: "integer", minimum: 1, maximum: 4, default: 3 }
};
export const defaults = Object.fromEntries(Object.entries(settings).map(([key, rule]) => [key, rule.default]));

export function performanceFiles(options) {
  const resolved = { ...defaults, ...options };
  return {
    "scripts/measure.mjs": measure,
    "SPEED.md": guide,
    ...(resolved.serverTiming ? { "server/timing.mjs": timing } : {})
  };
}

const guide = `# Speed checks

Run npm run build and npm run preview. Copy the printed URL.
Run npm run speed -- http://127.0.0.1:4173/ 10 for a public read-only page.
Repeat against a safe API endpoint you control. No credentials are added.
The first GET is separate. Repeat samples include connection reuse.
TTFB ends at response headers. Total ends after downloading the body.
Neither measures browser paint. Compare like-for-like status, content and region.

In browser DevTools record five cold reloads with cache disabled, then five warm
navigations with cache enabled. Compare LCP, CLS, transferred JS and the same
interaction (INP or interaction duration). Record device and throttling.
Change one performance option in nowhere.json, regenerate, rebuild and repeat.
Check both themes, keyboard navigation and narrow screens before accepting a gain.

Enable performance.serverTiming to generate server/timing.mjs. In your Node
handler, create one timer per request. Only expose timings to authorized testers.

    import { startTiming } from "./server/timing.mjs";
    const timer = startTiming();
    const user = await timer.measure("auth", authenticate);
    const data = await timer.measure("db", () => queryFor(user));
    const html = await timer.measure("render", () => render(data));
    if (user.canProfile) {
      res.setHeader("Cache-Control", "private, no-store");
      timer.finish(res);
    }
    res.end(html);

Attach before sending headers. Backend time stops there. Database spans are
summed and can overlap. Missing headers mean unknown. Never expose SQL or IDs.
The static preview does not start a backend. Remove the hook when disabling it.
`;

const timing = `export function startTiming() {
  const start = performance.now();
  const sums = new Map();
  return {
    async measure(name, work) {
      if (!["auth", "db", "render"].includes(name)) throw new Error("Unknown phase");
      const before = performance.now();
      try { return await work(); }
      finally { sums.set(name, (sums.get(name) ?? 0) + performance.now() - before); }
    },
    finish(response) {
      sums.set("backend", performance.now() - start);
      const header = [...sums].map(([key, ms]) => key + ";dur=" + ms.toFixed(2)).join(", ");
      response.appendHeader("Server-Timing", header);
    }
  };
}
`;

const measure = String.raw`const url = new URL(process.argv[2]);
const count = Number(process.argv[3] ?? 10);
if (!["http:", "https:"].includes(url.protocol) || url.username || url.password ||
    !Number.isInteger(count) || count < 1 || count > 30) {
  throw new Error("Expected HTTP(S) URL without credentials and 1 to 30 repeats");
}
async function sample() {
  const start = performance.now();
  const response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(30000) });
  const ttfb = performance.now() - start;
  if (!response.ok) throw new Error("HTTP " + response.status);
  let bytes = 0;
  if (response.body) for await (const chunk of response.body) bytes += chunk.length;
  const result = { ttfb, total: performance.now() - start, bytes };
  const header = response.headers.get("server-timing") ?? "";
  for (const [, key, ms] of header.matchAll(/(?:^|,)\s*(auth|db|render|backend)\s*;\s*dur=([\d.]+)/gi)) {
    if (Number.isFinite(Number(ms))) result[key.toLowerCase()] = Number(ms);
  }
  return result;
}
const first = await sample();
const repeats = [];
while (repeats.length < count) repeats.push(await sample());
const summary = {};
for (const key of ["ttfb", "total", "auth", "db", "render", "backend", "bytes"]) {
  const values = repeats.map(row => row[key]).filter(Number.isFinite).sort((a,b) => a-b);
  if (!values.length) continue;
  const percentile = p => values[Math.ceil(values.length * p) - 1];
  summary[key] = { samples: values.length, p50: percentile(.5), p95: percentile(.95) };
}
console.log(JSON.stringify({ unit: "ms except bytes", first, summary }, null, 2));
`;
