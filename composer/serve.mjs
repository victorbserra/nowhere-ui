import { createServer } from "node:http";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { z } from "zod";
import { VERSION } from "./compose.mjs";
import { operations } from "./operations.mjs";

import { reviewInstructions } from "./review.mjs";

const INSTRUCTIONS = `${reviewInstructions}

Plans React sites and apps from tested parts, and checks the plan. Nothing here is written by an AI, and the same question always has the same answer. Nothing you send is kept.

1. find_combos with the situation in the words of the person. Each combo is a solved case with its reasons. Read one or two with get_combo.
   No combo is close? plan_project makes a complete spec from a type, a name, a language and the columns of the data.
2. Reason from the model: keep the choices whose reason is still true, apply the variations that fit, and change the rest with change_spec, search_parts and describe_part.
3. what_is_missing says what blocks the project. Take who: owner to the person, one question at a time. Never invent names, prices, numbers or testimonials.
4. check_spec until it is valid. A problem has a path, a message and a fix.
5. Give the person the spec, to save as nowhere.json. The API has POST /v1/make_project with all the files.`;

const LARGEST = 64 * 1024;
const PER_MINUTE = 60;
const say = (status, body, headers) => Response.json(body, { status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "Nowhere-UI-Version": VERSION, ...headers } });
const failure = (error) => (error.problems ? { problems: error.problems } : { error: error.message });

/** Reads at most what fits, whatever the headers say. */
async function read(request) {
  let size = 0;
  const parts = [];
  for await (const part of request.body ?? []) { size += part.length; if (size > LARGEST) return undefined; parts.push(part); }
  return Buffer.concat(parts).toString("utf8");
}

/**
 * The API and the public MCP, as a function from Request to Response, so it runs in Node and in any site route.
 * It keeps nothing and calls nobody. `client` says who is asking, for the limit of use. Behind a proxy, read there the address it gives.
 * The limit lives in the memory of this process: with more than one, also put a limit in front of them.
 */
export function createHandler({ base = "", perMinute = PER_MINUTE, client = () => "all" } = {}) {
  const list = operations();
  const byName = new Map(list.map((one) => [one.name, { ...one, schema: z.strictObject(one.input) }]));
  const openapi = {
    openapi: "3.1.0", info: { title: "Nowhere UI", version: VERSION, description: "Plans and checks React sites and apps. Same question, same answer. Nothing you send is kept." }, servers: [{ url: base || "." }],
    paths: Object.fromEntries(list.map(({ name, description }) => [`/v1/${name}`, { post: { operationId: name, description, requestBody: { required: true, content: { "application/json": { schema: z.toJSONSchema(byName.get(name).schema, { io: "input" }) } } }, responses: { 200: { description: "The answer, in JSON" }, 400: { description: "problems, each with path, message and fix, or an error" }, 413: { description: "More than 64 KB" }, 429: { description: "Too many requests. Retry-After says how many seconds to wait" } } } }])),
  };
  function mcp() {
    const server = new McpServer({ name: "nowhere-ui", version: VERSION }, { instructions: INSTRUCTIONS });
    for (const { name, description, input, run, api } of list) if (!api) server.registerTool(name, { description, inputSchema: input, annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false } }, async (value) => {
      try { return { content: [{ type: "text", text: JSON.stringify(run(value)) }] }; } catch (error) { return { isError: true, content: [{ type: "text", text: JSON.stringify(failure(error)) }] }; }
    });
    return server;
  }

  let minute = 0;
  let used = new Map();
  function allowed(who) {
    const now = Math.floor(Date.now() / 60_000);
    if (now !== minute) { minute = now; used = new Map(); }
    const count = (used.get(who) ?? 0) + 1;
    used.set(who, count);
    return count <= perMinute;
  }

  return async function handle(request) {
    const url = new URL(request.url);
    const path = url.pathname.slice(base.length) || "/";
    if (!allowed(client(request))) return say(429, { error: "Too many requests" }, { "Retry-After": String(60 - (Math.floor(Date.now() / 1000) % 60)) });
    if (path === "/openapi.json") return request.method === "GET" ? say(200, openapi) : say(405, { error: "Use GET" }, { Allow: "GET" });
    const one = path.startsWith("/v1/") ? byName.get(path.slice(4)) : undefined;
    if (path !== "/mcp" && !one) return say(404, { error: "Not found. GET /openapi.json lists the operations" });
    if (request.method !== "POST") return say(405, { error: "Use POST" }, { Allow: "POST" });
    if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") return say(415, { error: "Send application/json" });
    const text = await read(request);
    if (text === undefined) return say(413, { error: "More than 64 KB" });
    let body;
    try { body = JSON.parse(text); } catch { return say(400, { error: "This is not JSON" }); }
    if (path === "/mcp") {
      const transport = new WebStandardStreamableHTTPServerTransport({ enableJsonResponse: true });
      const server = mcp();
      await server.connect(transport);
      try { return await transport.handleRequest(request, { parsedBody: body }); } finally { await server.close(); }
    }
    const input = one.schema.safeParse(body);
    if (!input.success) return say(400, { problems: input.error.issues.map(({ path: at, message }) => ({ path: at.join("."), message })) });
    try { return say(200, one.run(input.data)); } catch (error) { return say(400, failure(error)); }
  };
}

/** For this computer: only answers here, and refuses pages of other sites that try to use it. */
export function serve(port = 4311) {
  const hosts = new Set([`127.0.0.1:${port}`, `localhost:${port}`]);
  const handle = createHandler();
  const server = createServer(async (incoming, outgoing) => {
    const { host, origin } = incoming.headers;
    if (!hosts.has(host) || (origin && !hosts.has(origin.replace(/^http:\/\//, "")))) { outgoing.writeHead(403).end(); return; }
    try {
      const body = ["GET", "HEAD"].includes(incoming.method) ? undefined : incoming;
      const answer = await handle(new Request(`http://${host}${incoming.url}`, { method: incoming.method, headers: Object.entries(incoming.headers).flatMap(([name, value]) => (Array.isArray(value) ? value.map((one) => [name, one]) : [[name, value]])), body, ...(body ? { duplex: "half" } : {}) }));
      outgoing.writeHead(answer.status, Object.fromEntries(answer.headers));
      outgoing.end(Buffer.from(await answer.arrayBuffer()));
    } catch { if (!outgoing.headersSent) outgoing.writeHead(500); outgoing.end(); }
  });
  return new Promise((resolve, reject) => { server.once("error", reject); server.listen(port, "127.0.0.1", () => resolve(server)); });
}
