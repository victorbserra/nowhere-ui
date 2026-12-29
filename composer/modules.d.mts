import type { Catalog } from "./compose.mjs";

export interface Module { id: string; level: "ready" | "base"; purpose: string; needs?: string; words: string[]; only?: "site"; after?: string[]; data?: boolean; has?: boolean }
export interface Missing {
  weight: "blocks" | "soon" | "idea";
  code: string;
  /** Path in the spec, or a file. */
  where?: string;
  what: string;
  why: string;
  /** The names inside `what`. */
  about?: string[];
  who: "owner" | "builder";
  fix?: { module?: string; data?: string; change?: { op: "insert"; path: string; value: unknown } };
}

export const MODULES: Record<string, any>;
export function modules(catalog: Catalog, spec?: any): Module[];
export function addModule(spec: any, id: string, catalog: Catalog, options?: { data?: string; area?: string }): { spec: any; added: string[]; screens: string[] };
export function missing(spec: any, catalog: Catalog): Missing[];
