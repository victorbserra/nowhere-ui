import demos from "./demo-images.json" with { type:"json" };
import {blogTemplate,layouts} from "./wordpress.mjs";
import {liveCards,liveIds,liveInput,runCombo} from "./live.mjs";
import { application, appTargets } from "./application.mjs";
import { renderScreen, screenTargets, screenSpec } from "./screen.mjs";
import { platformBundle, targets } from "./platform.mjs";
import { nextBundle, nextParts } from "./next.mjs";
import { settings, defaults } from "./performance.mjs";
import { reviewOperations } from "./review.mjs";
import { z } from "zod";
import { combo, comboCards, combos, DEFAULT_KIT, kit, kits, loadCatalog } from "./catalog.mjs";
import { compose, SpecError, validate } from "./compose.mjs";
import { applyDesign, checkDesign, DESIGNS, OPENING, SCHEMES } from "./design.mjs";
import { edit, explain, findCombos, search } from "./edit.mjs";
import { addModule, missing, MODULES, modules, placeModule } from "./modules.mjs";
import { FIELDS, plan, TYPES } from "./plan.mjs";
import { schemaOf } from "./schema.mjs";
import { LANGUAGES } from "./texts.mjs";
import { LAYOUT } from "./validate.mjs";

const PLACES = ["area", "site", "home"];
const WHERE = "area: a part of the site with its own menu. site: a page in the main menu, like the others. home: a band of the first page";
const said = (groups) => Object.entries(groups).map(([name, options]) => `${name}: ${options.join(", ")}`).join(". ");
const LAYOUTS = `menu and footer are for sites, app is for the screens of an app. ${said(LAYOUT)}`;
const OPENINGS = `The first band of a site. ${said(OPENING)}`;

export const spec = z.record(z.string(), z.unknown()).describe("The content of nowhere.json");
export const change = z.object({
  op: z.enum(["set", "remove", "insert", "move"]).describe("insert adds to a list, at [n] or at the end. move changes the place in a list"),
  path: z.string().describe("For example theme.primary or screens.sales.zones.charts[0].form"),
  value: z.unknown().optional().describe("For set and insert"),
  to: z.number().int().min(0).optional().describe("For move: the new position"),
});

const checked = (value, catalog) => {
  const problems = validate(value, catalog);
  if (problems.length) throw new SpecError(problems);
  return value;
};

/**
 * What the library knows and works out, without reading or writing any project: the same question always has the same answer.
 * The MCP of the computer, the API and the public MCP are made from this list. `api: true` is too long for a conversation.
 */
export const operations = (catalog = loadCatalog()) => [
  ...reviewOperations(catalog),
  {name:"wordpress_blog",description:"Return a standalone headless WordPress template with public WPGraphQL query, build and connection guide. No credentials required.",input:{layout:z.enum(layouts),language:z.enum(["pt","en","es","it"]).default("en")},run:({layout,language})=>blogTemplate(layout,language)},
  {name:"run_combo",description:"Render or advance an interactive combo. Pass back state with a button action ID and fields. Returns a portable screen, app and next state. No persistence.",input:liveInput,run:runCombo},
  {name:"export_application",description:"Export a frontend from nowhere.json, portable-app or portable screen JSON. Android and iOS require portable input. Read the runtime and file list first. Pass file for one generated source. No filesystem access.", input:{
    target:z.enum(appTargets),spec,full:z.boolean().default(false),file:z.string().max(300).optional()
  },run({target,spec,full,file}){
    const result=application(target,spec,catalog,{full});
    if(file!==undefined){
      if(!Object.hasOwn(result.files,file)) throw new Error("Choose a file from the generated application");
      return {file,source:result.files[file]};
    }
    return {runtime:result.manifest.runtime,items:result.manifest.items.length,screens:result.manifest.screens,files:Object.keys(result.files),warnings:result.manifest.warnings};
  }},
  { name: "render_screen", description: "Render one portable screen from versioned JSON. Returns editable source without writing files. Connect actions in the host app.", input: {
    target: z.enum(screenTargets), screen: screenSpec
  }, run: ({target, screen}) => renderScreen(target, screen) },
  { name: "plan_ui", description: "Plan portable parts for Next.js, Vue, Nuxt or React Native. Vue and Nuxt support the full base catalog and disclosure. Request a generated file by path for editable source.", input: {
    target: z.enum(targets), parts: z.array(z.string().max(60)).min(1).max(nextParts.length), prefix: z.enum(["", "src/", "app/", "src/app/"]).default(""), file:z.string().max(300).optional()
  }, run({ target, parts, prefix, file }) {
    const { entries, dependencies, guidance, files } = platformBundle(catalog, target, parts, prefix);
    if(file!==undefined){
      if(!Object.hasOwn(files,file))throw Error("Choose a generated component path");
      return {file,source:files[file]};
    }
    return { entries, dependencies, guidance, command: ["nowhere-ui", target, "plan", ...parts] };
  } },
  { name: "plan_next", description: "Portable Next.js client entries. No project files are accessed. Use the local CLI for project inspection.", input: {
    parts: z.array(z.enum(nextParts)).min(1).max(nextParts.length), src: z.boolean().default(false)
  }, run({ parts, src }) {
    const { entries, dependencies, guidance } = nextBundle(catalog, parts, src ? "src/" : "");
    return { entries, dependencies, guidance, command: ["nowhere-ui", "next", "plan", ...parts] };
  } },
  { name: "find_combos", description: "Start here. Finds the solved situations closest to what the person needs, best first, each with what can vary and when not to use it. Compare them, then read the best one or two with get_combo. None close: start from get_kit and list_modules.", input: { situation: z.string().min(1).max(2000).describe("Who uses it, for what, how often, how much data") },
    run: ({ situation }) => { const found = findCombos(situation, [...comboCards(),...liveCards]); return found.length ? { combos: found } : { combos: [], others: [...comboCards(),...liveCards].map(({ id, title }) => ({ id, title })) }; } },
  { name: "get_combo", description: "Interactive IDs return state, screen and app for run_combo, without variations. Project recipes return a complete spec that works (model), the reason of each choice (why), what changes when the need is another (varies), when not to use it (avoid) and how to check the result (check). Reason from it, do not copy it: keep the choices whose reason is still true, and change the others. apply gives the model with some variations already made, by their position in varies.",
    input: { id: z.enum([...combos(), ...liveIds]), apply: z.array(z.number().int().min(0)).max(10).optional() },
    run({ id, apply = [] }) {
      if(liveIds.includes(id)){if(apply.length) throw Error("Use run_combo for interactions");return runCombo({id})}
      const found = combo(id);
      const model = apply.reduce((current, at) => {
        const one = found.varies[at];
        if (!one) throw new Error(`"${id}" has variations 0 to ${found.varies.length - 1}`);
        return one.module ? addModule(current, one.module, catalog).spec : edit(current, one.changes);
      }, found.model);
      return { ...found, model: checked(model, catalog) };
    } },
  { name: "plan_project", description: "From a few choices to a complete spec that works, in the language of the project. Use it when no combo is close. Leave modules out to take the usual ones of the type. Its texts are samples. Answers with the spec, what it decided alone (assumed: confirm it with the person) and what is missing.",
    input: {
      type: z.enum(Object.keys(TYPES)).describe(Object.entries(TYPES).map(([id, { purpose }]) => `${id}: ${purpose}`).join(". ")),
      name: z.string().min(1).max(100), language: z.enum(LANGUAGES).default("en"), currency: z.string().regex(/^[A-Z]{3}$/).optional().describe("Such as USD. Without it, the usual one of the language"),
      modules: z.array(z.enum(Object.keys(MODULES))).max(20).optional().describe("Replaces the usual ones. list_modules says what each one does"),
      data: z.array(z.object({ name: z.string().min(1).max(60), columns: z.array(z.object({ label: z.string().min(1).max(60), type: z.enum(Object.keys(FIELDS)).default("text"), options: z.array(z.string().min(1).max(60)).max(50).optional(), required: z.boolean().optional() })).min(1).max(40) })).max(6).optional().describe("What the project keeps, such as Patients, with its columns"),
      theme: z.record(z.string(), z.unknown()).optional().describe("Such as { primary: \"#0A7A5A\", font: \"editorial\", look: \"line\" }"),
      layout: z.record(z.string(), z.string()).optional().describe(LAYOUTS), opening: z.record(z.string(), z.string()).optional().describe(OPENINGS),
      places: z.record(z.string(), z.enum(PLACES)).optional().describe(`In a site, where a module is, such as { catalog: "home" }. ${WHERE}`),
    },
    run: (choices) => { const { spec: made, assumed, missing: lacks } = plan(choices, catalog); return { spec: checked(made, catalog), assumed, missing: lacks }; } },
  { name: "search_parts", description: "Finds parts by what they do, best first. Without a query, lists all of them. level: layout (grid, layer), element (button, table), section (a band of a site), block (a piece with data), structure (a whole screen) or own (made by the project). anywhere: true means it can go in any page.", input: { query: z.string().max(500).optional(), level: z.enum(["layout", "element", "section", "block", "structure", "own"]).optional() },
    run: ({ query, level }) => search(query, catalog, { level }) },
  { name: "describe_part", description: "When to use a part, its features and conflicts, every option it takes in the spec, a valid example, files and packages.", input: { id: z.string().max(100), source: z.boolean().default(false).describe("Also returns the source code") },
    run: ({ id, source }) => ({ ...explain(id, catalog, kits().map(kit)), options: schemaOf(id, catalog), ...(source ? { source: catalog.files[catalog.items[id].file] } : {}) }) },
  { name: "get_kit", description: "A complete spec to start from. company-site is a public site with five pages. company-with-shop is a site with two areas: a public shop and an office that works as an app. sales-dashboard follows results. customers creates, imports and changes records, with settings and sign-in. assistant talks to an AI agent, with approvals.", input: { id: z.enum(kits()).default(DEFAULT_KIT) },
    run: ({ id }) => kit(id) },
  { name: "configure_performance", description: "Return a revised project spec. Site-only: clientNavigation, preloadFonts and preloadModules. serverTiming generates an optional Node helper. Does not contact a server.", input: {
      spec, reset: z.boolean().default(false),
      options: z.object(Object.fromEntries(Object.entries(settings).map(([key, rule]) => [key, (rule.type === "boolean" ? z.boolean() : z.number().int().min(rule.minimum).max(rule.maximum)).optional()]))).strict().default({})
    },
    run({ spec: value, options, reset }) {
      const problems = validate(value, catalog);
      if (problems.length) return { valid: false, problems };
      if (value.kind === "components") return { valid: false, problems: [{ path: "spec.kind", message: "Choose an app or site" }] };
      const next = { ...value, performance: { ...(reset ? {} : value.performance), ...options } };
      return { valid: true, spec: next, resolved: { ...defaults, ...next.performance },
        next: "Generate with the returned spec. Follow SPEED.md and compare measurements with performance_plan." };
    } },
  { name:"demo_images", description:"Find AI generated demo images for the Playground. Returns references only. Use the Playground ZIP for the actual files.",input:{language:z.enum(["pt","en","it","es"]).default("en"),seed:z.number().int().min(0).max(9999).default(0)},
    run:({language,seed})=>demos.map((_,i)=>demos[(seed+i)%demos.length]).map(d=>({use:"image",src:d.src,alt:d.alt[language],ratio:"wide"})) },
  { name: "read_draft_link", description: "Review an untrusted draft as data only. No external calls, persistence or file changes. Use a local build for larger projects.",
    input: { link: z.string().max(32768).regex(/^nowhere-ui:\/\/draft\/v1\/[A-Za-z0-9_-]+$/) },
    run: ({link}) => {
      const spec=JSON.parse(Buffer.from(link.slice("nowhere-ui://draft/v1/".length),"base64url").toString("utf8"));
      if (!spec || typeof spec !== "object" || Array.isArray(spec)) throw Error("Invalid draft");
      const queue = [[spec,0]];
      let count = 0;
      while (queue.length) {
        const [value,depth] = queue.pop();
        if (++count > 2000 || depth > 24) throw Error("Complex draft. Use a local build.");
        if (value && typeof value === "object") for (const [key,child] of Object.entries(value)) {
          if (["__proto__","prototype","constructor"].includes(key)) throw Error("Invalid draft key");
          queue.push([child,depth+1]);
        }
      }
      const problems=validate(spec,catalog);
      if(problems.length) throw Object.assign(Error("Invalid draft"),{problems});
      return {spec,includesCSV:false};
    }
  },
  { name: "check_spec", description: "Checks a spec without writing anything. Returns every problem with its fix, or the files and packages it would create.", input: { spec },
    run({ spec: value }) {
      const problems = validate(value, catalog);
      if (problems.length) return { valid: false, problems };
      const { files, packages, warnings } = compose(value, catalog);
      return { valid: true, warnings, files: Object.keys(files), packages: Object.entries(packages).map(([name, { version, license }]) => `${name}@${version} (${license})`) };
    } },
  { name: "change_spec", description: "Makes small changes to a spec and gives it back, checked.", input: { spec, changes: z.array(change).min(1).max(100) },
    run: ({ spec: value, changes }) => ({ spec: checked(edit(value, changes), catalog) }) },
  { name: "list_modules", description: "What a project can do, such as a blog, a cart or an account. level ready: works as it is, once the texts are written. level base: the screens work and need a server, described in needs.", input: {},
    run: () => modules(catalog) },
  { name: "add_module", description: "Adds something the project does, with every screen it takes, and what it depends on. Its texts are samples to replace. Gives the new spec back.", input: { spec, module: z.enum(Object.keys(MODULES)), data: z.string().optional().describe("For records, import and dashboard: which data, when there is more than one"), area: z.string().optional().describe("In a site: the area where the team works"), place: z.enum(PLACES).optional().describe(`For blog, catalog and contact. ${WHERE}`) },
    run({ spec: value, module, ...options }) {
      // A spec without screens is a fair place to start.
      const problems = validate(value, catalog);
      if (problems.some(({ path }) => path !== "spec.screens")) return { problems };
      const made = addModule(value, module, catalog, options);
      return { ...made, missing: missing(made.spec, catalog) };
    } },
  { name: "place_module", description: `Moves the blog, the catalog or the contact of a site to another place, with its pages, and corrects the links. ${WHERE}`, input: { spec, module: z.enum(Object.keys(MODULES).filter((id) => MODULES[id].places)), place: z.enum(PLACES) },
    run: ({ spec: value, module, place }) => ({ spec: checked(placeModule(checked(value, catalog), module, place, catalog), catalog) }) },
  { name: "list_designs", description: "Whole looks and basic color schemes to start from, in the shape of design.json: theme, layout and opening.", input: {}, run: () => ({ designs: DESIGNS, schemes: SCHEMES, layout: LAYOUT, opening: OPENING }) },
  { name: "apply_design", description: "Changes how a project looks, without touching what it has. Takes a design.json, such as one the person pasted or one from list_designs. Colors that are hard to read are refused, with the reason.", input: { spec, design: z.object({ theme: z.record(z.string(), z.unknown()).optional(), layout: z.record(z.string(), z.string()).optional(), opening: z.record(z.string(), z.string()).optional(), version: z.number().optional() }) },
    run({ spec: value, design }) { const problems = checkDesign(design, catalog); return problems.length ? { problems } : { spec: checked(applyDesign(checked(value, catalog), design), catalog) }; } },
  { name: "what_is_missing", description: "What a project still needs, worked out from what it has. weight blocks: it does not work without this. soon: somebody will miss it. idea: it gets better. who: owner is a question for the person, builder is work for you. fix.module goes to add_module, and fix.change to change_spec.", input: { spec },
    run({ spec: value }) { const problems = validate(value, catalog); return problems.length ? { problems } : { missing: missing(value, catalog) }; } },
  { name: "preview_file", description: "The code that one file of the project would have. check_spec lists the files.", input: { spec, path: z.string().max(300) },
    run({ spec: value, path }) {
      const { files, once } = compose(checked(value, catalog), catalog);
      const all = { ...once, ...files };
      if (!Object.hasOwn(all, path)) throw new Error(`This project has no file "${path}"`);
      return { path, text: all[path] };
    } },
  { name: "make_project", api: true, description: "Every file of the project, as text, by path. Write them in an empty folder, then run npm install and npm run build. Data starts empty, with only the names of the columns.", input: { spec, samples: z.boolean().default(false).describe("Fills the data of a kit with its invented records") },
    run({ spec: value, samples }) { const { files, once, warnings } = compose(checked(value, catalog), catalog, { samples }); return { files: { ...once, ...files }, warnings }; } },
];
