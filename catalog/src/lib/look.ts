/** Surfaces. Everything inside takes the colors of its surface, so a dark section needs no other change. */
export const tones = {
  plain: "",
  subtle: "bg-subtle",
  card: "panel",
  inverse: "bg-background text-foreground",
  primary: "bg-background text-foreground",
};
export type Tone = keyof typeof tones;
/** Goes on the element that has the tone. See `[data-tone]` in theme.css. */
export const surface = (tone: Tone = "plain") => (tone === "inverse" || tone === "primary" ? { "data-tone": tone } : {});

export const gaps = { none: "gap-0", small: "gap-2", normal: "gap-4", large: "gap-8" };
export type Gap = keyof typeof gaps;
export const aligns = { start: "items-start", center: "items-center", end: "items-end", stretch: "items-stretch" };
/** In a column that stretches its parts, small ones keep their own width. */
export const hug = "[&>:is(a,button,span,kbd)]:self-start";
export type Align = keyof typeof aligns;

/** Columns follow the width of the place they are in, not of the screen: the same grid works in a page and in a narrow panel. The parent needs `@container`. */
export const columnsOf = {
  1: "grid-cols-1",
  2: "grid-cols-1 @xl:grid-cols-2",
  3: "grid-cols-1 @lg:grid-cols-2 @4xl:grid-cols-3",
  4: "grid-cols-1 @sm:grid-cols-2 @4xl:grid-cols-4",
  5: "grid-cols-2 @2xl:grid-cols-3 @4xl:grid-cols-5",
  6: "grid-cols-2 @2xl:grid-cols-3 @4xl:grid-cols-6",
};
export type Columns = keyof typeof columnsOf;
/** A number of columns that leaves no lonely item in the last row. */
export const fitColumns = (count: number): Columns => (count <= 1 ? 1 : count % 3 === 0 ? 3 : count === 2 ? 2 : count % 4 === 0 ? 4 : count === 5 ? 3 : 3);

/** What is drawn behind a section. See theme.css. */
export const backdrops = { none: "", glow: "backdrop-glow", grid: "backdrop-grid", dots: "backdrop-dots", rays: "backdrop-rays" };
export type Backdrop = keyof typeof backdrops;
