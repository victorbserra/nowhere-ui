import { contrast, fromOklch, readable, toOklch } from "../../composer/color.mjs";
import type { DesignTheme } from "../../composer/design.mjs";

export const wheels = {
  Monochromatic: [0, 0, 0],
  Analogous: [0, -30, 30],
  Complementary: [0, 180],
  "Split complementary": [0, 150, 210],
  Triadic: [0, 120, 240],
  Tetradic: [0, 60, 180, 240],
  Square: [0, 90, 180, 270],
};
export type Harmony = keyof typeof wheels;
export const harmonies = Object.keys(wheels) as Harmony[];

/** OKLCH hue rotations, reduced to the sRGB gamut by the Composer.
 * Keep neutral seeds neutral, including the black and white endpoints. */
export function harmonize(seed: string, mode: Harmony) {
  const raw = toOklch(seed);
  // The same primary is used for links on light backgrounds.
  let primary = seed;
  for (let n = 1; contrast(primary, "#ececec") < 4.6 && n <= 50; n++) {
    primary = fromOklch({ ...raw, l: Math.max(0, raw.l - n * .02) });
  }
  const { h, c } = toOklch(primary);
  const offsets = wheels[mode];
  const color = (i: number, l: number, strength: number) =>
    fromOklch({ h: h + offsets[Math.min(i, offsets.length - 1)], l, c: Math.min(c, strength) });
  const swatches = offsets.map((_, i) => i === 0 ? primary : color(i, mode === "Monochromatic" ? [0, .67, .86][i] : .63, .18));
  const surface = (dark: boolean) => ({
    background: color(1, dark ? .17 : .97, .022),
    foreground: color(0, dark ? .96 : .20, .038),
    card: color(2, dark ? .22 : .995, .012),
    subtle: color(2, dark ? .28 : .92, .046),
    muted: color(1, dark ? .79 : .42, .075),
    border: color(3, dark ? .46 : .78, .085),
  });
  return { primary, colors: { light: surface(false), dark: surface(true) }, swatches, ink: readable(primary) };
}

// A pasted design.json is enough to recover the mode. Manual changes override it.
export function matched(theme?: DesignTheme) {
  if (!theme?.primary || !theme.colors?.light || !theme.colors.dark) return;
  for (const mode of harmonies) {
    const palette = harmonize(theme.primary, mode);
    if (palette.primary === theme.primary && (["light", "dark"] as const).every(side =>
      Object.entries(palette.colors[side]).every(([key, color]) => theme.colors?.[side]?.[key as keyof typeof palette.colors.light] === color)
    )) return { mode, swatches: palette.swatches };
  }
}

