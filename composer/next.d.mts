import type { Catalog } from "./compose.mjs";
export const nextParts: string[];
export function nextBundle(catalog: Catalog, parts: string[], prefix?: string): { files: Record<string,string>; entries: Record<string,string>; dependencies: Record<string,string>; guidance: string };
