import { existsSync, lstatSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { platformBundle, supported, targets } from "./platform.mjs";

export const adaptNext = (root, catalog, parts, apply) => adapt(root, catalog, "next", parts, apply);

export function adapt(root, catalog, target, parts = [], apply = false) {
  const base = realpathSync(root);
  function local(path) {
    let file = base;
    for (const step of path.split("/")) {
      if (!step || step === ".." || step === "." || /[\\:]/.test(step)) throw new Error("Invalid path");
      file = join(file, step);
      if (lstatSync(file, { throwIfNoEntry: false })?.isSymbolicLink()) throw new Error("Refusing symbolic link: " + path);
    }
    return file;
  }
  const manifest = JSON.parse(readFileSync(local("package.json"), "utf8"));
  const installed = { ...manifest.devDependencies, ...manifest.dependencies };
  const dir = path => lstatSync(local(path), { throwIfNoEntry: false })?.isDirectory();
  if (!targets.includes(target)) throw new Error("Unknown framework");
  if (target !== "next") {
    const mobile = target === "react-native";
    if (mobile && !(installed.react && installed["react-native"])) throw new Error("Expected React Native");
    if (target === "vue" && (!installed.vue || installed.nuxt)) throw new Error("Expected standalone Vue 3");
    if (target === "nuxt" && !installed.nuxt) throw new Error("Expected Nuxt");
    if (!mobile && /^[~^]?2(?:\.|$)/.test(installed[target])) throw new Error("Requires Vue 3 or Nuxt 3+");
    const prefix = target === "nuxt" && dir("app") ? "app/" :
      target === "nuxt" && dir("src/app") ? "src/app/" : dir("src") ? "src/" : "";
    const report = { framework: target, expo: mobile && !!installed.expo, prefix,
      typescript: existsSync(local("tsconfig.json")), supported: supported(target), written: [] };
    return finish(report);
  }
  if (!installed.next || !installed.react) throw new Error("Expected a Next.js project with React");
  const routes = ["app", "pages", "src/app", "src/pages"].filter(dir => lstatSync(local(dir), { throwIfNoEntry: false })?.isDirectory());
  if (!routes.length) throw new Error("No Next.js router found");
  const prefix = routes[0].startsWith("src/") ? "src/" : "";
  const report = { framework: "next", next: installed.next, react: installed.react, routes, prefix,
    typescript: existsSync(local("tsconfig.json")), supported: supported(target), written: [] };
  return finish(report);

  function finish(report) {
    if (!parts.length) return report;
    const { files, entries, dependencies, guidance } = platformBundle(catalog, target, parts, report.prefix);
    const missing = Object.entries(dependencies).filter(([name]) => !installed[name]).map(([name, version]) => name + "@" + version);
    const add = [], unchanged = [], conflicts = [];
    for (const [path, text] of Object.entries(files)) {
      const file = local(path);
      if (!existsSync(file)) add.push(path);
      else if (lstatSync(file).isFile() && readFileSync(file, "utf8") === text) unchanged.push(path);
      else conflicts.push(path);
    }
    if (apply) {
      if (conflicts.length || ((target === "next" || target === "react-native") && !report.typescript)) throw new Error("Resolve conflicts and enable TypeScript before applying");
      for (const path of add) {
        const file = local(path);
        mkdirSync(dirname(file), { recursive: true });
        writeFileSync(local(path), files[path], { flag: "wx" });
        report.written.push(path);
      }
    }
    return { ...report, entries, dependencies, guidance, missing, add, unchanged, conflicts };
  }
}
