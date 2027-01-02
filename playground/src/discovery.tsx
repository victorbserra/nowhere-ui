import {useState} from "react";
import type {Spec} from "./catalog";
import {useWords} from "./i18n";
import {discoveryProblems,routes} from "../../composer/discovery.mjs";

type Site = {url?:string;discovery?:Record<string,unknown>};
const input="w-full min-w-0 rounded-md border border-input bg-background px-3 py-2 text-foreground";
export function Discovery({spec,change}:{spec:Spec;change:(value:Spec)=>void}){
  const {t}=useWords();
  const site:Site=(spec as Spec & {site?:Site}).site??{};
  const settings=site.discovery??{};
  const [status,setStatus]=useState("");
  if(spec.kind!=="site")return <p className="p-6">{t("Public discovery is only available for websites.")}</p>;
  return <form className="mx-auto grid max-w-3xl gap-5 p-5 pb-28 text-sm" onSubmit={event=>{
    event.preventDefault();
    const data=new FormData(event.currentTarget);
    const next:Record<string,unknown>={};
    for(const [key,value] of data.entries()){
      const raw=String(value).trim();
      if(!raw||key==="url")continue;
      try{next[key]=Object.hasOwn(routes,key)?JSON.parse(raw):key==="webmcp"?true:raw}
      catch{setStatus(t("Check this field")+" · "+key);return}
    }
    const bad=discoveryProblems(next);
    if(bad.length){setStatus(t("Check this field")+" · "+bad.join(", "));return}
    const url=String(data.get("url")??"").trim();
    if(url&&(!/^https:\/\/[^\s\/?#@"<>]+\/?$/.test(url)||!URL.canParse(url))){setStatus(t("Check this field")+" · URL");return}
    const updated={...site};
    if(url)updated.url=url;else delete updated.url;
    if(Object.keys(next).length)updated.discovery=next;else delete updated.discovery;
    change({...spec,site:updated} as Spec);
    setStatus(t("Saved to nowhere.json"));
  }} onChange={()=>setStatus("")}>
    <h2 className="text-xl font-semibold">{t("Agent access")}</h2>
    <p>{t("Only add public information. Leave unused services blank. Never paste credentials.")}</p>
    {([["url",t("Site address"),"https://example.org"],["api","API","https://api.example.org/"],["openapi","OpenAPI JSON","https://api.example.org/openapi.json"],["auth",t("Sign-in instructions"),"https://example.org/docs/login"]] as const).map(([key,label,hint])=>
      <label key={key} className="grid gap-1">{label}<input className={input} type="url" name={key} placeholder={hint} defaultValue={String(key==="url"?site.url??"":settings[key]??"")}/></label>)}
    <label className="grid gap-1">{t("Training crawlers")}
      <select className={input} name="training" defaultValue={String(settings.training??"")}>
        <option value="">{t("Keep current policy")}</option><option value="allow">{t("Allow training")}</option><option value="deny">{t("Block training")}</option>
      </select>
    </label>
    <label className="flex gap-2"><input type="checkbox" name="webmcp" defaultChecked={settings.webmcp===true}/>{t("WebMCP · List public pages")}</label>
    <p>{t("Optional public JSON documents")}</p>
    {Object.entries(routes).map(([key,path])=><details className="rounded-md border border-border p-3" key={key}>
      <summary className="cursor-pointer break-all font-mono">/{path}</summary>
      <textarea className={input+" mt-3 font-mono"} name={key} aria-label={path} rows={6} maxLength={32768} placeholder={key==="mcp"?'{"name":"example","version":"1","remotes":[{"type":"streamable-http","url":"https://example.org/mcp"}]}':"{}"} defaultValue={settings[key]?JSON.stringify(settings[key],null,2):""}/>
    </details>)}
    <div className="sticky bottom-0 flex flex-wrap items-center gap-3 bg-background py-3">
      <button className="rounded-md bg-primary px-4 py-2 font-semibold text-primary-foreground" type="submit">{t("Save settings")}</button>
      <span role="status">{status}</span>
    </div>
  </form>
}
