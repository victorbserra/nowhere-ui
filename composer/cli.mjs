#!/usr/bin/env node
import {blogTemplate} from "./wordpress.mjs";
import {liveCards,liveIds,runCombo} from "./live.mjs";
import { writeApplication } from "./application-local.mjs";
import { renderScreen } from "./screen.mjs";
import { auditSource } from "./audit.mjs";
import { adapt } from "./next-local.mjs";
import { mkdirSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { basename, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { combo, comboCards, combos, DEFAULT_KIT, kit, kits, loadCatalog } from "./catalog.mjs";
import { SpecError, validate, VERSION } from "./compose.mjs";
import { readCsv } from "./csv.mjs";
import { explain, findCombos, search } from "./edit.mjs";
import { missing, modules } from "./modules.mjs";
import { nextSteps, plan, TYPES } from "./plan.mjs";
import { add, apply, change, create, init, newModule, newPart, newScreen, openScreen, removeParts, specFromCsv } from "./project.mjs";
import { schema, schemaOf } from "./schema.mjs";
import { suggest } from "./validate.mjs";

const HELP = `Nowhere UI ${VERSION}

Start
  playground                     Open the visual editor locally (--port 4196)
  create <folder>                New site or app. Choose where it starts:
      --data <file.csv>            your own data, with screens made for it (--screen dashboard,list-detail)
      --combo <${combos().join("|")}>
      --type <${Object.keys(TYPES).join("|")}>
                                   planned from choices: --name, --language en|pt|it|es, --currency, --modules blog,cart, --data
      --kit <${kits().join("|")}>
      --spec <file.json>
  app <target> <new-folder>      Export an app using --kit or --spec, optional --full and --preview
  screen <target> <file.json>    Print one portable screen as source or --json
  audit                          Review local UI sources without running them
  vue | nuxt | react-native      Same inspect/plan/apply workflow for existing projects
  next                           Inspect an existing Next.js project locally
  next plan <parts...>           Preview isolated client entries and dependencies
  next apply <parts...>          Add missing files only, without changing routes or CSS
  init                           Prepare a React project that already exists

Find
  wordpress <magazine|journal|library> <new-folder> --language pt
  run-combo <id> [input.json]    Run a portable combo with optional state, fields and action
  combos [situation]             Situations already solved: combos "my team updates orders all day"
  combo <id>                     The reasons, what can vary, when not to use it and how to check
  search <words>                 Find parts by what they do: search "pick a date"
  explain <part>                 When to use it, options, an example, files and packages
  list                           Everything in the catalog
  modules                        What a project can do, and what this one already does
  missing                        What this project still needs, from what blocks it to ideas
  schema                         JSON Schema of nowhere.json, for your editor

Change
  add-module <module>            Something the project does: add-module cart (--data <id> --area <id>)
  add-screen <structure>         New screen that already works (--data <id or file.csv> --title <text> --id <id> --area <id>)
  take-apart <screen>            Turn a dashboard into loose parts, to move and mix them
  new-part <id>                  A part of your own (--purpose <text>). Its code goes in src/parts
  add <part>[:features]          Loose components: add button table:sort,filter
  remove <part>[:features]
  set <path> <value>             set theme.primary "#0A7A5A"
  unset <path>                   unset screens.sales.zones.charts[0]
  insert <path> <value>          Add to a list: insert screens.sales.zones.table[0].features drag
  apply                          Bring the project in line with nowhere.json
  set performance.prefetch false Disable speculative page loads
  check                          Show what "apply" would do

AI
  mcp --inspect-only             Only inspect and plan UI changes (--config for the host)
  mcp                            Start the MCP server (--config shows how to register it)
  serve                          The API and the public MCP, on this computer (--port 4311)

Every command takes --json, for scripts and agents. The ones that write take --preview, which changes nothing.
In a CSV where 03/04/2026 could be two dates, add --dates dmy or --dates mdy.
`;

const OPTIONS = {
  full: { type: "boolean" },
  kit: { type: "string" }, combo: { type: "string" }, port: { type: "string" }, purpose: { type: "string" }, spec: { type: "string" }, type: { type: "string" }, language: { type: "string" }, currency: { type: "string" }, modules: { type: "string" }, data: { type: "string" }, screen: { type: "string" }, name: { type: "string" }, title: { type: "string" }, id: { type: "string" }, area: { type: "string" }, dates: { type: "string" },
  "inspect-only": { type: "boolean" }, json: { type: "boolean" }, preview: { type: "boolean" }, config: { type: "boolean" }, help: { type: "boolean", short: "h" }, version: { type: "boolean", short: "v" },
};
const COMMANDS = ["wordpress","run-combo", "app", "screen", "audit", "vue", "nuxt", "react-native", "next", "create", "init", "search", "explain", "list", "modules", "missing", "schema", "add-module", "add-screen", "take-apart", "new-part", "add", "remove", "set", "unset", "insert", "apply", "check", "combos", "combo", "mcp", "serve"];
const readJson = (path) => { try { return JSON.parse(readFileSync(path, "utf8").replace(/^\uFEFF/, "")); } catch (error) { throw new Error(`Cannot read ${path}: ${error.message}`); } };
/** In a terminal, text comes without quotes. */
const readValue = (text) => { try { return JSON.parse(text); } catch { return text; } };

function printReport(report, preview) {
  const line = (label, items) => { if (items.length) console.log(`${label} (${items.length})\n${items.map((item) => `  ${item}`).join("\n")}`); };
  line(preview ? "Would write" : "Written", report.written);
  line(preview ? "Would remove" : "Removed", report.removed);
  line("Kept, because you edited them", report.kept);
  line(preview ? "Would propose, because you edited them" : "You edited these. The new version is in .nowhere/incoming", report.conflicts);
  line("Packages to install", report.installed);
  line("Packages no longer needed", report.uninstalled);
  line("Warnings", report.warnings);
  if (["written", "removed", "conflicts", "installed", "uninstalled"].every((key) => !report[key].length)) console.log("Nothing to change.");
}

const printParts = (parts) => console.log(parts.map(({ id, level, purpose, features }) => `${id.padEnd(15)}${level.padEnd(11)}${purpose}${features ? ` [${features.join(", ")}]` : ""}`).join("\n"));

/** A project from choices. Data comes from a CSV file, when there is one. */
function planned(folder, options, catalog) {
  const read = options.data ? readCsv(readFileSync(options.data), basename(options.data), { dates: options.dates }) : undefined;
  const made = plan({ type: options.type, name: options.name ?? basename(resolve(folder)), language: options.language, currency: options.currency ?? read?.currency, modules: options.modules?.split(","), ...(read ? { data: [{ id: read.id, source: read.source }] } : {}) }, catalog);
  return { ...made, data: { ...made.data, ...(read ? { [read.file]: read.text } : {}) }, notes: [...(read?.notes ?? []), ...made.assumed.map(({ what, why }) => `${what}. ${why}`)] };
}

/** Each command returns what `--json` shows, and how to show it to a person. */
function run(command, args, options) {
  if(options.full && command!=="app") throw new Error("--full goes with app");
  const catalog = loadCatalog();
  const cwd = process.cwd();
  const dryRun = Boolean(options.preview);
  const project = existsSync("nowhere.json") ? (() => { try { return readJson("nowhere.json"); } catch { return undefined; } })() : undefined;
  const need = (count, usage) => { if (args.length < count) throw new Error(`Use it like: nowhere-ui ${usage}`); };
  const report = (result, next = []) => {
    const steps = dryRun ? [] : [...(result.conflicts.length ? ["Merge the files in .nowhere/incoming"] : []), ...next, ...(result.installed.length || result.uninstalled.length ? ["npm install"] : [])];
    return { value: { ...(dryRun ? { preview: true } : {}), ...result, next: steps }, print: () => { printReport(result, dryRun); if (steps.length) console.log(`\nNext:\n${steps.map((step) => `  ${step}`).join("\n")}`); } };
  };
  if (options.dates && !["dmy", "mdy"].includes(options.dates)) throw new Error('--dates must be "dmy" or "mdy"');

  switch (command) {
    case "wordpress": {
      need(2,"wordpress <layout> <new-folder>");
      const {files}=blogTemplate(args[0],options.language);
      if(!dryRun){
        mkdirSync(args[1]);
        for(const [file,data] of Object.entries(files)) writeFileSync(resolve(args[1],file),data,{flag:"wx"});
      }
      const value={files:Object.keys(files),preview:dryRun};
      return {value,print:()=>console.log(value.files.join("\n"))};
    }
    case "screen": {
      need(2, "screen <target> <file.json>");
      const value = renderScreen(args[0], readJson(args[1]));
      return { value, print: () => process.stdout.write(value.code) };
    }
    case "audit": {
      if (args.length) throw new Error("Run audit from the project directory");
      const value = auditSource(cwd);
      return { value, print() {
        console.log(value.status, value.scanned, "files", value.counts);
        for (const f of value.findings) console.log(f.path + ":" + f.line, f.rule, f.action, f.verify);
        for (const f of value.skipped) console.log("Skipped", f.path, f.reason);
        if (value.truncated) console.log("Report truncated");
        console.log(value.guidance);
      } };
    }
    case "vue": case "nuxt": case "react-native": case "next": {
      const [mode = "inspect", ...parts] = args;
      if (!["inspect", "plan", "apply"].includes(mode) || (mode === "inspect" ? parts.length : !parts.length))
        throw new Error("Use inspect, plan <parts...> or apply <parts...>");
      const value = adapt(cwd, catalog, command, parts, mode === "apply" && !dryRun);
      return { value, print: () => console.log(JSON.stringify(value, null, 2)) };
    }
    case "app":
    case "create": {
      need(1, "create <folder> --data sales.csv");
      if (!options.type) for (const only of ["language", "currency", "modules"]) if (options[only]) throw new Error(`--${only} goes with --type`);
      if ([options.kit, options.combo, options.spec, options.type ?? options.data].filter(Boolean).length > 1) throw new Error("Use only one of --kit, --combo, --spec, --type and --data");
      if (options.screen && !options.data) throw new Error("--screen goes with --data");
      if (options.type && options.screen) throw new Error("With --type, use --modules to choose the screens");
      const made = options.type ? planned(command==="app" ? args[1] : args[0], options, catalog) : options.data
        ? specFromCsv(readFileSync(options.data), basename(options.data), catalog, { name: options.name, structures: options.screen?.split(","), dates: options.dates })
        : { spec: options.spec ? readJson(options.spec) : options.combo ? combo(options.combo).model : kit(options.kit ?? DEFAULT_KIT), notes: [] };
      const spec = options.name ? { ...made.spec, name: options.name } : made.spec;
      if (command === "app") {
        if(args.length!==2) throw new Error("Use app <target> <new-folder>");
        const value=writeApplication(args[1],args[0],spec,catalog,{full:options.full,preview:dryRun,data:made.data,samples:!options.spec&&!options.data&&!options.type});
        return {value,print(){console.log(value.runtime, value.screens+" screens",value.items+" catalog items",value.files.length+" files",dryRun?"(preview)":args[1]); for(const warning of value.warnings) console.warn(warning);}};
      }
      const result = create(resolve(args[0]), spec, catalog, { dryRun, data: made.data });
      if (options.type && !dryRun) { writeFileSync(resolve(args[0], "NEXT-STEPS.md"), nextSteps(made, catalog)); result.written.push("NEXT-STEPS.md"); }
      result.warnings.unshift(...made.notes);
      const shown = report(result, [`cd ${args[0]}`]);
      if (!dryRun) shown.value.next.push("npm run dev");
      return shown;
    }
    case "init": return report(init(cwd, catalog, { dryRun }));
    case "add": need(1, "add button table:sort,filter"); return report(add(cwd, args, catalog, { dryRun }));
    case "remove": need(1, "remove table:sort"); return report(removeParts(cwd, args, catalog, { dryRun }));
    case "add-screen": {
      need(1, "add-screen dashboard --data sales.csv");
      const data = options.data && /\.csv$/i.test(options.data) ? { input: readFileSync(options.data), filename: basename(options.data) } : options.data;
      return report(newScreen(cwd, { structure: args[0], data, id: options.id, title: options.title, area: options.area, dates: options.dates }, catalog, { dryRun }));
    }
    case "add-module": {
      need(1, "add-module cart");
      const added = newModule(cwd, args[0], { data: options.data, area: options.area }, catalog, { dryRun });
      return report(added, ["nowhere-ui missing"]);
    }
    case "modules": {
      const all = modules(catalog, project);
      return { value: { modules: all }, print: () => console.log(all.map(({ id, level, purpose, needs, has }) => `${has ? "*" : " "} ${id.padEnd(12)}${level.padEnd(7)}${purpose}${needs ? `. Needs: ${needs}` : ""}`).join("\n") + (project ? "\n\n* already in this project" : "")) };
    }
    case "missing": {
      if (!project) throw new Error("There is no nowhere.json here");
      const problems = validate(project, catalog);
      if (problems.length) throw new SpecError(problems);
      const found = missing(project, catalog);
      const TITLES = { blocks: "Does not work without this", soon: "Somebody will miss this", idea: "Ideas" };
      const how = ({ module, data, change }) => (module ? `nowhere-ui add-module ${module}${data ? ` --data ${data}` : ""}` : `nowhere-ui insert ${change.path} ${change.value}`);
      return { value: { missing: found }, print: () => console.log(found.length ? Object.entries(TITLES).filter(([weight]) => found.some((one) => one.weight === weight)).map(([weight, title]) => `${title}\n${found.filter((one) => one.weight === weight).map(({ what, why, fix }) => `  ${what}\n    ${why}${fix ? `\n    ${how(fix)}` : ""}`).join("\n")}`).join("\n\n") : "Nothing is missing.") };
    }
    case "take-apart": need(1, "take-apart sales"); return report(openScreen(cwd, args[0], catalog, { dryRun }));
    case "new-part": {
      if (!args.length || !options.purpose) throw new Error('Use it like: nowhere-ui new-part price-calculator --purpose "Works out the price of a table"');
      return report(newPart(cwd, args[0], { purpose: options.purpose }, catalog, { dryRun }), [`Write src/parts/${args[0]}.tsx`, `Describe its props in nowhere.json, in parts.${args[0]}.props`]);
    }
    case "set": case "insert":
      need(2, `${command} <path> <value>`);
      return report(change(cwd, [{ op: command, path: args[0], value: readValue(args.slice(1).join(" ")) }], catalog, { dryRun }));
    case "unset": need(1, "unset <path>"); return report(change(cwd, args.map((path) => ({ op: "remove", path })), catalog, { dryRun }));
    case "apply": return report(apply(cwd, catalog, { dryRun }));
    case "check": { const result = apply(cwd, catalog, { dryRun: true }); return { value: { preview: true, ...result }, print: () => printReport(result, true) }; }
    case "combos": {
      const cards = [...comboCards(), ...liveCards];
      const found = args.length ? findCombos(args.join(" "), cards) : cards;
      return { value: { combos: found.map(({ words: _, ...card }) => card) }, print: () => console.log(found.length ? found.map(({ id, title, situation }) => `${id}\n  ${title}\n  ${situation}`).join("\n\n") : "Nothing close. See all of them with: nowhere-ui combos") };
    }
    case "run-combo":
    case "combo": {
      if(command==="run-combo" || liveIds.includes(args[0])){
        need(1,"run-combo <id> [input.json]");
        const value=runCombo({...(args[1]?readJson(args[1]):{}),id:args[0],...(options.language?{language:options.language}:{})});
        return {value,print:()=>console.log(JSON.stringify(value,null,2))};
      }
      need(1, "combo team-updates-records");
      const found = combo(args[0]);
      return { value: found, print: () => console.log(`${found.title}\n${found.situation}\n\nWhy it is like this\n${found.why.map(({ choice, because }) => `  ${choice}\n    ${because}`).join("\n")}\n\nWhat can vary\n${found.varies.map(({ when, then }) => `  ${when}\n    ${then}`).join("\n")}\n\nWhen not to use it\n${found.avoid.map(({ when, use }) => `  ${when}\n    ${use}`).join("\n")}\n\nHow to check\n${found.check.map((one) => `  ${one}`).join("\n")}\n\nStart from it: nowhere-ui create <folder> --combo ${found.id}`) };
    }
    case "search": {
      need(1, 'search "pick a date"');
      const parts = search(args.join(" "), catalog, { spec: project });
      return { value: { parts }, print: () => (parts.length ? printParts(parts.slice(0, 8)) : console.log("Nothing found. Try other words, or see: nowhere-ui list")) };
    }
    case "list": { const parts = search("", catalog, { spec: project }); return { value: { parts }, print: () => printParts(parts) }; }
    case "explain": {
      need(1, "explain table");
      const part = { ...explain(args[0], catalog, kits().map(kit), project), options: schemaOf(args[0], catalog, project) };
      return { value: part, print: () => {
        console.log(`${part.id} (${part.level})\n${part.purpose}${part.avoid ? `\nAvoid: ${part.avoid}` : ""}`);
        if (part.features) console.log(`\nFeatures\n${Object.entries(part.features).map(([name, { purpose, conflicts }]) => `  ${name.padEnd(12)}${purpose}${conflicts ? ` (not with ${Object.keys(conflicts).join(", ")})` : ""}`).join("\n")}`);
        if (part.goesIn) console.log(`\nGoes in: ${part.goesIn.join(", ")}`);
        if (part.zones) console.log(`\nZones\n${Object.entries(part.zones).map(([zone, { accepts, min, max }]) => `  ${zone.padEnd(14)}${accepts[0] === "*" ? "any part" : accepts.join(" or ")}${min ? ", required" : ""}, up to ${max}`).join("\n")}`);
        if (part.props) console.log(`\nOptions\n${Object.entries(part.props).map(([name, { type, required, options, note }]) => `  ${name.padEnd(14)}${options ? options.join(" | ") : type}${required ? ", required" : ""}${note ? `. ${note}` : ""}`).join("\n")}`);
        if (part.example) console.log(`\nExample\n${JSON.stringify(part.example, null, 2)}`);
        console.log(`\nTo use it in your code\n${part.level === "own" ? "" : `  nowhere-ui add ${part.id}\n`}  ${part.import}\n\nPackages: ${part.packages.join(", ") || "none"}\nFiles: ${part.files.length}`);
      } };
    }
    case "schema": { const value = schema(catalog, project); return { value, print: () => console.log(JSON.stringify(value, null, 2)) }; }
    default: throw new Error(`"${command}" is not a command. ${suggest(command, COMMANDS)}`);
  }
}

async function main() {
  const json = process.argv.includes("--json");
  try {
    const { values: options, positionals: [command, ...args] } = parseArgs({ allowPositionals: true, options: OPTIONS });
    if (options.version) return console.log(VERSION);
    if (options.help || !command) return console.log(HELP);
    if (command === "mcp") {
      if (options.config) return console.log(JSON.stringify({ mcpServers: { "nowhere-ui": { command: process.execPath, args: [fileURLToPath(import.meta.url), "mcp", ...(options["inspect-only"] ? ["--inspect-only"] : [])] } } }, null, 2));
      return await (await import("./mcp.mjs")).start(options["inspect-only"]);
    }
    if (command === "serve" || command === "playground") {
      const port = Number(options.port ?? (command === "playground" ? 4196 : 4311));
      if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Use a port from 1 to 65535");
      if (command === "playground") {
        await (await import("./playground.mjs")).playground(port);
        const url = "http://127.0.0.1:" + port + "/";
        return console.log(json ? JSON.stringify({ ok: true, url }) : "Nowhere UI Playground · " + url);
      }
      await (await import("./serve.mjs")).serve(port);
      return console.log(`API: http://127.0.0.1:${port}/openapi.json\nMCP: http://127.0.0.1:${port}/mcp`);
    }
    const { value, print } = run(command, args, options);
    if (json) console.log(JSON.stringify(command === "schema" ? value : { ok: true, ...value }));
    else print();
  } catch (error) {
    if (json) console.log(JSON.stringify({ ok: false, error: error.message, ...(error.problems ? { problems: error.problems } : {}) }));
    else console.error(error.message);
    process.exitCode = 1;
  }
}

main();
