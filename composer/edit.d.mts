import type { ComboCard } from "./catalog.mjs";
import type { Catalog, Item } from "./compose.mjs";

export interface Change { op: "set" | "remove" | "insert" | "move"; path: string; value?: unknown; to?: number }
export interface Found { id: string; level: Item["level"]; purpose: string; anywhere?: boolean; avoid?: string; features?: string[]; matching?: string[] }

export function search(query: string | undefined, catalog: Catalog, options?: { level?: Item["level"]; spec?: any }): Found[];
export function findCombos(query: string, cards: ComboCard[], limit?: number): Omit<ComboCard, "words">[];
export function explain(id: string, catalog: Catalog, kits?: any[], spec?: any): any;
export function edit(spec: any, changes: Change[]): any;
export function addScreen(spec: any, screen: { structure: string; data?: string; id?: string; title?: string; area?: string }, catalog: Catalog): { spec: any; id: string };
