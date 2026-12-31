import type {ComponentApi} from "@a2ui/web_core";
import {test,expect} from "vitest";
import {bindParts,createRuntime,parts} from "../composer/a2ui.mjs";
import {readRun,runResponse} from "../composer/ag-ui.mjs";

test("all parts resolve through an explicit slot, never arbitrary agent props",()=>{
  expect(parts.length).toBe(154);
  const definitions=bindParts((api,render)=>({...api,render}),Object.fromEntries(parts.map(p=>[p.id,{demo:()=>p.id}])));
  const id="https://example.org/catalog";
  const processor=createRuntime<ComponentApi>(id,definitions);
  try{
    definitions.forEach(({name,schema,render},i)=>{
      expect(schema.safeParse({slot:"other"}).success).toBe(false);
      expect(schema.safeParse({slot:"demo",href:"bad"}).success).toBe(false);
      const surfaceId="p"+i;
      processor.processMessages({version:"1.0",createSurface:{catalogId:id,surfaceId,components:[{component:name,id:"root",slot:"demo"}]}});
      expect(processor.model.surfacesMap.has(surfaceId)).toBe(true);
      expect(render({props:{slot:"demo"}})).toBe(parts[i].id);
    });
  }finally{processor.dispose()}
  expect(()=>bindParts(()=>null,{invalid:{sample:()=>null}})).toThrow();
});

test("AG-UI streams progress and returns only the matching result",async()=>{
  const events:string[]=[];
  const ids={runId:"run",threadId:"thread"};
  const run=()=>runResponse(ids,async(_,send)=>{send("progress","Olá");return {ok:true}});
  expect(await readRun(run(),{...ids,onEvent:e=>events.push(e.type)})).toEqual({ok:true});
  expect(events).toEqual(["RUN_STARTED","CUSTOM","RUN_FINISHED"]);
  await expect(readRun(run(),{runId:"other"})).rejects.toThrow();
  await expect(readRun(run(),{maxBytes:10})).rejects.toThrow();
  await expect(readRun(runResponse(ids,async()=>{throw Error("secret")}))).rejects.toThrow("503");
  const wire=(await run().text()).replaceAll("\n","\r\n");
  const stream=(text:string)=>new Response(new ReadableStream({start(c){for(const byte of new TextEncoder().encode(text))c.enqueue(Uint8Array.of(byte));c.close()}}),{headers:{"Content-Type":"text/event-stream"}});
  await expect(readRun(stream(wire))).resolves.toEqual({ok:true});
  await expect(readRun(stream(wire.split("CUSTOM")[0]))).rejects.toThrow();
  await expect(readRun(stream(wire+wire))).rejects.toThrow();
});
