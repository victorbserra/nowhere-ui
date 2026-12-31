import { useState } from "react";
import { renderScreen, screenTargets } from "../../composer/screen.mjs";
import { Button } from "@/ui/button/button";
import { useWords } from "./i18n";
import { portableApplication } from "../../composer/portable-app.mjs";
import { download } from "./project";

export default function ScreenEditor({text, setText, target, setTarget}: {
  text:string; setText:(text:string)=>void; target:string; setTarget:(target:string)=>void;
}) {
  const { t } = useWords();
  const [page,selectPage]=useState(0);
  let active=0;
  let output, preview, problem, project;
  try {
    const spec = JSON.parse(text);
    const multi = spec?.kind === "portable-app";
    const app = multi ? spec : { kind:"portable-app", version:1, name:String(spec?.title || "App").slice(0,100), pages:[{id:"home", screen:spec}] };
    project = portableApplication(target,app);
    if (!multi && screenTargets.includes(target)) output = renderScreen(target, spec);
    active = page < app.pages.length ? page : 0;
    preview = renderScreen("html", app.pages[active].screen).code.split("<script>")[0] + "</body></html>";
  } catch (e) {
    const error = e as { issues?: {path:string[]}[] };
    problem = t("Check the screen JSON") + " " + (error.issues?.[0]?.path.join(".") ?? (e instanceof SyntaxError ? "" : String(e)));
  }
  return <>
    <label className="grid gap-2">{t("Export format")}
      <select className="min-h-11 rounded border border-border bg-card px-2" value={target} onChange={e=>setTarget(e.target.value)}>
        {[...screenTargets,"android","ios"].map((id,i)=><option key={id} value={id}>{["React","Next.js","Vue 3","Nuxt","React Native / Expo","HTML","Android · Kotlin","iOS · SwiftUI"][i]}</option>)}
      </select>
    </label>
    <textarea aria-label="screen.json" spellCheck={false} rows={7} className="w-full rounded-md border border-border bg-card p-2 font-mono text-xs" value={text} onChange={e=>setText(e.target.value)}/>
    {problem && <p role="alert" className="break-words">{problem}</p>}
    {project && <>
      <Button onClick={()=>download(project.files)}>{t("Download project")} · {target}</Button>
      {output && <Button onClick={()=>download({"screen.json":text,[output.filename]:output.code})}>{t("Download screen")} · {output.filename}</Button>}
      {project.manifest.screens.length>1 && <label className="grid gap-2">{t("Preview page")}
        <select value={active} className="min-h-11 rounded border border-border bg-card px-2" onChange={e=>selectPage(Number(e.target.value))}>
          {project.manifest.screens.map(({id},index)=><option key={id} value={index}>{index+1} · {id}</option>)}
        </select>
      </label>}
      <div className="grid gap-2 text-sm">{t("HTML preview. Connect actions in your app.")}
        <iframe key={active} title={t("Portable screen")} sandbox="" className="h-72 w-full rounded border bg-white" srcDoc={preview}/>
      </div>
    </>}
  </>;
}
