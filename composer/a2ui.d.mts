import type {Catalog, MessageProcessor} from "@a2ui/web_core";
export type Part=Readonly<{id:string;group:string;name:string;source:string;exportName:string}>;
export const parts:readonly Part[];
export function bindParts<T>(factory:(definition:any,render:(args:{props:{slot:string}})=>any)=>T, bindings:Record<string,Record<string,()=>unknown>>):T[];
export function createRuntime<T extends NonNullable<ConstructorParameters<typeof Catalog>[2]>[number]>(id:string,components:readonly T[]):MessageProcessor<T>;
