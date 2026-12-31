import type { Catalog, Problem } from "./compose.mjs";

export function validate(spec: unknown, catalog: Catalog): Problem[];
export const LAYOUT: Record<"menu" | "footer" | "app" | "navigation", string[]>;
export const COLORS: string[];
export function slug(text: string): string;
export function suggest(word: string, known: string[]): string;
