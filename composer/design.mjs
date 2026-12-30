import { homeOf } from "./page.mjs";
import { COLORS, FONTS, LAYOUT, LOOKS, suggest, validate } from "./validate.mjs";

/**
 * How a project looks, apart from what it has: { theme, layout, opening }. It travels between projects as design.json,
 * so a person or an AI can write it once and use it everywhere.
 */

/** The first band of a site: a few options of the hero. */
export const OPENING = { look: ["center", "split", "cover", "editorial"], backdrop: ["none", "glow", "grid", "dots", "rays"], tone: ["plain", "subtle", "inverse", "primary"] };
/** Side by side or behind the text, there has to be something. */
const PICTURED = ["split", "cover"];

/** Basic color schemes: one main color, and sometimes the colors of the page. */
export const SCHEMES = {
  ocean: { primary: "#1F6C9F" },
  indigo: { primary: "#4F46E5" },
  violet: { primary: "#7C3AED" },
  rose: { primary: "#BE185D" },
  red: { primary: "#B91C1C" },
  orange: { primary: "#C2410C" },
  forest: { primary: "#2F6B4F" },
  teal: { primary: "#0F766E" },
  ink: { primary: "#1F2937", colors: { light: { background: "#FFFFFF", foreground: "#111111" }, dark: { background: "#0A0A0A", foreground: "#FAFAFA" } } },
  paper: { primary: "#8A4B2A", colors: { light: { background: "#FAF6EE", foreground: "#2A2019" }, dark: { background: "#1A1410", foreground: "#F5EDE2" } } },
  sage: { primary: "#4D6B3C", colors: { light: { background: "#F4F7EF", foreground: "#1D2619" }, dark: { background: "#12170F", foreground: "#EDF2E8" } } },
  night: { primary: "#6D7CFF", colors: { light: { background: "#F5F6FF", foreground: "#14162B" }, dark: { background: "#0B0D1F", foreground: "#ECEEFF" } } },
};

/** Whole looks to start from. In an app only the theme and layout.app count. */
export const DESIGNS = {
  classic: { theme: { ...SCHEMES.ocean, font: "system", look: "soft", radius: 8 }, layout: { menu: "top", footer: "columns", app: "side" }, opening: { look: "center", backdrop: "glow", tone: "plain" } },
  startup: { theme: { ...SCHEMES.indigo, font: "modern", look: "soft", radius: 14 }, layout: { menu: "floating", footer: "large", app: "floating" }, opening: { look: "center", backdrop: "grid", tone: "plain" } },
  magazine: { theme: { ...SCHEMES.paper, font: "editorial", look: "line", radius: 2 }, layout: { menu: "centered", footer: "line", app: "top" }, opening: { look: "editorial", backdrop: "none", tone: "plain" } },
  portfolio: { theme: { ...SCHEMES.ink, font: "technical", look: "line", radius: 0 }, layout: { menu: "side", footer: "line", app: "rail" }, opening: { look: "editorial", backdrop: "none", tone: "plain" } },
  showcase: { theme: { ...SCHEMES.sage, font: "friendly", look: "soft", radius: 18 }, layout: { menu: "top", footer: "centered", app: "side" }, opening: { look: "split", backdrop: "none", tone: "plain" } },
  cover: { theme: { ...SCHEMES.night, font: "modern", look: "soft", radius: 10 }, layout: { menu: "button", footer: "large", app: "rail" }, opening: { look: "cover", backdrop: "none", tone: "plain" } },
  poster: { theme: { ...SCHEMES.orange, font: "technical", look: "bold", radius: 4 }, layout: { menu: "top", footer: "large", app: "top" }, opening: { look: "center", backdrop: "none", tone: "primary" } },
};

const isObject = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
const heroOf = (spec) => spec.screens?.[homeOf(spec)]?.zones.content?.find(({ use }) => use === "hero");

/** The look of a project, as it goes in design.json. */
export function designOf(spec) {
  const hero = spec.kind === "site" ? heroOf(spec) : undefined;
  return structuredClone({
    version: 1, theme: spec.theme ?? {}, ...(spec.layout ? { layout: spec.layout } : {}),
    ...(hero ? { opening: Object.fromEntries(Object.entries(OPENING).map(([name, options]) => [name, hero[name] ?? options[0]]).filter(([name, value]) => OPENING[name].includes(value))) } : {}),
  });
}

/** What is wrong with a design. The same rules of nowhere.json. */
export function checkDesign(design, catalog) {
  if (!isObject(design)) return [{ path: "design", message: "Must be an object" }];
  const problems = [];
  const known = ["$schema", "version", "theme", "layout", "opening"];
  for (const key of Object.keys(design)) if (!known.includes(key)) problems.push({ path: key, message: "Unknown property", fix: suggest(key, known) });
  if (!["theme", "layout", "opening"].some((key) => design[key] !== undefined)) problems.push({ path: "design", message: "It has no theme, layout or opening" });
  const { theme, layout, opening } = design;
  problems.push(...validate({ version: 1, name: "Design", kind: "components", ...(theme !== undefined ? { theme } : {}), ...(layout !== undefined ? { layout } : {}) }, catalog).map((one) => ({ ...one, path: one.path.replace(/^spec\./, "") })));
  if (opening !== undefined) {
    if (!isObject(opening)) problems.push({ path: "opening", message: "Must be an object" });
    else for (const [name, value] of Object.entries(opening)) {
      if (!Object.hasOwn(OPENING, name)) problems.push({ path: `opening.${name}`, message: "Unknown property", fix: suggest(name, Object.keys(OPENING)) });
      else if (!OPENING[name].includes(value)) problems.push({ path: `opening.${name}`, message: `Must be one of: ${OPENING[name].join(", ")}` });
    }
  }
  return problems;
}

/** Reads what somebody pasted: a design.json, alone or inside the answer of an AI, or a whole nowhere.json. */
export function readDesign(text, catalog) {
  let value;
  const inside = /```(?:json)?\s*([\s\S]*?)```/.exec(text)?.[1] ?? text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1);
  try { value = JSON.parse(inside || text); } catch (error) { return { problems: [{ path: "design.json", message: error.message }] }; }
  const design = isObject(value) && isObject(value.screens) ? designOf(value) : value;
  const problems = checkDesign(design, catalog);
  return problems.length ? { problems } : { design, problems };
}

/** The spec with another look. What the design does not say stays, except old colors of the page under a new main color. */
export function applyDesign(spec, design) {
  const next = structuredClone(spec);
  const { theme, layout, opening } = structuredClone(design);
  if (theme) { const { colors, ...rest } = next.theme ?? {}; next.theme = { ...rest, ...(colors && !theme.primary ? { colors } : {}), ...theme }; }
  if (layout && next.kind !== "components") next.layout = { ...next.layout, ...layout };
  const hero = next.kind === "site" && opening ? heroOf(next) : undefined;
  if (hero) {
    Object.assign(hero, opening);
    const drawn = hero.media?.length === 1 && hero.media[0].use === "image" && !hero.media[0].src;
    if (PICTURED.includes(hero.look)) hero.media ??= [{ use: "image", alt: hero.title }];
    // Only the drawing that came with the other look leaves. A picture of the person stays.
    else if (drawn) delete hero.media;
  }
  return next;
}

/** What to ask any AI, so that a brand, a site or a picture becomes a design.json. */
export const DESIGN_REQUEST = `Turn the brand, site or picture I give you into a design.json for Nowhere UI. Answer only with the JSON, in this shape. Leave out what you do not know.

{
  "version": 1,
  "theme": {
    "primary": "#1F6C9F",
    "font": "${FONTS.join(" | ")}",
    "look": "${LOOKS.join(" | ")}",
    "radius": "a whole number from 0 to 24",
    "mode": "system | light | dark",
    "density": "comfortable | compact",
    "colors": {
      "light": { ${COLORS.map((name) => `"${name}": "#..."`).join(", ")} },
      "dark": { "the same": "#..." }
    }
  },
  "layout": { ${Object.entries(LAYOUT).map(([name, options]) => `"${name}": "${options.join(" | ")}"`).join(", ")} },
  "opening": { ${Object.entries(OPENING).map(([name, options]) => `"${name}": "${options.join(" | ")}"`).join(", ")} }
}

Colors have six digits. In colors, only background and foreground are required. Text needs a contrast of 7 or more over background and card, and muted needs 4.5.`;
