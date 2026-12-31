import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import { compose, VERSION } from "./compose.mjs";
import { readCsv } from "./csv.mjs";
import { addScreen, edit } from "./edit.mjs";
import { addModule } from "./modules.mjs";
import { takeApart } from "./page.mjs";

const SPEC = "nowhere.json";
const LOCK = "nowhere.lock.json";
const INCOMING = ".nowhere/incoming";

const normalize = (text) => text.replace(/\r\n/g, "\n");
const hash = (text) => createHash("sha256").update(normalize(text)).digest("hex");
const read = (path) => (existsSync(path) ? normalize(readFileSync(path, "utf8")) : undefined);

function parse(path) {
  const text = read(path);
  if (text === undefined) return undefined;
  try { return JSON.parse(text.replace(/^\uFEFF/, "")); } catch (error) { throw new Error(`${path} is not valid JSON: ${error.message}`); }
}

/** The lock is a file anyone can edit, so its paths are not trusted. */
function inside(root, path) {
  const target = resolve(root, path);
  const from = relative(root, target);
  if (!from || from.startsWith("..") || isAbsolute(from)) throw new Error(`"${path}" is outside the project`);
  return target;
}

function write(root, path, text) {
  const target = inside(root, path);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, text);
}

function remove(root, path) {
  const target = inside(root, path);
  rmSync(target);
  for (let folder = dirname(target); folder !== resolve(root) && readdirSync(folder).length === 0; folder = dirname(folder)) rmdirSync(folder);
}

function sourceImports(root, name) {
  const src = join(root, "src");
  if (!existsSync(src)) return false;
  const pattern = new RegExp(`["']${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(/[^"']*)?["']`);
  return readdirSync(src, { recursive: true, withFileTypes: true }).some((entry) => entry.isFile() && /\.[cm]?[jt]sx?$/.test(entry.name) && pattern.test(readFileSync(join(entry.parentPath, entry.name), "utf8")));
}

export function readSpec(root) {
  const spec = parse(join(root, SPEC));
  if (!spec) throw new Error(`There is no ${SPEC} in ${root}. Run "create" for a new project or "init" for an existing one.`);
  return spec;
}

/**
 * Makes the project match the spec. Files edited by hand are never overwritten or deleted.
 * With `dryRun`, only reports what would happen. `sources` has new code for `src/parts` and `src/code`. `data` has the content of new files of `public/data`.
 */
export function apply(root, catalog, { spec = readSpec(root), dryRun = false, data = {}, sources = {} } = {}) {
  const own = Object.fromEntries(["parts", "code"].flatMap((folder) => (existsSync(join(root, "src", folder)) ? readdirSync(join(root, "src", folder)).filter((name) => name.endsWith(".tsx")).map((name) => [`${folder}/${name}`, read(join(root, "src", folder, name))]) : [])));
  const { files, once, packages, warnings } = compose(spec, catalog, { own: { ...own, ...sources } });
  const lock = { files: {}, packages: {}, ...parse(join(root, LOCK)) };
  const report = { written: [], removed: [], kept: [], conflicts: [], installed: [], uninstalled: [], warnings: [...warnings] };
  for (const path of Object.keys(lock.files)) inside(root, path);
  for (const file of Object.keys(data)) if (existsSync(inside(root, `public/data/${file}`))) throw new Error(`public/data/${file} already exists. Rename your file, or change the one that is there.`);

  const next = {};
  const actions = [];
  for (const [path, text] of Object.entries(files)) {
    if (path === SPEC || path === "package.json") continue;
    const wanted = hash(text);
    const current = read(join(root, path));
    const locked = Object.hasOwn(lock.files, path) ? lock.files[path] : undefined;
    next[path] = wanted;
    if (current !== undefined && hash(current) === wanted) continue;
    if (current === undefined || hash(current) === locked) {
      report.written.push(path);
      actions.push(() => write(root, path, text));
    } else if (wanted === locked) report.kept.push(path);
    else {
      report.conflicts.push(path);
      actions.push(() => write(root, `${INCOMING}/${path}`, text));
    }
  }
  // Files of the person: created when they are missing, and never touched after that.
  for (const [path, text] of Object.entries(once)) {
    const given = Object.hasOwn(sources, path.replace(/^src\//, ""));
    const current = read(join(root, path));
    if (current !== undefined && !given) continue;
    if (current === text) continue;
    report.written.push(path);
    actions.push(() => write(root, path, text));
  }
  for (const [path, locked] of Object.entries(lock.files)) {
    const current = path in files ? undefined : read(join(root, path));
    if (current === undefined) continue;
    if (hash(current) === locked) {
      report.removed.push(path);
      actions.push(() => remove(root, path));
    } else {
      report.kept.push(path);
      report.warnings.push(`${path} is no longer part of the project, but you edited it, so it stays. Delete it if you do not need it.`);
    }
  }

  if (!dryRun) {
    if (JSON.stringify(parse(join(root, SPEC))) !== JSON.stringify(spec)) write(root, SPEC, files[SPEC]);
    actions.forEach((action) => action());
    // After the empty file the Composer writes, so the data counts as yours and is never replaced.
    for (const [file, text] of Object.entries(data)) write(root, `public/data/${file}`, text);
  }

  // Last, because it looks at which packages the sources still import.
  const manifest = parse(join(root, "package.json")) ?? JSON.parse(files["package.json"] ?? "{}");
  const before = JSON.stringify(manifest);
  const managed = {};
  const listed = (name) => manifest.dependencies?.[name] ?? manifest.devDependencies?.[name];
  const lists = ["dependencies", "devDependencies"];
  for (const [name, { version, dev }] of Object.entries(packages)) {
    const current = listed(name);
    if (current === undefined) {
      const list = lists[dev ? 1 : 0];
      manifest[list] = Object.fromEntries(Object.entries({ ...manifest[list], [name]: version }).sort(([a], [b]) => (a < b ? -1 : 1)));
      report.installed.push(`${name}@${version}`);
    } else if (current !== version && current === lock.packages[name]) {
      for (const list of lists) if (manifest[list]?.[name]) manifest[list][name] = version;
      report.installed.push(`${name}@${version}`);
    } else if (current !== version) {
      if (current.match(/\d+/)?.[0] !== version.match(/\d+/)[0]) report.warnings.push(`This project uses ${name} ${current}, and the components were made for ${version}.`);
      continue;
    }
    managed[name] = version;
  }
  for (const [name, version] of Object.entries(lock.packages)) {
    if (name in packages || listed(name) !== version || (!dryRun && sourceImports(root, name))) continue;
    for (const list of lists) if (manifest[list]) delete manifest[list][name];
    report.uninstalled.push(name);
  }
  const fresh = !existsSync(join(root, "package.json"));
  if (fresh) report.installed = Object.entries(packages).map(([name, { version }]) => `${name}@${version}`);
  if (!dryRun) {
    if (fresh || JSON.stringify(manifest) !== before) write(root, "package.json", `${JSON.stringify(manifest, null, 2)}\n`);
    write(root, LOCK, `${JSON.stringify({ version: VERSION, files: next, packages: fresh ? Object.fromEntries(Object.entries(packages).map(([name, { version }]) => [name, version])) : managed }, null, 2)}\n`);
  }
  return report;
}

export function create(root, spec, catalog, { dryRun = false, data } = {}) {
  if (existsSync(root) && readdirSync(root).length) throw new Error(`${root} is not empty`);
  compose(spec, catalog);
  if (!dryRun) mkdirSync(root, { recursive: true });
  return apply(root, catalog, { spec, dryRun, data });
}

/** A complete spec made from a CSV file. Creates nothing. */
export function specFromCsv(input, filename, catalog, { name, structures = ["dashboard"], dates } = {}) {
  const { id, file, source, text, rows, currency, notes } = readCsv(input, filename, { dates });
  const heading = id.replace(/-/g, " ");
  let spec = { version: 1, name: name ?? heading[0].toUpperCase() + heading.slice(1), theme: { primary: "#1F6C9F", radius: 8, density: "comfortable", mode: "system" }, format: { locale: currency === "BRL" ? "pt-BR" : "en-US", currency: currency ?? "USD" }, data: { [id]: source } };
  for (const structure of structures) spec = addScreen(spec, { structure }, catalog).spec;
  return { spec, data: { [file]: text }, rows, notes };
}

/** Adds a screen that already works. `data` is the id of a data source, or `{ input, filename }` with a new CSV file. */
export function newScreen(root, { structure, data, id, title, area, dates }, catalog, { dryRun = false } = {}) {
  let spec = readSpec(root);
  let source = data;
  let files, notes = [];
  if (typeof data === "object") {
    const read = readCsv(data.input, data.filename, { dates });
    if (Object.hasOwn(spec.data ?? {}, read.id)) throw new Error(`There is already data named "${read.id}". Use that name, or rename the file.`);
    spec = { ...spec, data: { ...spec.data, [read.id]: read.source } };
    [source, files, notes] = [read.id, { [read.file]: read.text }, read.notes];
  }
  const added = addScreen(spec, { structure, data: source, id, title, area }, catalog);
  const report = apply(root, catalog, { spec: added.spec, dryRun, data: files });
  report.warnings.unshift(...notes);
  return { ...report, screen: added.id };
}

/** Adds something the project does, such as a blog or a cart. See `addModule`. */
export function newModule(root, id, options, catalog, { dryRun = false } = {}) {
  const { spec, added, screens } = addModule(readSpec(root), id, catalog, options);
  return { ...apply(root, catalog, { spec, dryRun }), added, screens };
}

/** Applies small changes to the spec, and then to the project. See `edit`. */
export const change = (root, changes, catalog, { dryRun = false } = {}) => apply(root, catalog, { spec: edit(readSpec(root), changes), dryRun });

/** Adds a part of the project itself, with its code or with a file to fill in. */
export function newPart(root, id, { source, ...entry }, catalog, { dryRun = false } = {}) {
  const spec = readSpec(root);
  if (Object.hasOwn(spec.parts ?? {}, id)) throw new Error(`There is already a part "${id}". Change it in ${SPEC}, or its code in src/parts/${id}.tsx`);
  const target = join(root, "src", "parts", `${id}.tsx`);
  if (source !== undefined && existsSync(target) && read(target) !== normalize(source)) throw new Error(`src/parts/${id}.tsx already exists`);
  return apply(root, catalog, { spec: { ...spec, parts: { ...spec.parts, [id]: entry } }, dryRun, sources: source === undefined ? {} : { [`parts/${id}.tsx`]: source } });
}

/** Turns a ready screen into loose parts that can be moved and mixed. */
export const openScreen = (root, id, catalog, { dryRun = false } = {}) => apply(root, catalog, { spec: takeApart(readSpec(root), id), dryRun });

/** Prepares an existing React project to receive components. */
export function init(root, catalog, { dryRun = false } = {}) {
  if (existsSync(join(root, SPEC))) throw new Error(`${SPEC} already exists here`);
  const manifest = parse(join(root, "package.json"));
  if (!manifest) throw new Error(`There is no package.json in ${root}. Use "create" for a new project.`);
  const report = apply(root, catalog, { spec: { version: 1, kind: "components", name: manifest.name || "App", theme: {} }, dryRun });
  report.warnings.push('Import "src/styles/theme.css" and "src/styles/brand.css" once in your app, in this order.', 'The components import from "@/", which must point to "src" in your bundler and in tsconfig.');
  return report;
}

/** `parts` look like "table:sort,filter" or "button". */
export function add(root, parts, catalog, { dryRun = false } = {}) {
  const spec = readSpec(root);
  const components = { ...spec.components };
  for (const part of parts) {
    const [id, features = ""] = part.split(":");
    components[id] = [...new Set([...(components[id] ?? []), ...features.split(",").filter(Boolean)])];
  }
  return apply(root, catalog, { spec: { ...spec, components }, dryRun });
}

export function removeParts(root, parts, catalog, { dryRun = false } = {}) {
  const spec = readSpec(root);
  const components = { ...spec.components };
  for (const part of parts) {
    const [id, features] = part.split(":");
    if (!Object.hasOwn(components, id)) throw new Error(`"${id}" is not in "components" of ${SPEC}. Parts used by a screen are removed in the screen itself.`);
    if (features === undefined) delete components[id];
    else components[id] = components[id].filter((name) => !features.split(",").includes(name));
  }
  return apply(root, catalog, { spec: { ...spec, components }, dryRun });
}

/** Read only immediate UI component names. Directory entries that are links are ignored. */
export function inventoryParts(folder) {
  const names = readdirSync(folder, { withFileTypes: true })
    .filter(entry => entry.isFile() && !/\.(test|spec|stories|d)\./i.test(entry.name) && /\.(jsx?|tsx?|vue|svelte)$/i.test(entry.name))
    .map(entry => entry.name.replace(/\.[^.]+$/, "")).sort();
  if (names.length > 500) throw new Error("Choose a smaller folder of up to 500 components.");
  return names;
}
