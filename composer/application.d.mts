import type { Catalog } from "./compose.mjs";
export const appTargets: string[];
export function application(target:string, spec:unknown, catalog:Catalog, options?:{full?:boolean;samples?:boolean;data?:Record<string,string>;own?:Record<string,string>}): {
  files:Record<string,string>;
  manifest:{target:string;runtime:string;items:Array<{id:string;file:string;export:string;features:{id:string;file:string}[]}>;screens:Array<{id:string;file:string}>;warnings:string[]};
};
