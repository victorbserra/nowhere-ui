import type { Catalog, Item } from "./compose.mjs";

export function placeable(item: Item): boolean;
export function withParts(spec: any, catalog: Catalog): Catalog;
export function takeApart(spec: any, id: string): any;
export function review(path: string, source: string, expected: string): string[];
export function advice(spec: any, catalog: Catalog): string[];
export function pathsOf(spec: any): Record<string, string>;
