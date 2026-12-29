import type { Catalog } from "./compose.mjs";
import type { Change } from "./edit.mjs";

export interface ComboCard { id: string; title: string; situation: string; words?: string[]; varies: string[]; avoid: { when: string; use: string }[] }
export interface Combo { id: string; title: string; situation: string; model: any; why: { choice: string; because: string }[]; varies: { when: string; then: string; changes?: Change[]; module?: string }[]; avoid: { when: string; use: string }[]; check: string[]; near: string[] }

export const DEFAULT_KIT: string;
export function kits(): string[];
export function kit(id: string): any;
export function combos(): string[];
export function combo(id: string): Combo;
export function comboCards(): ComboCard[];
export function loadCatalog(): Catalog;
