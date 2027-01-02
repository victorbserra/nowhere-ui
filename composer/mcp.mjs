import { auditSource } from "./audit.mjs";
import { targets } from "./platform.mjs";
import { adapt, adaptNext } from "./next-local.mjs";
import { nextParts } from "./next.mjs";
import { McpServer, ResourceTemplate } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { readFileSync, realpathSync } from "node:fs";
import { basename, dirname, isAbsolute, relative, resolve } from "node:path";
import { z } from "zod";
import { kit, kits, loadCatalog } from "./catalog.mjs";
import { validate, VERSION } from "./compose.mjs";
import { explain, search } from "./edit.mjs";
import { addModule, missing, MODULES, modules } from "./modules.mjs";
import { change as changeOf, operations, spec } from "./operations.mjs";
import { inventoryParts, apply, change, create, newModule, newPart, newScreen, openScreen, readSpec, specFromCsv } from "./project.mjs";
import { schema, schemaOf } from "./schema.mjs";

import { reviewInstructions } from "./review.mjs";

const INSTRUCTIONS = `${reviewInstructions}

Builds React sites and apps from tested parts. A file, nowhere.json (the spec), says what the project has, and the server writes the code.

Begin with find_combos, giving the situation in the words of the person. Interactive combos return state and a portable app. Advance them through run_combo. A project recipe is a solved case: a spec that works, the reason of each choice, what changes when the need is another, and how to check. Reason from one or two of them with get_combo, keeping only the choices whose reason is still true.
Without a close combo, plan_project makes a complete spec from a type (site, shop, tool, system, dashboard, assistant), a name, a language and the columns of the data. Read assumed to the person and confirm it. Then create_project with that spec.
To choose by hand, know what it is for. A public site (company, person, product, shop window): kind "site", from get_kit company-site. A site with a shop, a customer portal or an internal system inside: also kind "site", with areas, from get_kit company-with-shop. A system, dashboard or assistant: kind "app", from the other kits, or from the person's CSV file with create_project and csv. Then change the spec, check_spec, and create_project with spec.
Think in what the project does: list_modules has pages, blog, contact, catalog, cart, orders, account, roles, records, import, dashboard and assistant. add_module writes the screens and brings what it depends on. Then call what_is_missing: it lists what blocks the project, what somebody will miss, and ideas. Take who: owner to the person, one question at a time, and do who: builder yourself.
A screen with structure "page" is a blank canvas: its content is a tree where any part with anywhere: true goes inside any other that takes children. The other structures are ready screens. take_apart turns a dashboard into a page.
Nothing fits? write_part makes a part of the project, with your code, that is then used like any other. For something used once, { "use": "code", "name": "my-idea" } gives a file in src/code to write.
Texts must be true: ask the person for names, numbers, prices and testimonials, and never invent them.
Existing app: read_project, then change_project with small changes, or add_screen. Use preview first when files could be removed.
Details: search_parts finds a part by what it does. describe_part gives its options and a valid example.
A problem has a path, a message and a fix. The path works as it is in change_project.
Never write by hand something that search_parts returns. After writing, run npm install and npm run build in the project.`;

const folder = z.string().default(".").describe("Project folder, inside the one where this server runs");
const preview = z.boolean().default(false).describe("Only reports what would happen");
const dates = z.enum(["dmy", "mdy"]).optional().describe("Order of the dates in the file, when 03/04/2026 could be both");

export function createServer(root = process.cwd(), inspectOnly = false) {
  const catalog = loadCatalog();
  const structures = Object.keys(catalog.items).filter((id) => catalog.items[id].zones);
  const server = new McpServer({ name: "nowhere-ui", version: VERSION }, { instructions: inspectOnly ? "Inspect and plan only. Use the host terminal for reviewed changes. Keep routes and styles intact." : INSTRUCTIONS });

  /** The client only gets to read and write below the folder the user started the server in. */
  function locate(path) {
    const base = realpathSync(root);
    const target = resolve(base, path);
    let existing = target;
    for (;;) { try { existing = realpathSync(existing); break; } catch { existing = dirname(existing); } }
    for (const candidate of [target, existing]) {
      const from = relative(base, candidate);
      if (from.startsWith("..") || isAbsolute(from)) throw new Error(`"${path}" is outside the folder of this server`);
    }
    return target;
  }
  function readFile(path) {
    if (!/\.csv$/i.test(path)) throw new Error(`"${path}" is not a CSV file`);
    return { input: readFileSync(locate(path)), filename: basename(path) };
  }
  const tool = (name, description, inputSchema, annotations, run) => server.registerTool(name, { description, inputSchema, annotations }, async (input) => {
    try { return { content: [{ type: "text", text: JSON.stringify(run(input)) }] }; }
    catch (error) { return { isError: true, content: [{ type: "text", text: error.problems ? JSON.stringify({ problems: error.problems }) : error.message }] }; }
  });
  const reads = { readOnlyHint: true, openWorldHint: false };
  const writes = { readOnlyHint: false, destructiveHint: false, openWorldHint: false };
  const changes = { ...writes, destructiveHint: true };
  /** Lists that are empty say nothing. */
  const brief = (report, dryRun) => ({ ...(dryRun ? { preview: true } : {}), ...Object.fromEntries(Object.entries(report).filter(([, value]) => !Array.isArray(value) || value.length)), ...(!dryRun && (report.installed.length || report.uninstalled.length) ? { next: "npm install" } : {}) });

  tool("audit_source", "Review web and native UI source locally. Returns relative paths, lines and checks. Never executes project code.", {
    folder: z.string().min(1).max(300).default(".")
  }, reads, ({ folder }) => auditSource(locate(folder)));
  tool("inspect_ui", "Inspect an existing web or native app and preview component files without writing.", {
    target: z.enum(targets), folder: z.string().min(1).max(300).default("."), parts: z.array(z.string().max(60)).max(nextParts.length).default([])
  }, reads, ({ target, folder, parts }) => adapt(locate(folder), catalog, target, parts));
  tool("inspect_next", "Inspect a local Next.js project and preview changes without writing. Let the host agent run the CLI after review.", {
    folder: z.string().min(1).max(300).default("."), parts: z.array(z.enum(nextParts)).max(nextParts.length).default([])
  }, reads, ({ folder, parts }) => adaptNext(locate(folder), catalog, parts));
  const known = Object.fromEntries(operations(catalog).map((one) => [one.name, one]));
  tool("export_application", known.export_application.description, known.export_application.input, reads, known.export_application.run);
  tool("render_screen", known.render_screen.description, known.render_screen.input, reads, known.render_screen.run);
  tool("plan_ui", known.plan_ui.description, known.plan_ui.input, reads, known.plan_ui.run);
  if (inspectOnly) {
    const plan = known.plan_next;
    tool(plan.name, plan.description, plan.input, reads, plan.run);
    return server;
  }
  for (const op of Object.values(known).filter(item => item.review)) {
    if (op.name === "visual_parity") tool(op.name, op.description, op.input, reads, op.run);
    else tool(op.name, op.description + " Optional folder lists component names inside the server root.", {
      ...op.input, folder: z.string().min(1).max(300).optional().describe("Directory with component files, e.g. components/ui. Only direct file names are read.")
    }, reads, ({ folder, ...data }) => op.run(folder ? { ...data, parts: [...new Set([...(data.parts ?? []), ...inventoryParts(locate(folder))])] } : data));
  }
  for (const name of ["demo_images","read_draft_link","wordpress_blog","run_combo", "find_combos", "get_combo", "plan_project", "get_kit", "configure_performance", "plan_next", "check_spec"]) tool(name, known[name].description, known[name].input, reads, known[name].run);
  tool("search_parts", known.search_parts.description, { ...known.search_parts.input, folder: z.string().optional().describe("Also looks at the parts of this project") }, reads, ({ query, level, folder: path }) => search(query, catalog, { level, spec: path ? readSpec(locate(path)) : undefined }));
  tool("describe_part", known.describe_part.description, { ...known.describe_part.input, folder: z.string().optional().describe("For a part of this project") }, reads, ({ id, source, folder: path }) => {
    const project = path ? readSpec(locate(path)) : undefined;
    return { ...explain(id, catalog, kits().map(kit), project), options: schemaOf(id, catalog, project), ...(source ? { source: catalog.items[id] ? catalog.files[catalog.items[id].file] : readFileSync(locate(`${path}/src/parts/${id}.tsx`), "utf8") } : {}) };
  });
  tool("create_project", "Writes a new project to a new or empty folder. Give one of: csv, to start from the data of the person, or spec.", {
    folder: z.string().describe("New folder, inside the one where this server runs"),
    csv: z.string().optional().describe("Path of a CSV file. The types of the columns are worked out from the values"),
    structures: z.array(z.enum(structures)).min(1).optional().describe("With csv: the screens to make. Default: dashboard"),
    name: z.string().min(1).optional().describe("With csv: name of the app"),
    dates, spec: spec.optional(), preview,
  }, writes, (input) => {
    if (Boolean(input.csv) === Boolean(input.spec)) throw new Error("Give either csv or spec");
    const target = locate(input.folder);
    if (input.spec) return brief(create(target, input.spec, catalog, { dryRun: input.preview }), input.preview);
    const file = readFile(input.csv);
    const made = specFromCsv(file.input, file.filename, catalog, { name: input.name, structures: input.structures, dates: input.dates });
    const report = create(target, made.spec, catalog, { dryRun: input.preview, data: made.data });
    report.warnings.unshift(...made.notes);
    return { ...brief(report, input.preview), rows: made.rows, spec: made.spec };
  });
  tool("read_project", "The spec of a project, and what is different between the spec and the files.", { folder }, reads, (input) => {
    const path = locate(input.folder);
    const current = readSpec(path);
    const problems = validate(current, catalog);
    return { spec: current, ...(problems.length ? { problems } : { pending: brief(apply(path, catalog, { dryRun: true }), true) }) };
  });
  tool("change_project", "Makes small changes to the spec of a project and updates its files. Nothing is written when the result has a problem. Files edited by hand are kept, and their new version goes to .nowhere/incoming.", {
    folder,
    changes: z.array(changeOf).min(1), preview,
  }, changes, (input) => brief(change(locate(input.folder), input.changes, catalog, { dryRun: input.preview }), input.preview));
  tool("add_screen", "Adds a screen that already works, made from the fields of its data. Adjust it later with change_project.", {
    folder, structure: z.enum(structures), title: z.string().min(1).optional(), id: z.string().optional(), area: z.string().optional().describe("Id of an entry of areas, in a site"),
    data: z.string().optional().describe("Id of data the project has. Not needed when there is only one"),
    csv: z.string().optional().describe("Path of a CSV file with new data"), dates, preview,
  }, changes, (input) => {
    if (input.csv && input.data) throw new Error("Give either csv or data");
    return brief(newScreen(locate(input.folder), { ...input, data: input.csv ? readFile(input.csv) : input.data }, catalog, { dryRun: input.preview }), input.preview);
  });
  const moduleId = z.enum(Object.keys(MODULES));
  tool("list_modules", "What a project can do, such as a blog, a cart or an account. level ready: works as it is, once the texts are written. level base: the screens work and need a server, described in needs. With folder, has says what the project already does.", { folder: z.string().optional().describe("Project folder") }, reads, ({ folder: path }) => modules(catalog, path ? readSpec(locate(path)) : undefined));
  tool("add_module", "Adds something the project does, with every screen it takes, and what it depends on. Its texts are samples to replace. Give folder to change a project, or spec to get a new spec back.", {
    folder: z.string().optional().describe("Project folder, inside the one where this server runs"), spec: spec.optional(), module: moduleId, data: z.string().optional().describe("For records, import and dashboard: which data, when there is more than one"), area: z.string().optional().describe("In a site: the area where the team works"), preview,
  }, changes, ({ folder: path, spec: value, module, preview: dryRun, ...options }) => {
    if (Boolean(path) === Boolean(value)) throw new Error("Give either folder or spec");
    if (path) { const target = locate(path); const report = newModule(target, module, options, catalog, { dryRun }); return { ...brief(report, dryRun), missing: dryRun ? undefined : missing(readSpec(target), catalog).filter(({ weight }) => weight === "blocks") }; }
    const problems = validate(value, catalog);
    // A spec without screens is a fair place to start.
    if (problems.some(({ path: at }) => at !== "spec.screens")) return { problems };
    const made = addModule(value, module, catalog, options);
    return { ...made, missing: missing(made.spec, catalog) };
  });
  tool("what_is_missing", "What a project still needs, worked out from what it has. weight blocks: it does not work without this. soon: somebody will miss it. idea: it gets better. who: owner is a question for the person, builder is work for you. fix.module goes to add_module, and fix.change to change_project.", { folder: z.string().optional(), spec: spec.optional() }, reads, ({ folder: path, spec: value }) => {
    if (Boolean(path) === Boolean(value)) throw new Error("Give either folder or spec");
    const current = value ?? readSpec(locate(path));
    const problems = validate(current, catalog);
    return problems.length ? { problems } : { missing: missing(current, catalog) };
  });
  tool("write_part", "Makes a part of this project for something the catalog does not have. The code gets the props you describe, and goes to src/parts. Then use it in any page by its id. Import library elements from \"@/ui/...\" and use the color tokens (bg-card, text-foreground). The answer says what in the code breaks the rules.", {
    folder, id: z.string().describe("Lowercase with hyphens: price-calculator. The code must export PriceCalculator"), purpose: z.string().min(1).describe("What it is for, so people and agents find it"),
    words: z.array(z.string()).optional().describe("Other names people use for it"),
    props: z.record(z.string(), z.record(z.string(), z.unknown())).optional().describe('For example { "title": { "type": "text", "required": true }, "children": { "type": "parts" } }. Types: text, number, boolean, choice (options), link, image, icon, date, parts, list (of)'),
    source: z.string().optional().describe("The TSX file. Without it, a file to fill in is made"), preview,
  }, writes, ({ folder: path, id, preview: dryRun, ...entry }) => brief(newPart(locate(path), id, JSON.parse(JSON.stringify(entry)), catalog, { dryRun }), dryRun));
  tool("take_apart", "Turns a dashboard into a page of loose parts, to move, remove or mix them freely. There is no way back other than changing it again.", { folder, screen: z.string(), preview }, changes, (input) => brief(openScreen(locate(input.folder), input.screen, catalog, { dryRun: input.preview }), input.preview));
  tool("apply_project", "Makes the files of a project match its nowhere.json, or a whole new spec. For small changes, use change_project.", { folder, spec: spec.optional(), preview }, changes, (input) => brief(apply(locate(input.folder), catalog, { ...(input.spec ? { spec: input.spec } : {}), dryRun: input.preview }), input.preview));

  const json = (uri, value) => ({ contents: [{ uri: uri.href, mimeType: "application/json", text: JSON.stringify(value) }] });
  server.registerResource("schema", "nowhere://schema", { title: "Schema of nowhere.json", description: "JSON Schema with every option", mimeType: "application/json" }, (uri) => json(uri, schema(catalog)));
  server.registerResource("kit", new ResourceTemplate("nowhere://kits/{id}", { list: () => ({ resources: kits().map((id) => ({ uri: `nowhere://kits/${id}`, name: id, mimeType: "application/json" })) }) }), { title: "Kits", description: "Complete specs to start from" }, (uri, { id }) => json(uri, kit(id)));
  server.registerPrompt("build-app", { title: "Build a site or an app", description: "From an idea or a CSV file to a working project", argsSchema: { idea: z.string().describe("What it is for, and the CSV file if there is one") } }, ({ idea }) => ({ messages: [{ role: "user", content: { type: "text", text: `Build this with Nowhere UI: ${idea}\n\nChoose the structures by what the person needs to do, not by looks. Say which screens you will make before you create the project. When it is created, install it, build it, and tell me what does not work without a server.` } }] }));
  return server;
}

export const start = (inspectOnly = false) => createServer(process.cwd(), inspectOnly).connect(new StdioServerTransport());
