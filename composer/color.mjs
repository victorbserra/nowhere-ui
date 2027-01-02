/** Everything about colors that needs numbers. */

const channels = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const luminance = (hex) => channels(hex).map((c) => c / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
export function contrast(a, b) {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}
/** OKLCH: lightness and hue as the eye sees them, so a lighter color keeps its strength. */
const linear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const curved = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
export function toOklch(hex) {
  const [r, g, b] = channels(hex).map((c) => linear(c / 255));
  const [l, m, s] = [0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b, 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b, 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b].map(Math.cbrt);
  const [a, bb] = [1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
  return { l: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, c: Math.hypot(a, bb), h: ((Math.atan2(bb, a) * 180) / Math.PI + 360) % 360 };
}
export function fromOklch({ l, c, h }) {
  const [a, b] = [c * Math.cos((h * Math.PI) / 180), c * Math.sin((h * Math.PI) / 180)];
  const [x, y, z] = [l + 0.3963377774 * a + 0.2158037573 * b, l - 0.1055613458 * a - 0.0638541728 * b, l - 0.0894841775 * a - 1.291485548 * b].map((v) => v ** 3);
  const rgb = [4.0767416621 * x - 3.3077115913 * y + 0.2309699292 * z, -1.2684380046 * x + 2.6097574011 * y - 0.3413193965 * z, -0.0041960863 * x - 0.7034186147 * y + 1.707614701 * z];
  // Screens cannot show every strong color. Weaker, but with the same hue.
  if (c > 0.001 && rgb.some((v) => v < -0.001 || v > 1.001)) return fromOklch({ l, c: c * 0.95, h });
  return `#${rgb.map((v) => Math.round(curved(Math.min(1, Math.max(0, v))) * 255).toString(16).padStart(2, "0")).join("")}`;
}
export const readable = (hex) => (contrast(hex, "#ffffff") >= contrast(hex, "#000000") ? "#ffffff" : "#000000");

/** Keep the same hue and raise the lightness only as far as needed for dark surfaces. */
export function darkPrimary(primary, palette) {
  const { l, c, h } = toOklch(primary);
  const under = palette ? surfaces(palette).card : "#1b1b1b";
  let dark = primary;
  for (let step = 1; contrast(dark, under) < 5 && step < 50; step++) dark = fromOklch({ l: Math.min(1, l + step * 0.02), c, h });
  return dark;
}

/** `share` of the first color, and the rest of the second. */
function mix(a, b, share) {
  const [x, y] = [channels(a), channels(b)];
  return `#${x.map((c, i) => Math.round(c * share + y[i] * (1 - share)).toString(16).padStart(2, "0")).join("")}`;
}
/** Background and text are enough: the other colors of the page come from them, always readable. */
export function surfaces({ background, foreground, card, subtle, muted, border }, { repair = true } = {}) {
  if (repair && contrast(background, foreground) < 4.5) foreground = readable(background);
  if (repair && card && contrast(card, foreground) < 4.5) card = background;
  if (repair && subtle && contrast(subtle, foreground) < 4.5) subtle = background;
  let over = card ?? (luminance(background) > luminance(foreground) ? mix("#ffffff", background, 0.7) : mix(foreground, background, 0.05));
  if (repair && contrast(over, foreground) < 4.5) over = background;
  if (repair && muted && [background, over].some(bg => contrast(muted,bg) < 4.5)) muted = undefined;
  const until = (goal, from) => {
    let share = from;
    while (share < 1 && [background, over].some((under) => contrast(mix(foreground, background, share), under) < goal)) share += 0.04;
    return mix(foreground, background, Math.min(1, share));
  };
  return { background, foreground, card: over, subtle: subtle ?? mix(foreground, background, 0.06), muted: muted ?? until(5, 0.6), border: border ?? mix(foreground, background, 0.14), input: until(3, 0.4) };
}
