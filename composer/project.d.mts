import type { Catalog } from "./compose.mjs";
import type { Change } from "./edit.mjs";

export interface Run { dryRun?: boolean }

export interface Report { written: string[]; removed: string[]; kept: string[]; conflicts: string[]; installed: string[]; uninstalled: string[]; warnings: string[] }

export function readSpec(root: string): any;
export function apply(root: string, catalog: Catalog, options?: Run & { spec?: unknown; data?: Record<string, string>; sources?: Record<string, string> }): Report;
export function newPart(root: string, id: string, part: { purpose: string; words?: string[]; props?: Record<string, any>; source?: string }, catalog: Catalog, options?: Run): Report;
export function openScreen(root: string, id: string, catalog: Catalog, options?: Run): Report;
export function create(root: string, spec: unknown, catalog: Catalog, options?: Run & { data?: Record<string, string> }): Report;
export function init(root: string, catalog: Catalog, options?: Run): Report;
export function add(root: string, parts: string[], catalog: Catalog, options?: Run): Report;
export function removeParts(root: string, parts: string[], catalog: Catalog, options?: Run): Report;
export function change(root: string, changes: Change[], catalog: Catalog, options?: Run): Report;
export function newScreen(root: string, screen: { structure: string; data?: string | { input: string | Uint8Array; filename: string }; id?: string; title?: string; area?: string; dates?: "dmy" | "mdy" }, catalog: Catalog, options?: Run): Report & { screen: string };
export function newModule(root: string, id: string, options: { data?: string; area?: string }, catalog: Catalog, run?: Run): Report & { added: string[]; screens: string[] };
export function specFromCsv(input: string | Uint8Array, filename: string, catalog: Catalog, options?: { name?: string; structures?: string[]; dates?: "dmy" | "mdy" }): { spec: any; data: Record<string, string>; rows: number; notes: string[] };
