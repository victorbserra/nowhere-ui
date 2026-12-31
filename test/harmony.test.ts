import { test, expect } from "vitest";
import { harmonies, harmonize, matched } from "../playground/src/harmony";
import { contrast, darkPrimary, readable } from "../composer/color.mjs";

for (const mode of harmonies) test(mode + " contrast and design round trip", () => {
  for (const seed of ["#FF0000","#00FF00","#0000FF","#FFFF00","#FFFFFF","#000000","#888888","#1F6C9F","#09FEA3","#9B28A7"]) {
    const { primary, colors } = harmonize(seed, mode);
    expect(contrast(primary, readable(primary))).toBeGreaterThanOrEqual(4.5);
    expect(contrast(darkPrimary(primary, colors.dark), colors.dark.card)).toBeGreaterThanOrEqual(5);
    expect(contrast(primary, colors.light.background)).toBeGreaterThanOrEqual(4.5);
    for (const side of Object.values(colors)) for (const under of [side.background,side.card,side.subtle]) {
      expect(contrast(side.foreground, under)).toBeGreaterThanOrEqual(7);
      expect(contrast(side.muted, under)).toBeGreaterThanOrEqual(4.5);
    }
    if (seed === "#1F6C9F") expect(matched({primary,colors})?.mode).toEqual(mode);
  }
});
