import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";
import { docs } from "./docs.mjs";

const types = {
  ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript",
  ".woff2": "font/woff2", ".json": "application/json", ".md": "text/markdown; charset=utf-8",
  ".txt": "text/plain; charset=utf-8", ".svg": "image/svg+xml",
};

export async function playground(port) {
  const root = new URL("../playground/dist/", import.meta.url);
  const index = await readFile(new URL("index.html", root));
  let reference;
  const server = createServer(async (req, res) => {
    const host = req.headers.host;
    if (host !== "127.0.0.1:" + port && host !== "localhost:" + port) return res.writeHead(403).end();
    if (req.method !== "GET" && req.method !== "HEAD") return res.writeHead(405, { Allow: "GET, HEAD" }).end();
    const path = req.url.split("?")[0].slice(1) || "index.html";
    let body;
    try {
      if (path === "index.html") body = index;
      else if (path === "preview.html" || path === "THIRD-PARTY.md" || path === "llms.txt" || /^assets\/[a-zA-Z0-9_.-]+\.(css|js|woff2|svg)$/.test(path)) {
        body = await readFile(new URL(path, root));
      } else if (/^(?:[a-z-]+\.(?:json|txt)|(?:parts|r|kits|combos)\/[a-z0-9_-]+\.(?:html|json|md))$/.test(path)) {
        reference ??= docs();
        if (Object.hasOwn(reference, path)) body = reference[path];
      }
    } catch { return res.writeHead(404).end(); }
    if (body === undefined) return res.writeHead(404).end();
    res.writeHead(200, { "Content-Type": types[extname(path)] ?? "application/octet-stream",
      "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "frame-ancestors 'self'",
      "Cache-Control": "no-cache" });
    res.end(req.method === "HEAD" ? undefined : body);
  });
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, "127.0.0.1", () => resolve(server));
  });
}
