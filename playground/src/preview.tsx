import demos from "../../composer/demo-images.json";
import * as React from "react";
import { createRoot } from "react-dom/client";
import * as jsxRuntime from "react/jsx-runtime";
import { transform } from "sucrase";
import "./styles.css";

/** Runs the generated screens as they are. The library files come from the catalog itself. */
export interface PreviewMessage {
  files: Record<string, string>;
  attributes: Record<string, string>;
  /** Where to go, when the person just put something there. */
  open?: string;
}

const library = import.meta.glob("../../catalog/src/**/*.{ts,tsx}");
const root = createRoot(document.getElementById("root")!);
const brand = document.head.appendChild(document.createElement("style"));
let data: Record<string, string> = {};
let latest = 0;
/** Address inside the site that is being made, which has no address of its own here. */
let path = "/";
let show = async () => {};
const reach = (id?: string) => (id ? document.getElementById(id)?.scrollIntoView() : window.scrollTo(0, 0));
const tell = (what: "preview-ready" | "preview-shown" | "preview-failed") => window.parent.postMessage(what, window.location.origin);
// Each visit starts from the sample data, not from what was changed in the last one.
// The frame shares the host origin. Never clear or change the host's stored records.
const records = new Map<string, string>();
Object.defineProperty(window, "localStorage", { value: {
  get length() { return records.size; },
  key: (index: number) => Array.from(records.keys())[index] ?? null,
  getItem: (key: string) => records.get(String(key)) ?? null,
  setItem: (key: string, value: string) => { records.set(String(key), String(value)); },
  removeItem: (key: string) => { records.delete(String(key)); },
  clear: () => records.clear(),
} satisfies Storage });

const network = window.fetch;
window.fetch = (input, options) => {
  const file = typeof input === "string" ? data[input.replace(/^\//, "")] : undefined;
  return file === undefined ? network(input, options) : Promise.resolve(new Response(file, { headers: { "content-type": "text/csv" } }));
};

class Boundary extends React.Component<{ children: React.ReactNode }, { error?: Error }> {
  state: { error?: Error } = {};
  static getDerivedStateFromError = (error: Error) => ({ error });
  render() {
    return this.state.error ? <pre role="alert" className="p-6 text-sm whitespace-pre-wrap text-danger">{this.state.error.message}</pre> : this.props.children;
  }
}

async function load(files: Record<string, string>) {
  const loaded = new Map<string, Promise<unknown>>();
  const get = (target: string): Promise<unknown> => {
    if (!loaded.has(target)) loaded.set(target, resolve(target));
    return loaded.get(target)!;
  };
  async function resolve(target: string): Promise<unknown> {
    if (target === "react") return React;
    if (target === "react/jsx-runtime") return jsxRuntime;
    const path = target.replace("@/", "");
    for (const extension of [".tsx", ".ts"]) {
      const module = library[`../../catalog/src/${path}${extension}`];
      if (module) return module();
      const source = files[`src/${path}${extension}`];
      if (source === undefined) continue;
      const { code } = transform(source, { transforms: ["typescript", "jsx", "imports"], jsxRuntime: "automatic", production: true });
      const names = [...code.matchAll(/require\((["'])(.+?)\1\)/g)].map((match) => match[2]);
      const modules = new Map(await Promise.all(names.map(async (name) => [name, await get(name)] as const)));
      const exports = {};
      new Function("require", "exports", code)((name: string) => modules.get(name), exports);
      return exports;
    }
    throw new Error(`Cannot find ${target}`);
  }
  return (await get("@/App")) as { App: React.ComponentType<{ path?: string; page?: unknown }>; load?: (path: string) => Promise<unknown> };
}

window.addEventListener("message", async ({ data: message, origin, source }: MessageEvent<PreviewMessage>) => {
  if (origin !== window.location.origin || source !== window.parent || !message?.files) return;
  const run = ++latest;
  try {
    for(const path of Object.keys(message.files)) if(path.startsWith("src/") && /\.(tsx|json)$/.test(path)){
      for(const demo of demos) message.files[path]=message.files[path].replaceAll(JSON.stringify(demo.src),JSON.stringify("."+demo.src));
    }
    const { App, load: open } = await load(message.files);
    if (run !== latest) return;
    data = Object.fromEntries(Object.entries(message.files).filter(([path]) => path.startsWith("public/")).map(([path, text]) => [path.slice("public/".length), text]));
    brand.textContent = message.files["src/styles/brand.css"];
    for (const name of ["lang", "data-theme", "data-density", "data-look"]) message.attributes[name] ? document.documentElement.setAttribute(name, message.attributes[name]) : document.documentElement.removeAttribute(name);
    const { pages } = JSON.parse(message.files["src/pages.json"] ?? "{}") as { pages?: { path: string }[] };
    if (message.open?.startsWith("#")) window.location.hash = message.open;
    else if (message.open) path = message.open.split("#")[0];
    if (!pages?.some((page) => page.path === path)) path = "/";
    show = async () => {
      const page = await open?.(path);
      root.render(<Boundary key={`${run}${path}`}><App {...(pages ? { path, page } : {})} /></Boundary>);
    };
    await show();
    if (message.open?.startsWith("/")) setTimeout(() => reach(message.open!.split("#")[1]), 50);
    tell("preview-shown");
  } catch (error) {
    root.render(<pre role="alert" className="p-6 text-sm whitespace-pre-wrap text-danger">{String(error)}</pre>);
    tell("preview-failed");
  }
});
document.addEventListener("click", async (event) => {
  const href = (event.target as Element).closest("a")?.getAttribute("href");
  if (!href || href.startsWith("#")) return;
  event.preventDefault();
  if (!href.startsWith("/")) return;
  const [next, id] = href.split("#");
  path = next;
  await show();
  setTimeout(() => reach(id), 50);
});
tell("preview-ready");
