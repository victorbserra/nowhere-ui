import { renderScreen, screenTargets } from "../../composer/screen.mjs";
import { Button } from "@/ui/button/button";
import { useWords } from "./i18n";
import { download } from "./project";

export default function ScreenEditor({text, setText, target, setTarget}: {
  text:string; setText:(text:string)=>void; target:string; setTarget:(target:string)=>void;
}) {
  const { t } = useWords();
  let output, preview, problem;
  try {
    const spec = JSON.parse(text);
    output = renderScreen(target, spec);
    preview = renderScreen("html", spec).code.split("<script>")[0] + "</body></html>";
  } catch (e) {
    const error = e as { issues?: {path:string[]}[] };
    problem = t("Check the screen JSON") + " " + (error.issues?.[0]?.path.join(".") ?? (e instanceof SyntaxError ? "" : String(e)));
  }
  return <>
    <label className="grid gap-2">{t("Export format")}
      <select className="min-h-11 rounded border border-border bg-card px-2" value={target} onChange={e=>setTarget(e.target.value)}>
        {screenTargets.map((id,i)=><option key={id} value={id}>{["React","Next.js","Vue 3","Nuxt","React Native / Expo","HTML"][i]}</option>)}
      </select>
    </label>
    <textarea aria-label="screen.json" spellCheck={false} rows={7} className="w-full rounded-md border border-border bg-card p-2 font-mono text-xs" value={text} onChange={e=>setText(e.target.value)}/>
    {problem && <p role="alert" className="break-words">{problem}</p>}
    {output && <>
      <Button onClick={()=>download({"screen.json":text,[output.filename]:output.code})}>{t("Download screen")} · {output.filename}</Button>
      <div className="grid gap-2 text-sm">{t("HTML preview. Connect actions in your app.")}
        <iframe title={t("Portable screen")} sandbox="" className="h-72 w-full rounded border bg-white" srcDoc={preview}/>
      </div>
    </>}
  </>;
}
