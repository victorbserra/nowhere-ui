export type RunEvent={type:string;name?:string;value?:unknown;threadId?:string;runId?:string;result?:unknown};
export function readRun(response:Response,options?:{runId?:string;threadId?:string;onEvent?:(event:RunEvent)=>void;maxBytes?:number}):Promise<unknown>;
export function runResponse(options:{threadId:string;runId:string;signal?:AbortSignal},execute:(signal:AbortSignal,send:(name:string,value:unknown)=>void)=>Promise<unknown>):Response;
