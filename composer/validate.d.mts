import type { Catalog, Problem } from "./compose.mjs";

export function validate(spec: unknown, catalog: Catalog): Problem[];
export function slug(text: string): string;
export function suggest(word: string, known: string[]): string;
