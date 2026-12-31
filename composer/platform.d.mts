import type {nextBundle} from "./next.mjs";
export const targets: string[];
export function supported(target: string): string[];
export function platformBundle(catalog: Parameters<typeof nextBundle>[0], target: string, parts: string[], prefix?: string): ReturnType<typeof nextBundle>;
