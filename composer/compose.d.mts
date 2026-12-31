export interface Problem { path: string; message: string; fix?: string }
export interface Feature { file: string; export: string; purpose: string; conflicts?: Record<string, string> }
export interface Item { id: string; level: "layout" | "element" | "section" | "block" | "structure" | "own"; file: string; export: string; purpose: string; avoid?: string; words?: string[]; features?: Record<string, Feature>; data?: boolean; props?: Record<string, any>; example?: any; reads?: boolean; zones?: Record<string, { accepts: string[]; min?: number; max: number }> }
export interface PackageInfo { version: string; license: string; dev?: boolean; needs?: string[] }
export interface Catalog { items: Record<string, Item>; packages: Record<string, PackageInfo>; files: Record<string, string>; locales: Record<string, Record<string, string>>; samples: Record<string, string>; icons: string[] }
export interface Composition { files: Record<string, string>; once: Record<string, string>; packages: Record<string, PackageInfo>; warnings: string[] }

export const VERSION: string;
export class SpecError extends Error { problems: Problem[] }
export function createCatalog(sources: { items: unknown; packages: Record<string, PackageInfo>; files: Record<string, string>; locales: Record<string, Record<string, string>>; samples?: Record<string, string> }): Catalog;
export function validate(spec: unknown, catalog: Catalog): Problem[];
export function compose(spec: unknown, catalog: Catalog, options?: { own?: Record<string, string>; samples?: boolean; full?: boolean }): Composition;
export function describe(id: string, catalog: Catalog, features?: string[]): { files: string[]; packages: string[] };
export function navigationCss(effect?: string): string;
export function contrast(a: string, b: string): number;
