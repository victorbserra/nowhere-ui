import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
import { parse } from "@babel/parser";
import { lstatSync, readdirSync, readFileSync, realpathSync } from "node:fs";
import { join } from "node:path";

const rules = {
  "vue-key": ["Review list identity and bind :key to a stable record ID when items change.", "Filter and reorder while editing a row."],
  "native-role": ["Set accessibilityRole or role to match the action.", "Confirm the announced role using VoiceOver or TalkBack."],
  "native-name": ["Label icon-only actions with localized text.", "Verify the spoken name on a device."],
  "native-list-index": ["Use a stable item ID in keyExtractor.", "Insert and remove rows while scrolling and editing."],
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

function analyzeVue(code, path, report) {
  const { parse: parseVue } = require("@vue/compiler-sfc");
  const { descriptor, errors } = parseVue(code, { filename: path, sourceMap: false });
  if (errors.length) throw new Error("Invalid component");
  for (const block of [descriptor.script, descriptor.scriptSetup].filter(Boolean)) {
    if (block.src || !["js", "jsx", "ts", "tsx"].includes(block.lang ?? "js")) throw new Error("Unsupported script");
    analyze("\n".repeat(block.loc.start.line - 1) + block.content, path + "." + (block.lang ?? "js"), report);
  }
  const template = descriptor.template;
  if (!template) return;
  if (!template.ast || template.src || (template.lang && template.lang !== "html")) throw new Error("Unsupported template");
  const queue = [...template.ast.children];
  while (queue.length) {
    const el = queue.pop();
    if (el.type !== 1) continue;
    queue.push(...el.children);
    const attrs = new Map();
    let spread = false;
    for (const p of el.props) {
      if (p.type === 6) attrs.set(p.name, { value: p.value?.content });
      else if (p.name === "bind") {
        if (!p.arg?.isStatic) spread = true;
        else attrs.set(p.arg.content, { expression: p.exp?.content });
      }
    }
    if (spread) continue;
    if (["img", "NuxtImg", "nuxt-img", "NuxtPicture", "nuxt-picture"].includes(el.tag)) {
      if (!attrs.has("alt") && !attrs.has("aria-hidden")) report("image-alt", el);
      attrs.set("className", attrs.get("class"));
      if (!reservesSpace(attrs)) report("image-space", el);
    }
    if (el.tag === "button" && !["aria-label", "aria-labelledby", "title"].some(k => attrs.has(k)) &&
      !el.props.some(p => p.type === 7 && ["text", "html"].includes(p.name)) &&
      el.children.every(n => n.type === 3 || (n.type === 2 && !n.content.trim()))) report("button-name", el);
    const loop = el.props.find(p => p.type === 7 && p.name === "for");
    if (loop && !attrs.has("key") && el.tag !== "template") report("vue-key", el);
  }
}

function analyze(code, path, report) {
  const ast = parse(code, { sourceType: "unambiguous", plugins: [
    ...(/\.[cm]?tsx?$/.test(path) ? ["typescript"] : []), ...(/\.[jt]sx$|\.js$/.test(path) ? ["jsx"] : [])
  ] });
  const imports = ast.program.body.filter(n => n.type === "ImportDeclaration" && n.importKind !== "type" &&
    (!n.specifiers.length || n.specifiers.some(s => s.importKind !== "type")));
  const native = new Map(imports.filter(n => n.source.value === "react-native").flatMap(n =>
    n.specifiers.filter(s => s.type === "ImportSpecifier" && s.importKind !== "type").map(s => [s.local.name, s.imported.name])));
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
        const kind = native.get(tag);
        if (["Pressable", "TouchableOpacity", "TouchableHighlight"].includes(kind) && attrs.has("onPress")) {
          if (!attrs.has("accessibilityRole") && !attrs.has("role")) report("native-role", el);
          if (!["accessibilityLabel", "aria-label", "accessibilityLabelledBy", "children"].some(k => attrs.has(k)) &&
            node.children.every(n => (n.type === "JSXText" && !n.value.trim()) || (n.type === "JSXElement" &&
              /Icon$/.test(n.openingElement.name.name)))) report("native-name", el);
        }
        if (kind === "FlatList" || kind === "SectionList") {
          const fn = attrs.get("keyExtractor")?.expression;
          const index = fn?.params?.[1]?.name;
          const body = fn?.body;
          if (index && (body?.name === index || (body?.type === "CallExpression" &&
            ((body.callee.name === "String" && body.arguments[0]?.name === index) ||
             (body.callee.object?.name === index && body.callee.property?.name === "toString"))))) report("native-list-index", el);
        }
        if (kind === "TextInput") controls.push(node);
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
  const entries = new Set(readdirSync(base));
  const queue = ["app", "pages", "components", "src", "screens", "layouts", "composables", "App.tsx", "App.jsx", "App.js", "app.vue", "App.vue"].filter(name => entries.has(name));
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
    if (!stat.isFile() || !/\.(?:[cm]?[jt]sx?|vue)$/.test(path) || /\.(?:d|test|stories|spec)\.(?:[jt]sx?|vue)$/.test(path)) continue;
    if (stat.size > 512 * 1024 || results.bytes + stat.size > 24 * 1024 * 1024) { skip(path, "size"); continue; }
    results.bytes += stat.size;
    try {
      const scan = path.endsWith(".vue") ? analyzeVue : analyze;
      scan(readFileSync(file, "utf8"), path, (rule, node) => {
        results.counts[rule] = (results.counts[rule] ?? 0) + 1;
        if (results.findings.length >= 60) { results.truncated = true; return; }
        const [action, verify] = rules[rule];
        results.findings.push({ rule, path, line: node.loc.start.line, action, verify });
      });
      results.scanned++;
    } catch { skip(path, "parse or read error"); }
  }
  return { ...results, status: results.truncated || results.skipped.length || !results.scanned ? "incomplete" : "scanned",
    guidance: "These are review candidates. Confirm each in a browser or on a device. Capture a baseline, apply one change in isolation and revert that change if behavior or timings regress." };
}
