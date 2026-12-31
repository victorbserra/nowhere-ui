import { parse } from "@babel/parser";
import { lstatSync, readdirSync, readFileSync, realpathSync } from "node:fs";
import { join } from "node:path";

const rules = {
  "image-space": ["Reserve dimensions or an aspect ratio before the image loads.", "Compare layout shifts on a cold load with slow images."],
  "image-sizes": ["Set sizes to the actual responsive width for this fill image.", "Compare currentSrc and transferred bytes at phone and desktop widths."],
  "button-name": ["Give the control a visible label or an accessible name in the current language.", "Check the computed name and keyboard activation."],
  "image-alt": ["Describe meaningful images or mark decorative images with empty alt.", "Check the accessibility tree with images disabled."],
  "client-layout": ["Review whether the interactive part can be isolated behind a smaller client boundary.", "Compare initial JS, hydration, navigation and state retention."],
  "mixed-import": ["Check if the eager dependency prevents a useful split. Keep critical imports eager.", "Compare the build chunk graph and first interaction with the panel."],
  "list-index": ["Check whether the list can reorder. If so, key it by a stable record ID.", "Reorder and filter while an input has focus. Verify its record stays selected."]
};

function reservesSpace(attrs) {
  const classes = attrs.get("className")?.value?.split(/\s+/) ?? [];
  const fixed = key => classes.some(c => c.startsWith(key + "-") && /^(?:\d+(?:\.\d+)?|px|\[\d+(?:px|rem|em)\])$/.test(c.slice(key.length + 1)));
  const style = attrs.get("style")?.expression;
  const sized = key => fixed(key[0]) || attrs.has(key) || (style?.type === "ObjectExpression" &&
    style.properties.some(p => p.key?.name === key && p.value?.type === "NumericLiteral"));
  return fixed("size") || (sized("width") && sized("height"));
}

function analyze(code, path, report) {
  const ast = parse(code, { sourceType: "unambiguous", plugins: [
    ...(/\.[cm]?tsx?$/.test(path) ? ["typescript"] : []), ...(/\.[jt]sx$|\.js$/.test(path) ? ["jsx"] : [])
  ] });
  const imports = ast.program.body.filter(n => n.type === "ImportDeclaration" && n.importKind !== "type" &&
    (!n.specifiers.length || n.specifiers.some(s => s.importKind !== "type")));
  const images = new Set(imports.filter(n => n.source.value === "next/image").flatMap(n =>
    n.specifiers.filter(s => s.type === "ImportDefaultSpecifier").map(s => s.local.name)));
  const client = ast.program.directives.find(d => d.value.value === "use client");
  if (client && /(?:^|\/)app\/(?:.*\/)?layout\.[jt]sx?$/.test(path)) report("client-layout", client);
  const todo = [ast.program];
  const parents = new WeakMap();
  const indexed = new Map();
  const controls = [];
  while (todo.length) {
    const node = todo.pop();
    if (node.type === "CallExpression" && node.callee.type === "Import") {
      const ref = node.arguments[0];
      if (ref?.type === "StringLiteral" && imports.some(n => n.source.value === ref.value)) report("mixed-import", node);
    }
    if (node.type === "JSXElement") {
      const el = node.openingElement, tag = el.name.name;
      const attrs = new Map(el.attributes.map(a => [a.name?.name, a.value]));
      if (!el.attributes.some(a => a.type === "JSXSpreadAttribute")) {
        if ((tag === "img" || images.has(tag)) && !attrs.has("alt") && !attrs.has("aria-hidden")) report("image-alt", el);
        if (tag === "img" && !reservesSpace(attrs)) report("image-space", el);
        if (images.has(tag) && attrs.has("fill") && attrs.get("fill")?.expression?.value !== false && !attrs.has("sizes")) report("image-sizes", el);
        if (tag === "button" && !["aria-label", "aria-labelledby", "title", "children", "dangerouslySetInnerHTML"].some(k => attrs.has(k)) &&
          node.children.every(n => n.type === "JSXText" && !n.value.trim() || n.type === "JSXExpressionContainer" && n.expression.type === "JSXEmptyExpression" ||
            n.type === "JSXElement" && n.openingElement.attributes.some(a => a.name?.name === "aria-hidden" && (a.value?.value === "true" || a.value?.expression?.value === true || a.value === null)))) report("button-name", el);
        const key = attrs.get("key")?.expression;
        if (key?.type === "Identifier") indexed.set(node, key.name);
        if (["input", "select", "textarea"].includes(tag) || attrs.has("contentEditable")) controls.push(node);
      }
    }
    for (const value of Object.values(node)) {
      if (Array.isArray(value)) {
        for (const v of value) if (v?.type) { parents.set(v, node); todo.push(v); }
      } else if (value?.type) { parents.set(value, node); todo.push(value); }
    }
  }
  for (const control of controls) {
    for (let el = control; el; el = parents.get(el)) {
      const key = indexed.get(el);
      if (!key) continue;
      for (let fn = parents.get(el); fn; fn = parents.get(fn)) {
        if (!["ArrowFunctionExpression", "FunctionExpression"].includes(fn.type)) continue;
        const call = parents.get(fn);
        if (call?.type === "CallExpression" && call.callee.property?.name === "map" && fn.params[1]?.name === key) {
          report("list-index", el.openingElement);
          indexed.delete(el);
        }
        break;
      }
    }
  }
}

/** Static, local review. Never load the project's modules, config or scripts. */
export function auditSource(root) {
  const base = realpathSync(root);
  const results = { scanned: 0, bytes: 0, skipped: [], counts: {}, findings: [], truncated: false };
  const queue = ["app", "pages", "components", "src"];
  let visited = 0;
  const skip = (path, reason) => {
    if (results.skipped.length < 40) results.skipped.push({ path, reason });
    else results.truncated = true;
  };
  while (queue.length) {
    const path = queue.shift(), file = join(base, path);
    if (++visited > 12000 || results.scanned >= 2000) { results.truncated = true; break; }
    let stat;
    try { stat = lstatSync(file, { throwIfNoEntry: false }); } catch { skip(path, "unreadable"); continue; }
    if (!stat) continue;
    if (stat.isSymbolicLink()) { skip(path, "link"); continue; }
    if (stat.isDirectory()) {
      try {
        for (const name of readdirSync(file).sort()) {
          if (name.startsWith(".") || /^(?:node_modules|coverage|dist|build|out|__tests__|vendor)$/.test(name)) continue;
          if (visited + queue.length >= 12000) { results.truncated = true; break; }
          queue.push(path + "/" + name);
        }
      } catch { skip(path, "unreadable"); }
      continue;
    }
    if (!stat.isFile() || !/\.[cm]?[jt]sx?$/.test(path) || /\.(?:d|test|stories|spec)\.[jt]sx?$/.test(path)) continue;
    if (stat.size > 512 * 1024 || results.bytes + stat.size > 24 * 1024 * 1024) { skip(path, "size"); continue; }
    results.bytes += stat.size;
    try {
      analyze(readFileSync(file, "utf8"), path, (rule, node) => {
        results.counts[rule] = (results.counts[rule] ?? 0) + 1;
        if (results.findings.length >= 60) { results.truncated = true; return; }
        const [action, verify] = rules[rule];
        results.findings.push({ rule, path, line: node.loc.start.line, action, verify });
      });
      results.scanned++;
    } catch { skip(path, "parse or read error"); }
  }
  return { ...results, status: results.truncated || results.skipped.length || !results.scanned ? "incomplete" : "scanned",
    guidance: "These are review candidates. Confirm each in a browser. Capture a baseline, apply one change in isolation and revert that change if behavior or timings regress." };
}
