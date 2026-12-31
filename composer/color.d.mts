import type { Palette } from "./design.mjs";
interface Oklch { l: number; c: number; h: number }
export function toOklch(hex: string): Oklch;
export function fromOklch(color: Oklch): string;
export function contrast(a: string, b: string): number;
export function readable(hex: string): string;
export function darkPrimary(primary: string, palette?: Palette): string;
export function surfaces(colors: Palette): Required<Palette> & { input: string };
