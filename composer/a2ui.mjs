import {Catalog,MessageProcessor} from "@a2ui/web_core";
import {z} from "zod/v3";
import inventory from "../catalog/items.json" with {type:"json"};

export const parts=Object.freeze(Object.entries(inventory).flatMap(([group,items])=>
  Object.entries(items).map(([id,item])=>Object.freeze({id,group,name:"NW"+item.export,source:item.file,exportName:item.export}))));
const byId=new Map(parts.map(part=>[part.id,part]));

// Each trusted binding owns its props, permissions and callbacks. The wire only selects a slot.
export function bindParts(createComponentImplementation,bindings){
  return Object.entries(bindings).map(([id,slots])=>{
    const part=byId.get(id);
    if(!part)throw Error("Unknown catalog part: "+id);
    const renderers=new Map(Object.entries(slots));
    if(!renderers.size||[...renderers].some(([key,render])=>!key||typeof render!=="function"))throw Error("Provide a local renderer for "+id);
    const schema=z.object({slot:z.enum([...renderers.keys()])}).strict();
    return createComponentImplementation({name:part.name,schema},({props})=>{
      const render=renderers.get(props.slot);
      if(!render)throw Error("Unknown slot");
      return render();
    });
  });
}

export function createRuntime(id,components){
  if(!id||new Set(components.map(c=>c.name)).size!==components.length)throw Error("Invalid catalog");
  const catalog=new Catalog(id,"1.0",components,[]);
  return new MessageProcessor([catalog]);
}
