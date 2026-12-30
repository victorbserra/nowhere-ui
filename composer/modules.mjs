import { addScreen } from "./edit.mjs";
import { each, homeOf, hrefOf, isPublic, pathsOf } from "./page.mjs";
import { SAMPLES, textOf } from "./texts.mjs";
import { slug, suggest } from "./validate.mjs";

/**
 * A module is something a project does, such as selling or signing in. It only writes ordinary screens and data in the spec:
 * after that, nothing in the project depends on it. Its texts are samples, and `missing` says so until somebody changes them.
 */

const sampleTexts = new Set(Object.values(SAMPLES).flat());

// --- Reading a spec --------------------------------------------------------

const screensOf = (spec) => Object.entries(spec.screens ?? {});
const isSite = (spec) => spec.kind === "site";
/** Every part of every screen, with where it is. */
function partsOf(spec, catalog) {
  return screensOf(spec).flatMap(([id, screen]) => (screen.structure === "page" ? [...each(screen.zones.content ?? [], catalog)].map(({ node }) => node) : Object.values(screen.zones).flat()).map((node) => ({ id, screen, node })));
}
const having = (spec, catalog, use) => partsOf(spec, catalog).filter(({ node }) => node.use === use);
const insideArea = (spec) => Object.entries(spec.areas ?? {}).find(([id, { frame }]) => frame === "app" && id !== "account")?.[0];
const screenOf = (spec, test) => screensOf(spec).find(([, screen]) => test(screen))?.[0];

// --- Modules ---------------------------------------------------------------

const free = (group, wanted) => { let id = wanted; for (let n = 2; Object.hasOwn(group, id); n++) id = `${wanted}-${n}`; return id; };

/** What a module uses to write. Everything goes to a copy. */
function writer(spec, catalog, options) {
  const say = (name) => textOf(name, spec);
  const add = (wanted, screen) => {
    const id = free(spec.screens ??= {}, wanted);
    const { area, ...rest } = screen;
    spec.screens[id] = { ...rest, ...(isSite(spec) && area ? { area } : {}) };
    return id;
  };
  /** A page of a site. In an app there is no address, menu or description for search engines. */
  const page = (wanted, { title, description, menu, area, content }) => add(wanted, { title, ...(description ? { description } : {}), ...(isSite(spec) && menu !== undefined ? { menu } : {}), area, structure: "page", zones: { content } });
  const area = (wanted, entry) => {
    if (!isSite(spec)) return undefined;
    const taken = { ...spec.areas, ...Object.fromEntries(screensOf(spec).filter(([, screen]) => !screen.area).map(([id]) => [id, true])) };
    const id = free(taken, wanted);
    spec.areas = { ...spec.areas, [id]: entry };
    return id;
  };
  /** Where the screens of the team go. */
  const inside = () => {
    if (!isSite(spec)) return undefined;
    const found = options.area ?? insideArea(spec);
    if (found && spec.areas?.[found]?.frame !== "app") throw new Error(`"${found}" is not an area with "frame": "app"`);
    if (!spec.features) spec.features = ["command", "toast"];
    return found ?? area("office", { title: say("office"), frame: "app", menu: false });
  };
  /** The name of the data shows up in titles, so it is in the language of the project. */
  const data = (key, fields) => { const id = free(spec.data ??= {}, slug(say(key))); spec.data[id] = { file: `${id}.csv`, fields }; return id; };
  /** The data a screen reads: what was asked for, or the only one there is. */
  const source = (otherwise) => {
    const all = Object.keys(spec.data ?? {});
    if (options.data) { if (!all.includes(options.data)) throw new Error(`There is no data "${options.data}". ${suggest(options.data, all)}`); return options.data; }
    if (!all.length) return otherwise();
    if (all.length > 1) throw new Error(`Say which data: ${all.join(", ")}`);
    return all[0];
  };
  /** A screen written from the fields of its data. */
  const ready = (structure, dataId, title) => {
    const result = addScreen(spec, { structure, data: dataId, area: inside(), title }, catalog);
    spec.screens = result.spec.screens;
    return result.id;
  };
  return { spec, say, add, page, area, inside, data, source, ready, href: (id) => hrefOf(spec, id) };
}

const text = (label, more) => ({ type: "text", label, ...more });
const customerFields = (say) => ({
  name: text(say("name"), { required: true }), email: text(say("email"), { input: "email", required: true }), phone: text(say("phone"), { input: "tel" }),
  status: text(say("status"), { options: ["lead", "active", "paused"].map(say), required: true }), since: { type: "date", label: say("since") }, notes: text(say("notes"), { input: "long" }),
});

/**
 * ready: works as it is, once the texts are yours. base: the screens work, and need your server to be worth something.
 * `has` says if a project already does this, however it got there.
 */
export const MODULES = {
  pages: {
    level: "ready", purpose: "Who you are, common questions and privacy", words: ["about", "faq", "institutional", "privacy", "sobre", "institucional"], only: "site",
    has: (spec, catalog) => having(spec, catalog, "faq").length > 0 && Boolean(screenOf(spec, isPrivacy)),
    add({ spec, say, page }) {
      if (!Object.keys(spec.screens ?? {}).length) page("home", { title: spec.name, menu: say("home"), description: say("aboutText"), content: [{ use: "hero", title: say("about"), description: say("aboutText"), backdrop: "glow" }] });
      if (!Object.keys(spec.screens).some((id) => /^(about|sobre)/.test(id))) page("about", { title: say("aboutTitle"), description: say("aboutText"), content: [{ use: "hero", look: "editorial", title: say("about"), description: say("aboutText") }, { use: "section", children: [{ use: "prose", text: say("story") }] }] });
      page("questions", { title: say("questions"), menu: false, description: say("questionsLine"), content: [{ use: "hero", title: say("questions"), description: say("questionsLine") }, { use: "faq", space: "small", items: [{ question: say("question"), answer: say("answer") }] }] });
      const privacy = page("privacy", { title: say("privacy"), menu: false, description: say("privacyLine"), content: [{ use: "hero", title: say("privacy"), description: say("privacyLine") }, { use: "section", space: "small", children: [{ use: "prose", text: say("privacyText") }] }] });
      link(spec, say("aboutTitle"), { text: say("questions"), href: hrefOf(spec, spec.screens.questions ? "questions" : privacy) }, { text: say("privacy"), href: hrefOf(spec, privacy) });
    },
  },
  blog: {
    level: "ready", places: ["area", "site", "home"], purpose: "Articles, each with its own page", words: ["articles", "news", "posts", "content", "artigos", "notícias"], only: "site",
    has: (spec, catalog) => having(spec, catalog, "articles").length > 0,
    add({ spec, say, page, area, href }) {
      const where = area("blog", { title: say("blog"), frame: "site" });
      const list = page(where, { title: say("blog"), area: where, description: say("blogLine"), content: [] });
      const post = page("first-post", { title: say("post"), menu: false, area: where, description: say("postText"), content: [{ use: "hero", title: say("post"), description: say("postText") }, { use: "section", space: "small", children: [{ use: "prose", text: say("postBody") }] }] });
      spec.screens[list].zones.content = [{ use: "hero", title: say("blog"), description: say("blogLine") }, { use: "articles", space: "small", items: [{ title: say("post"), text: say("postText"), href: href(post) }] }];
    },
  },
  contact: {
    level: "base", places: ["site", "home"], purpose: "A form people write to you with", needs: "An address on your server that receives the message", words: ["form", "message", "lead", "formulário", "contato"], only: "site",
    has: (spec, catalog) => ["contact", "send-form"].some((use) => having(spec, catalog, use).length > 0),
    add({ say, page }) {
      page("contact", { title: say("contact"), description: say("contactLine"), content: [
        { use: "hero", title: say("contact"), description: say("contactLine") },
        { use: "contact", space: "small", title: say("write"), children: [{ use: "send-form", endpoint: "/api/contact", fields: { name: text(say("name"), { required: true }), email: text(say("email"), { input: "email", required: true }), message: text(say("message"), { input: "long", required: true }) } }] },
      ] });
    },
  },
  catalog: {
    level: "ready", places: ["area", "site", "home"], purpose: "Products with prices, each with its own page, and how you deliver", words: ["shop", "store", "products", "showcase", "loja", "produtos", "vitrine"], only: "site",
    has: (spec, catalog) => ["products", "product-detail"].some((use) => having(spec, catalog, use).length > 0),
    add({ spec, say, page, area, href }) {
      const where = area("shop", { title: say("shop"), frame: "site" });
      const items = [["first-product", "productA", 10], ["second-product", "productB", 20]];
      const list = page(where, { title: say("shop"), menu: say("all"), area: where, description: say("shopLine"), content: [] });
      const contact = screenOf(spec, (screen) => !screen.area && JSON.stringify(screen.zones).includes('"send-form"'));
      const pages = items.map(([id, name, price]) => page(id, { title: say(name), menu: false, area: where, description: say("productText"), content: [
        { use: "product-detail", name: say(name), price, description: say("productText"), images: [{ alt: say(name) }], points: [say("productPoint")], ...(contact ? { children: [{ use: "button", text: say("ask"), href: href(contact), tone: "primary", size: "lg" }] } : {}) },
      ] }));
      spec.screens[list].zones.content = [{ use: "hero", title: say("all"), description: say("shopLine") }, { use: "products", space: "small", look: "cards", items: items.map(([, name, price], index) => ({ name: say(name), price, href: href(pages[index]) })) }];
      page("delivery", { title: say("deliveryTitle"), menu: say("delivers"), area: where, description: say("deliveryLine"), content: [{ use: "hero", title: say("deliveryTitle"), description: say("deliveryLine") }, { use: "faq", space: "small", items: [{ question: say("getsWhen"), answer: say("delivery") }, { question: say("givesBack"), answer: say("returns") }] }] });
    },
  },
  cart: {
    level: "base", purpose: "Choose several products and pay for them together", needs: "An address on your server that starts the payment, with your provider", words: ["checkout", "buy", "payment", "ecommerce", "carrinho", "pagamento", "comprar"], only: "site", after: ["catalog"],
    has: (spec, catalog) => having(spec, catalog, "cart-view").length > 0,
    add({ spec, say, page, href }, catalog) {
      const products = having(spec, catalog, "product-detail");
      const listed = having(spec, catalog, "products")[0];
      const where = (products[0] ?? listed)?.screen.area;
      const shop = listed?.id ?? products[0]?.id;
      const cart = page("cart", { title: say("cart"), menu: false, area: where, description: say("cartLine"), content: [{ use: "section", children: [{ use: "stack", gap: "large", children: [{ use: "heading", level: 1, size: "large", text: say("cart") }, { use: "cart-view", shopHref: href(shop) }] }] }] });
      // Products get the button. Whatever sold them before, such as a link to write, stays below it.
      for (const { id, node } of products) if (!JSON.stringify(node.children ?? []).includes('"add-to-cart"')) node.children = [{ use: "add-to-cart", product: id, name: node.name, price: node.price, ...(node.images?.[0]?.src ? { image: node.images[0].src } : {}), href: href(id), cartHref: href(cart) }, ...(node.children ?? []).map((part) => (part.use === "button" && part.tone === "primary" ? { ...part, tone: "quiet" } : part))].slice(0, 12);
    },
  },
  orders: {
    level: "base", purpose: "Follow and update orders, and see what sells", needs: "Your server, to receive each order", words: ["sales", "purchases", "status", "pedidos", "vendas"],
    has: (spec) => Object.keys(spec.data ?? {}).some((id) => /^(orders|pedidos)/.test(id)),
    add({ spec, say, data, ready }) {
      const status = ["created", "paid", "sent", "delivered", "canceled"].map(say);
      const id = data("orders", { number: text(say("number"), { required: true }), date: { type: "date", label: say("date"), required: true }, customer: text(say("customer"), { required: true }), product: text(say("product")), quantity: { type: "number", label: say("quantity") }, total: { type: "number", label: say("total"), format: "currency" }, status: text(say("status"), { options: status, required: true }) });
      const board = ready("dashboard", id, say("sales"));
      delete spec.screens[board].zones.table;
      ready("list-detail", id, say("orders"));
    },
  },
  account: {
    level: "base", purpose: "Sign in, create an account, recover the password, and change your details", needs: "Your server, to keep the accounts and check every request", words: ["login", "register", "password", "profile", "auth", "cadastro", "senha", "entrar"],
    has: (spec, catalog) => ["sign-in", "sign-up", "recover"].every((use) => having(spec, catalog, use).length > 0),
    add({ spec, say, add, area }, catalog) {
      const old = having(spec, catalog, "sign-in")[0];
      const where = old ? old.screen.area : area("account", { title: say("account"), frame: "app", menu: say("signIn") });
      const missing = (use) => !having(spec, catalog, use).length;
      if (!old || isSite(spec)) if (!screensOf(spec).some(([, { structure, area: own }]) => structure === "settings" && own === where)) add(where ?? "account", { title: say("account"), area: where, structure: "settings", zones: { groups: [{ use: "settings-group", title: say("profile"), description: say("profileLine"), fields: { name: text(say("name"), { required: true }), email: text(say("email"), { input: "email", required: true }), phone: text(say("phone"), { input: "tel" }) } }] } });
      if (missing("sign-in")) add("sign-in", { title: say("signIn"), area: where, structure: "auth", zones: { form: [{ use: "sign-in", title: say("signIn") }] } });
      if (missing("sign-up")) add("sign-up", { title: say("signUp"), area: where, structure: "auth", zones: { form: [{ use: "sign-up", title: say("signUp") }] } });
      if (missing("recover")) add("recover", { title: say("recover"), area: where, structure: "auth", zones: { form: [{ use: "recover", title: say("recover"), description: say("recoverLine") }] } });
    },
  },
  roles: {
    level: "base", purpose: "The people of the team, and what each role can do", needs: "Your server, to refuse what a role cannot do", words: ["team", "permissions", "access", "users", "admin", "equipe", "papéis", "permissões"],
    has: (spec, catalog) => having(spec, catalog, "permissions").length > 0,
    add({ say, data, ready, page, inside }) {
      const roles = ["owner", "editor", "viewer"].map(say);
      const people = data("people", { name: text(say("name"), { required: true }), email: text(say("email"), { input: "email", required: true }), role: text(say("role"), { options: roles, required: true }), status: text(say("status"), { options: ["invited", "active", "blocked"].map(say), required: true }), since: { type: "date", label: say("since") } });
      ready("list-detail", people, say("team"));
      page("permissions", { title: say("permissions"), area: inside(), content: [{ use: "page-header", title: say("permissions"), description: say("permissionsLine") }, { use: "permissions", label: say("permissions"), roles, items: [{ action: say("see"), roles }, { action: say("change"), roles: roles.slice(0, 2) }, { action: say("remove"), roles: roles.slice(0, 1) }, { action: say("invite"), roles: roles.slice(0, 1) }] }] });
    },
  },
  records: {
    level: "base", purpose: "A list of anything, to find, create, change and delete", needs: "Your server, for people to see the same records", words: ["crud", "list", "customers", "register", "crm", "cadastro", "clientes", "lista"], data: true,
    has: (spec) => screensOf(spec).some(([, { structure }]) => structure === "list-detail"),
    add({ say, data, source, ready }) { ready("list-detail", source(() => data("customers", customerFields(say)))); },
  },
  import: {
    level: "base", purpose: "Bring many records from a spreadsheet", needs: "Your server, for the records to reach everyone", words: ["csv", "excel", "upload", "spreadsheet", "importar", "planilha"], data: true,
    has: (spec, catalog) => having(spec, catalog, "import-data").length > 0,
    add({ say, data, source, ready }) { ready("wizard", source(() => data("customers", customerFields(say)))); },
  },
  dashboard: {
    level: "ready", purpose: "Numbers and charts of your data", words: ["charts", "metrics", "kpi", "report", "painel", "indicadores", "gráficos"], data: true,
    has: (spec) => screensOf(spec).some(([, { structure }]) => structure === "dashboard"),
    add({ say, data, source, ready }) { ready("dashboard", source(() => data("customers", customerFields(say)))); },
  },
  assistant: {
    level: "base", purpose: "Talk to an AI agent, with approval before it acts", needs: "An agent that speaks AG-UI", words: ["ai", "chat", "agent", "copilot", "ia", "assistente", "conversa"],
    has: (spec) => screensOf(spec).some(([, { structure }]) => structure === "assistant"),
    add({ ready }) { ready("assistant"); },
  },
};
for (const [id, module] of Object.entries(MODULES)) module.id = id;

/** Puts links in the footer of a site, in a column that already has that title or in a new one. */
function link(spec, title, ...links) {
  const footer = (spec.site ??= {}).footer ?? [];
  const known = new Set(footer.flatMap((column) => column.links.map(({ href }) => href)));
  const news = links.filter(({ href }) => !known.has(href));
  if (!news.length) return;
  const column = footer.find((one) => one.title === title);
  if (column) column.links.push(...news); else if (footer.length < 4) footer.push({ title, links: news }); else footer.at(-1).links.push(...news);
  spec.site.footer = footer;
}

/** The modules, and which ones a project already has. */
export const modules = (catalog, spec) => Object.values(MODULES).map(({ id, level, purpose, needs, words, only, after, data, has, places }) => ({ id, level, purpose, ...(needs ? { needs } : {}), ...(places ? { places } : {}), words, ...(only ? { only } : {}), ...(after ? { after } : {}), ...(data ? { data } : {}), ...(spec ? { has: has(spec, catalog), ...(places && placeOf(spec, id) ? { place: placeOf(spec, id) } : {}) } : {}) }));

/**
 * Writes a module in a copy of the spec. What it depends on comes along.
 * @param {{ data?: string, area?: string, place?: string }} [options] `data`: which data to show. `area`: where the screens of the team go, in a site. `place`: see `placeModule`.
 */
export function addModule(spec, id, catalog, options = {}) {
  if (!Object.hasOwn(MODULES, id)) throw new Error(`"${id}" is not a module. ${suggest(id, Object.keys(MODULES))}`);
  const module = MODULES[id];
  if (spec.kind === "components") throw new Error('A project of loose components has no screens. Set "kind" to "site" or "app" first');
  if (module.only === "site" && !isSite(spec)) throw new Error(`"${id}" is for public sites. This project is an app. A site can have apps inside: set "kind" to "site", and give the screens an area with "frame": "app"`);
  if (options.place && !module.places?.includes(options.place)) throw new Error(module.places ? `"${id}" can be in: ${module.places.join(", ")}` : `"${id}" does not choose a place`);
  if (options.data && !module.data) throw new Error(`"${id}" does not choose data`);
  // Data of another subject can use a module that is already there.
  if (module.has(spec, catalog) && !(options.data && !screensOf(spec).some(([, screen]) => screen.data === options.data && screen.structure === { records: "list-detail", import: "wizard", dashboard: "dashboard" }[id]))) throw new Error(`This project already has "${id}"`);
  let next = structuredClone(spec);
  const screens = new Set(Object.keys(next.screens ?? {}));
  const added = [];
  for (const one of [...(module.after ?? []), id]) {
    if (one !== id && MODULES[one].has(next, catalog)) continue;
    MODULES[one].add(writer(next, catalog, options), catalog);
    added.push(one);
  }
  if (options.place) next = placeModule(next, id, options.place, catalog);
  return { spec: next, added, screens: Object.keys(next.screens).filter((screen) => !screens.has(screen)) };
}

// --- Where a module is -----------------------------------------------------

/**
 * The part that shows everything a module has, and what its page is called.
 * area: a part of the site with its own menu. site: a page in the main menu, like the others. home: a band of the first page.
 */
const SHOWN = { blog: { use: "articles", page: "blog", title: "blog", line: "blogLine" }, catalog: { use: "products", page: "shop", title: "shop", heading: "all", line: "shopLine" }, contact: { use: "contact", page: "contact", title: "contact", line: "contactLine" } };

/** The band, only where it can be moved: at the first level of a public page. A page of its own comes before a sample on the first page. */
function shownIn(spec, id) {
  const { use } = SHOWN[id];
  const home = homeOf(spec);
  const found = screensOf(spec).filter(([, screen]) => isPublic(spec, screen) && screen.structure === "page").flatMap(([screen, { zones }]) => (zones.content ?? []).filter((node) => node.use === use).map((node) => ({ screen, node })));
  return found.find(({ screen }) => screen !== home) ?? found[0];
}
export function placeOf(spec, id) {
  const found = isSite(spec) && SHOWN[id] && shownIn(spec, id);
  if (!found) return undefined;
  return found.screen === homeOf(spec) ? "home" : spec.screens[found.screen].area ? "area" : "site";
}

/** Where to see it: the page, or the band of the first one. */
export function addressOf(spec, id) {
  const { screen, node } = shownIn(spec, id);
  return `${pathsOf(spec)[screen]}${screen === homeOf(spec) && node.id ? `#${node.id}` : ""}`;
}

/** Links that pointed to a page that moved. Not addresses of a server, and not where a page says it is. */
function retarget(value, moved, key) {
  if (typeof value === "string") {
    if (key === "path" || key === "endpoint") return value;
    for (const [from, to] of moved) if (value === from || (value.startsWith(`${from}#`) && !from.includes("#") && !to.includes("#"))) return to + value.slice(from.length);
    return value;
  }
  if (Array.isArray(value)) return value.map((one) => retarget(one, moved, key));
  return value && typeof value === "object" ? Object.fromEntries(Object.entries(value).map(([name, one]) => [name, retarget(one, moved, name)])) : value;
}

/** Moves a module to another place of the site, with its pages, and corrects every link to them. */
export function placeModule(spec, id, place, catalog) {
  const { places } = MODULES[id] ?? {};
  if (!places?.includes(place)) throw new Error(places ? `"${id}" can be in: ${places.join(", ")}` : `"${id}" does not choose a place`);
  const next = structuredClone(spec);
  const now = placeOf(next, id);
  if (!now) throw new Error(`"${id}" is not on a public page of this project`);
  if (now === place) return next;
  const { say, page, area } = writer(next, catalog, {});
  const { page: wanted, title, heading = title, line } = SHOWN[id];
  const before = pathsOf(next);
  const moved = [];
  let { screen, node } = shownIn(next, id);
  const home = homeOf(next);
  // Its other pages: the ones it links to, and what only exists because of it.
  const linked = new Set((node.items ?? []).map(({ href }) => href));
  const members = screensOf(next).filter(([other, one]) => other !== screen && other !== home && (linked.has(before[other]) || (id === "catalog" && (/^delivery/.test(other) || JSON.stringify(one.zones).includes('"cart-view"'))))).map(([other]) => other);

  if (now === "area") {
    const from = next.screens[screen].area;
    for (const one of Object.values(next.screens)) if (one.area === from) delete one.area;
    delete next.areas[from];
    if (!Object.keys(next.areas).length) delete next.areas;
    if (next.screens[screen].menu === say("all")) delete next.screens[screen].menu;
  }
  if (now === "home") {
    const content = next.screens[home].zones.content;
    content.splice(content.indexOf(node), 1);
    if (node.title === say(heading)) delete node.title;
    const anchor = node.id;
    delete node.id;
    screen = page(wanted, { title: say(title), description: say(line), content: [{ use: "hero", title: say(heading), description: say(line) }, node] });
    // Next to the pages it had before, and not after the ones it opens.
    const { [screen]: own, ...others } = next.screens;
    next.screens = Object.fromEntries(Object.entries(others).flatMap(([other, one]) => (other === home ? [[other, one], [screen, own]] : [[other, one]])));
    if (anchor) moved.push([`/#${anchor}`, screen], [`#${anchor}`, screen]);
  }
  if (place === "home") {
    const own = next.screens[screen];
    const anchor = wanted;
    node.id = anchor;
    node.title ??= say(heading);
    const content = next.screens[home].zones.content;
    const address = before[screen];
    // An invitation to go to the page has nowhere to go: the band is right there.
    if (id === "contact") next.screens[home].zones.content = content.filter((one) => !(one.use === "call-to-action" && one.actions?.length === 1 && one.actions[0].href === address));
    const bands = next.screens[home].zones.content;
    const last = bands.at(-1)?.use === "call-to-action" || (id !== "contact" && bands.at(-1)?.use === "contact") ? bands.length - 1 : bands.length;
    bands.splice(last, 0, ...own.zones.content.filter(({ use }) => use !== "hero"));
    delete next.screens[screen];
    moved.push([address, `/#${anchor}`]);
  }
  for (const other of members.filter((one) => /^delivery/.test(one))) {
    if (place === "area") next.screens[other].menu = say("delivers");
    else { next.screens[other].menu = false; link(next, say(title), { text: next.screens[other].title, href: before[other] }); }
  }
  if (place === "area") {
    // Its own page does not take the name away from the area.
    next.screens[screen].area = wanted;
    const where = area(wanted, { title: next.screens[screen].title, frame: "site" });
    for (const other of [screen, ...members]) next.screens[other].area = where;
    if (id === "catalog") next.screens[screen].menu ??= say("all");
    // The first page of an area is where it starts.
    const inside = new Set(members);
    next.screens = Object.fromEntries([...screensOf(next).filter(([other]) => !inside.has(other)), ...screensOf(next).filter(([other]) => inside.has(other))]);
  }
  const after = pathsOf(next);
  const links = [...moved.map(([from, to]) => [from, after[to] ?? to]), ...Object.entries(before).filter(([other, path]) => after[other] && after[other] !== path).map(([other, path]) => [path, after[other]])];
  return retarget(next, links);
}

// --- What is missing -------------------------------------------------------

const PRIVACY = /priva(cy|cidad)|riservatezza|lgpd|gdpr/i;
function isPrivacy(screen) { return PRIVACY.test(screen.title); }

/** Every text inside a value. */
function* texts(value) {
  if (typeof value === "string") yield value;
  else if (value && typeof value === "object") for (const inner of Object.values(value)) yield* texts(inner);
}

/**
 * What a project will need, worked out from what it has. No AI, and no guess: each rule reads the spec.
 * blocks: it does not work without this. soon: it works, and somebody will complain. idea: it gets better.
 * `about` has the names inside `what`, for who writes it in another language.
 * `who` says who can answer: "owner" for what only the person knows, "builder" for what an agent or a programmer does.
 */
export function missing(spec, catalog) {
  const found = [];
  const say = (weight, code, where, what, why, more = {}) => found.push({ weight, code, ...(where ? { where } : {}), what, why, who: "builder", ...more });
  const module = (id) => ({ fix: { module: id } });
  if (spec.kind === "components") return found;
  const parts = partsOf(spec, catalog);
  const uses = (use) => parts.filter(({ node }) => node.use === use);
  const site = isSite(spec);
  const paths = site ? pathsOf(spec) : {};
  const screens = screensOf(spec);
  const name = (id) => paths[id] ?? id;
  const inside = screens.filter(([, screen]) => !isPublic(spec, screen) && screen.structure !== "auth");
  const signIn = uses("sign-in")[0];
  const lists = screens.filter(([, { structure }]) => structure === "list-detail");

  // Sample texts are lies until somebody writes over them.
  const unwritten = screens.filter(([, screen]) => [...texts(screen)].some((one) => sampleTexts.has(one))).map(([id]) => id);
  if (unwritten.length) say("blocks", "sample-text", `screens.${unwritten[0]}`, `Sample texts are still in ${unwritten.map(name).join(", ")}`, "Visitors would read instructions meant for you", { who: "owner", about: [unwritten.map(name).join(", ")] });

  // Selling
  const carts = uses("cart-view");
  for (const { id, node } of carts) if (!node.endpoint) say("blocks", "no-payment", `screens.${id}`, "The cart has no way to pay", "People choose and cannot buy. Give the cart-view an endpoint of your server, which starts the payment");
  for (const { id, node } of uses("product-detail")) if (!node.children?.length) say("blocks", "no-way-to-buy", `screens.${id}`, `${name(id)} shows a product and no way to get it`, "Add an add-to-cart, or a button that leads to the contact page", { about: [name(id)], ...(carts.length ? {} : module("cart")) });
  const sold = uses("add-to-cart");
  if (sold.length && !carts.length) say("blocks", "no-cart", undefined, "Products go to a cart that has no page", "Nobody can see or pay for what they chose", module("cart"));
  const codes = sold.map(({ node }) => node.product);
  for (const code of new Set(codes)) if (new Set(sold.filter(({ node }) => node.product === code).map(({ node }) => node.price)).size > 1) say("blocks", "two-prices", undefined, `"${code}" has two prices`, "The same product must cost the same everywhere", { who: "owner", about: [code] });
  if (carts.length && !MODULES.orders.has(spec, catalog)) say("soon", "no-orders", undefined, "Nobody sees the orders", "After the payment, the team needs to know what to send", module("orders"));
  if (carts.length && !screens.some(([id, { title }]) => /deliver|shipping|return|entrega|frete|devolu|consegna|resi\b/i.test(`${id} ${title}`))) say("soon", "no-delivery", undefined, "No page says how you deliver and take back", "It is what people ask before they pay, and many laws require it", { who: "owner" });

  // Getting in
  if (site && inside.length && !signIn) say("blocks", "open-door", undefined, `Anyone can open ${name(inside[0][0])}`, "Screens of the team are on a public address. The server must also protect the data", { about: [name(inside[0][0])], ...module("account") });
  if (signIn) {
    say("blocks", "sign-in-server", "src/lib/session.ts", "Signing in is not connected to a server", "It refuses everyone until you write src/lib/session.ts. The server must check every request, not only the screen");
    if (!uses("recover").length) say("soon", "no-recover", undefined, "Who forgets the password is locked out", "It happens in the first week", module("account"));
  }
  if (!site && !signIn && lists.length) say("idea", "no-sign-in", undefined, "Nobody signs in", "Without it you cannot know who changed what", module("account"));
  if (signIn && lists.length && !uses("permissions").length) say("idea", "no-roles", undefined, "Everyone who signs in can do everything", "Decide who can delete before somebody does", module("roles"));

  // Records and data
  const local = lists.filter(([, { data }]) => spec.data[data].file);
  if (local.length) say("soon", "only-here", `data.${local[0][1].data}`, `Changes in ${local.map(([id]) => name(id)).join(", ")} stay in the browser of each person`, "Another person does not see them. Give the data a url in place of the file, and it is saved on your server", { about: [local.map(([id]) => name(id)).join(", ")] });
  for (const id of new Set(lists.map(([, { data }]) => data))) if (spec.data[id].url) say("soon", "server-writes", `data.${id}.url`, `The server must accept changes of ${id}`, "The screens send POST, PATCH and DELETE to it. src/lib/server-records.ts says what it answers", { about: [id] });
  for (const [id, { data }] of lists) {
    const source = spec.data[data];
    const table = parts.find((part) => part.id === id && part.node.use === "data-list")?.node;
    if (table && !table.features?.includes("filter")) say("soon", "no-search", `screens.${id}.zones.list[0].features`, `${name(id)} has no search`, "With more than one page of records, nobody finds anything", { about: [name(id)], fix: { change: { op: "insert", path: `screens.${id}.zones.list[0].features`, value: "filter" } } });
    if (table && !["paginate", "virtualize"].some((feature) => table.features?.includes(feature))) say("soon", "long-list", `screens.${id}.zones.list[0].features`, `${name(id)} draws every record at once`, "It gets slow with a few hundred", { about: [name(id)], fix: { change: { op: "insert", path: `screens.${id}.zones.list[0].features`, value: "paginate" } } });
    if (!screens.some(([, screen]) => screen.data === data && screen.zones.task?.[0]?.use === "import-data")) say("idea", "no-import", `data.${data}`, `Records of ${name(id)} come in one by one`, "Most people already have them in a spreadsheet", { about: [name(id)], fix: { module: "import", data } });
    const fields = Object.values(source.fields);
    if (fields.some(({ type }) => type === "number") && fields.some(({ type }) => type === "date") && !screens.some(([, screen]) => screen.data === data && screen.structure === "dashboard")) say("idea", "no-dashboard", `data.${data}`, `No screen adds up the numbers of ${name(id)}`, "It has amounts and dates, enough for a dashboard", { about: [name(id)], fix: { module: "dashboard", data } });
  }

  // Talking to people
  const forms = [...uses("send-form"), ...uses("ask-form")];
  for (const { id, node } of forms) say("soon", "form-server", `screens.${id}`, `The form in ${name(id)} needs ${node.endpoint}`, "It sends there by POST. Check the values again on the server, and limit how often one person can send", { about: [name(id), node.endpoint] });
  const personal = forms.length || signIn || carts.length;
  if (site && personal && !screens.some(([, screen]) => isPrivacy(screen))) say("soon", "no-privacy", undefined, "You ask for personal data and no page says what you do with it", "Privacy laws require it in most countries", { who: "owner", ...(MODULES.pages.has(spec, catalog) || uses("faq").length ? {} : module("pages")) });
  if (site && !["contact", "send-form", "speed-dial"].some((use) => uses(use).length) && ![...texts(spec)].some((one) => /^(mailto|tel):/.test(one))) say("soon", "no-contact", undefined, "There is no way to talk to you", "Who has a question leaves", module("contact"));

  // AI
  for (const { id, node } of uses("conversation")) if (!node.endpoint) say("blocks", "no-agent", `screens.${id}`, "The assistant gives written answers, without AI", "Give the conversation the endpoint of your agent. It speaks AG-UI. Keep the keys on the server");

  // Being found
  if (site) {
    if (!spec.site?.url) say("soon", "no-domain", "site.url", "The site does not know its own address", "Without it there is no sitemap, and shared links have no picture", { who: "owner" });
    const pictures = parts.filter(({ screen, node }) => isPublic(spec, screen) && ((node.use === "image" && !node.src) || (node.use === "product-detail" && node.images?.some(({ src }) => !src)) || (node.use === "products" && node.items.some(({ image }) => !image))));
    if (pictures.length) say("soon", "no-pictures", undefined, `Drawings stand in for pictures in ${[...new Set(pictures.map(({ id }) => name(id)))].slice(0, 4).join(", ")}`, "Real pictures of what you do convince more than any text. Put them in the public folder", { who: "owner", about: [[...new Set(pictures.map(({ id }) => name(id)))].slice(0, 4).join(", ")] });
    if (!spec.site?.image && !screens.some(([, { image }]) => image)) say("idea", "no-share-picture", "site.image", "Shared links have no picture", "A picture of 1200 by 630 makes the link much easier to notice", { who: "owner" });
  }
  if (inside.length > 4 && !spec.features?.includes("command")) say("idea", "no-command", "features", "Many screens and no quick way to jump", "Ctrl K finds any screen", { fix: { change: { op: "insert", path: "features", value: "command" } } });
  if (inside.length && lists.length && !spec.features?.includes("toast")) say("idea", "no-toast", "features", "Saving says nothing", "A short message confirms that it worked", { fix: { change: { op: "insert", path: "features", value: "toast" } } });

  const order = ["blocks", "soon", "idea"];
  return found.map((one, index) => [one, index]).sort(([a, i], [b, j]) => order.indexOf(a.weight) - order.indexOf(b.weight) || i - j).map(([one]) => one);
}
