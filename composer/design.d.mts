import type { Catalog, Problem } from "./compose.mjs";

export interface Palette { background: string; foreground: string; card?: string; subtle?: string; muted?: string; border?: string }
export interface DesignTheme { font?: string; primary?: string; radius?: number; density?: string; look?: string; mode?: string; colors?: { light?: Palette; dark?: Palette } }
export interface Design { version?: number; theme?: DesignTheme; layout?: { navigation?: string; menu?: string; footer?: string; app?: string }; opening?: { look?: string; backdrop?: string; tone?: string } }

export const OPENING: Record<"look" | "backdrop" | "tone", string[]>;
export const SCHEMES: Record<string, { primary: string; colors?: DesignTheme["colors"] }>;
export const DESIGNS: Record<string, Design>;
export const DESIGN_REQUEST: string;
export function designOf(spec: any): Design;
export function checkDesign(design: unknown, catalog: Catalog): Problem[];
export function readDesign(text: string, catalog: Catalog): { design?: Design; problems: Problem[] };
export function applyDesign<Spec>(spec: Spec, design: Design): Spec;
