import type { Catalog } from "./compose.mjs";
import type { Missing } from "./modules.mjs";

export type FieldKind = "text" | "long" | "email" | "phone" | "link" | "options" | "number" | "money" | "percent" | "date";
export interface Column { label: string; type?: FieldKind; options?: string[]; required?: boolean }
export interface Choices {
  type: string;
  name: string;
  language?: string;
  currency?: string;
  modules?: string[];
  theme?: Record<string, unknown>;
  data?: { name?: string; columns?: Column[]; id?: string; source?: unknown }[];
}
export interface Assumed { code: string; what: string; why: string; about?: string[] }

export const LOCALES: Record<string, [locale: string, currency: string]>;
export const TYPES: Record<string, { kind: "site" | "app"; purpose: string; modules: string[] }>;
export const FIELDS: Record<FieldKind, Record<string, string>>;
export function plan(choices: Choices, catalog: Catalog): { spec: any; assumed: Assumed[]; missing: Missing[]; data: Record<string, string> };
export function nextSteps(made: { spec: any; assumed?: Assumed[] }, catalog: Catalog): string;
