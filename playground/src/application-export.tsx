import demos from "../../composer/demo-images.json";
import { measurement } from "./tracking";
import { useState } from "react";
import { DownloadSimpleIcon } from "@phosphor-icons/react";
import { Checkbox } from "@/ui/checkbox/checkbox";
import { Button } from "@/ui/button/button";
import { Popover } from "@/ui/popover/popover";
import { notify } from "@/ui/toast/toast";
import { application } from "../../composer/application.mjs";
import { platformBundle } from "../../composer/platform.mjs";
import { screenTargets } from "../../composer/screen.mjs";
import { catalog, type Spec } from "./catalog";
import { download, packed, type Project } from "./project";
import { useWords } from "./i18n";

export function ApplicationExport({spec,project,disabled,files}:{spec:Spec;project:Project;disabled:boolean;files:Record<string,string>}) {
  const {t} = useWords();
  const [target,choose]=useState("react");
  const [full,setFull]=useState(false);
  const [error,showError]=useState("");
  const save=async()=>{
    try {
      const native=target==="vue"||target==="nuxt";
      let source=files;
      if(spec.kind!=="components"){
        source=application(target,spec,catalog,{full,samples:!!project.example,data:project.data}).files;
      } else if(native){
        const ids=Object.keys(full?catalog.items:spec.components??{});
        const bundle=platformBundle(catalog,target,ids,target==="nuxt"?"app/":"src/");
        source={...bundle.files,"nowhere-plan.json":JSON.stringify({target,entries:bundle.entries,dependencies:bundle.dependencies,guidance:bundle.guidance},null,2)};
      }
      if (project.tracking && Object.values(project.tracking).some(Boolean)) source={...source,"tracking-plan.json":JSON.stringify(measurement(spec,project.tracking),null,2)};
      const assets:Record<string,Uint8Array>={};
      const json=JSON.stringify(spec,null,2);
      for(const demo of demos.filter(d=>json.includes(JSON.stringify(d.src)))){
        const res=await fetch("."+demo.src);
        if(!res.ok||!res.headers.get("content-type")?.includes("image/webp")) throw Error(demo.src);
        assets[(target==="html"?"":"public")+demo.src.replace(/^\//,target==="html"?"":"/")]=new Uint8Array(await res.arrayBuffer());
      }
      download(packed(spec,{...source,"nowhere.json":json},project.assumed),assets);
      showError("");
      notify(t("Project ZIP ready"));
    } catch (e) { showError(String(e)); }
  };
  const componentMode=spec.kind==="components";
  return <Popover label={t("Download project")} className="w-96 p-4" trigger={<Button tone="primary" disabled={disabled}><DownloadSimpleIcon aria-hidden/>{t("Download project")}</Button>}>
    <div className="grid gap-4">
      <label className="grid gap-2">{t("Export format")}
        <select className="min-h-11 rounded-md border border-border bg-card px-2" value={target} onChange={e=>choose(e.target.value)}>
          {screenTargets.map((id,i)=>componentMode&&!["react","vue","nuxt"].includes(id)?null:<option key={id} value={id}>{["React + Vite","Next.js","Vue 3 (Beta)","Nuxt 4 (Beta)","Expo + WebView","HTML + JS"][i]}</option>)}
        </select>
      </label>
      <p className="text-sm text-muted-foreground">{t(target==="react-native"?"Expo opens your hosted HTTPS app.":target==="vue"||target==="nuxt"?"Native Vue components. Nuxt uses server rendering.":target==="next"?"The catalog runs on the client.":"The build includes JavaScript.")}</p>
      {(!componentMode||target!=="react")&&<Checkbox label={t("Include all {count} catalog items",{count:Object.keys(catalog.items).length})} checked={full} onCheckedChange={v=>setFull(v===true)}/>}
      <p className="text-sm text-muted-foreground">{t("Keep this off to include only the parts you use.")}</p>
      {error&&<p role="alert" className="break-words">{error}</p>}
      <Button tone="primary" disabled={disabled} onClick={save}>{t("Download ZIP")}</Button>
    </div>
  </Popover>;
}
