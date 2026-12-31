import { EventType } from "@ag-ui/core";
import { parseSSEStream } from "@ag-ui/client";
import { Subject } from "rxjs";

// Bounded, single-run SSE profile. Return the result only after a matching finish.
export async function readRun(response, {runId, threadId, onEvent, maxBytes=2097152}={}) {
  if (!response.ok || response.headers.get("content-type")?.split(";")[0].trim()!=="text/event-stream" || !response.body)
    throw Error("Expected an AG-UI event stream");
  const source=new Subject();
  let started, finished, failure, total=0, tail="";
  const subscription=parseSSEStream(source).subscribe({
    error(error){failure=error},
    next(event){
      if(failure)return;
      try {
        if(!event || finished || !Object.values(EventType).includes(event.type))throw Error("Invalid event");
        if(event.type===EventType.RUN_STARTED){
          if(started || typeof event.runId!=="string" || !event.runId || typeof event.threadId!=="string" || !event.threadId ||
             (runId!==undefined && runId!==event.runId) || (threadId!==undefined && threadId!==event.threadId))throw Error("Unexpected run");
          started={runId:event.runId,threadId:event.threadId};
        }
        if(!started || (event.runId!==undefined && event.runId!==started.runId) ||
           (event.threadId!==undefined && event.threadId!==started.threadId))throw Error("Mismatched run");
        if(event.type===EventType.RUN_ERROR)throw Error(/^\d{3}$/.test(event.code)?event.code:"Agent run failed");
        if(event.type===EventType.RUN_FINISHED){
          if(event.runId!==started.runId||event.threadId!==started.threadId)throw Error("Incomplete finish");
          finished=event;
        }
        onEvent?.(event);
      } catch(error){failure=error}
    }
  });
  const reader=response.body.getReader(),decoder=new TextDecoder("utf-8",{fatal:true}),encoder=new TextEncoder();
  try {
    while(true){
      const {done,value}=await reader.read();
      if(done)break;
      total+=value.byteLength;
      if(total>maxBytes)throw Error("Event stream too large");
      const text=tail+decoder.decode(value,{stream:true});
      tail=text.endsWith("\r")?"\r":"";
      const data=text.slice(0,text.length-tail.length).replaceAll("\r\n","\n");
      if(data)source.next({type:"data",data:encoder.encode(data)});
      if(failure)throw failure;
    }
    decoder.decode();
    source.complete();
    if(failure)throw failure;
    if(!finished)throw Error("Incomplete agent run");
    return finished.result;
  } finally {
    subscription.unsubscribe();
    source.complete();
    await reader.cancel().catch(()=>{});
    reader.releaseLock();
  }
}

export function runResponse({threadId,runId,signal},execute){
  const abort=new AbortController(), encoder=new TextEncoder();
  const active=signal?AbortSignal.any([abort.signal,signal]):abort.signal;
  const body=new ReadableStream({
    async start(controller){
      let closed=false;
      const send=event=>{
        if(!closed&&!abort.signal.aborted)controller.enqueue(encoder.encode("data: "+JSON.stringify(event)+"\n\n"));
      };
      try{
        send({type:EventType.RUN_STARTED,threadId,runId});
        const result=await execute(active,(name,value)=>send({type:EventType.CUSTOM,name,value}));
        if(active.aborted)throw Error("499");
        send({type:EventType.RUN_FINISHED,threadId,runId,result});
      }catch(error){
        send({type:EventType.RUN_ERROR,message:"Agent run failed",code:/^[45]\d\d$/.test(error?.message)?error.message:"503"});
      }finally{closed=true;if(!abort.signal.aborted)controller.close()}
    },
    cancel(){abort.abort()}
  });
  return new Response(body,{headers:{"Content-Type":"text/event-stream; charset=utf-8","Cache-Control":"private, no-store, no-transform","X-Accel-Buffering":"no"}});
}
