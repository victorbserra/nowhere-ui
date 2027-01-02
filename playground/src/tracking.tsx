import { useWords } from "./i18n";
import type { Spec } from "./catalog";

export type Plan = Record<string,string>;
export function measurement(spec:Spec, plan:Plan) {
  return {active:false,consent:"denied",ga4:plan.ga4,ads:plan.ads,adsense:plan.adsense,
    pages:Object.entries(spec.screens ?? {}).map(([id,{title}])=>({id,title,event:plan["event:"+id],conversionLabel:plan["conversion:"+id],slot:plan["slot:"+id]}))};
}
export function Tracking({spec,plan,change}:{spec:Spec;plan:Plan;change:(next:Plan)=>void}) {
  const {t}=useWords();
  const input=(key:string,label:string,hint:string)=><label className="grid min-w-0 gap-1 text-sm">{label}
    <input className="min-w-0 rounded-md border border-input bg-background px-3 py-2 text-foreground" maxLength={80} placeholder={hint} value={plan[key]??""} onChange={e=>change({...plan,[key]:e.target.value})}/></label>;
  const grid="grid gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-3";
  return <div className="mx-auto grid max-w-4xl gap-5 p-5">
    <h2 className="text-xl font-semibold">{t("Measurement plan")}</h2>
    <p>{t("Plan only. No tags or cookies are activated. Review consent before publishing.")}</p>
    <div className={grid}>{input("ga4","Google Analytics 4","G-…")}{input("ads","Google Ads","AW-…")}{input("adsense","AdSense","ca-pub-…")}</div>
    {Object.entries(spec.screens??{}).map(([id,screen])=><section key={id} className={grid}>
      <h3 className="font-semibold sm:col-span-3">{screen.title} · {id}</h3>
      {input("event:"+id,t("Event name"),"page_view")}{input("conversion:"+id,t("Conversion label"),"Google Ads")}{input("slot:"+id,t("Ad slot"),"AdSense")}
    </section>)}
    {Object.values(plan).some(Boolean)&&<p>{t("Tracking plan included in the ZIP")} · tracking-plan.json</p>}
  </div>
}