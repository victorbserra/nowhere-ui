import type { Design } from "../../composer/design.mjs";
import { useWords } from "./i18n";

/** Self-contained demo artwork. No network or user data in the thumbnails. */
export function LayoutPreview({ design, site }: { design: Design; site: boolean }) {
  const { t } = useWords();
  const { theme, layout, opening } = design;
  const accent = theme!.primary!;
  const paper = theme?.colors?.light?.background ?? "#ffffff";
  const ink = theme?.colors?.light?.foreground ?? "#172232";
  const nav = site ? layout?.menu : layout?.app;
  const side = nav === "side" || nav === "rail" || (!site && nav === "floating");
  const inset = side ? (nav === "rail" ? 27 : 53) : 0;
  const mid = 120 + inset / 2;
  const family = theme?.font === "editorial" ? "Georgia, serif" : theme?.font === "technical" ? "monospace" : "system-ui";
  const hero = opening?.look;
  const bold = opening?.tone === "primary";
  const center = hero === "center" || hero === "cover";
  const foreground = bold || hero === "cover" ? paper : ink;
  const x = center ? mid : inset + 14;
  const r = Math.min(7, (theme?.radius ?? 8) / 2);
  const landscape = (x: number, y: number, w: number, h: number) =>
    <svg x={x} y={y} width={w} height={h} viewBox="0 0 100 70" preserveAspectRatio="none">
      <rect width="100" height="70" fill={accent} opacity=".21" />
      <circle cx="72" cy="20" r="12" fill={paper} />
      <path d="M0 48 34 12 72 48 86 29 100 36V70H0Z" fill={accent}/>
      <path d="M0 35 21 52 58 28 89 49 100 42V70H0Z" fill={ink} opacity=".64" />
      <path d="M0 64Q47 36 100 57V70H0Z" fill={ink}/>
    </svg>;
  return <svg viewBox="0 0 240 156" aria-hidden className="block w-full rounded-md border border-border" style={{background:paper, fontFamily:family}} fill={ink}>
    {side ? <>
      <rect x={nav === "floating" ? 4 : 0} y="4" width={inset-3} height="148" rx={r} fill={accent} opacity=".09"/>
      <circle cx="13" cy="16" r="6" fill={accent}/>
      {nav !== "rail" && <text x="22" y="19" fontSize="9" fontWeight="800">Forma</text>}
      {[36,51,66,81].map(y=><g key={y} fill={y===36 ? accent : ink}><rect x="10" y={y} width="6" height="6" rx="1.5"/>{nav !== "rail" && <rect x="20" y={y+1} width="22" height="4" rx="2" opacity=".55"/>}</g>)}
    </> : <>
      {nav === "floating" && <rect x="8" y="3" width="224" height="21" rx="11" fill={accent} opacity=".12"/>}
      <text x={nav==="centered"?100:15} y="17" fontWeight="800" fontSize="11">Forma</text>
      {nav === "button" ? <path d="M209 10h16m-16 4h16m-16 4h16" stroke={ink} strokeWidth="2"/> : <>
        {[0,1,2].map(i=><rect key={i} x={(nav==="centered"?12:106)+i*23} y="12" width="18" height="3" rx="1" opacity=".48"/>)}
        <rect x="185" y="8" width="38" height="11" rx={r} fill={accent}/>
      </>}
    </>}
    {site ? <>
      {bold && <rect y="26" width="240" height="91" fill={accent}/>}
      {hero==="cover" && <>{landscape(0,26,240,91)}<rect y="26" width="240" height="91" fill={ink} opacity=".45"/></>}
      {hero==="split" && landscape(117,29,112,84)}
      {opening?.backdrop==="grid" && <g stroke={accent} opacity=".13">{Array.from({length:15},(_,i)=><path key={i} d={`M${8+i*16} 27v87 M8 ${28+(i%6)*16}h224`}/>)}</g>}
      {opening?.backdrop==="glow" && [39,32,25].map(n=><circle key={n} cx="120" cy="69" r={n} fill={accent} opacity=".055"/>)}
      {hero==="editorial" && landscape(inset+14,78,212-inset,39)}
      <g textAnchor={center?"middle":"start"} fill={foreground}>
        <text x={x} y={hero==="editorial"?52:66} fontSize={hero==="editorial"?29:hero==="split"?17:22} fontWeight="800" letterSpacing="-1">{hero==="editorial"?"Forma Nº 01":"Studio 26"}</text>
        <text x={x} y={hero==="editorial"?66:80} fontSize="8" letterSpacing="1.2">MILANO · 2026</text>
      </g>
      {hero!=="editorial" && <g><rect x={center?x-25:x} y="88" width="50" height="16" fill={foreground===ink?accent:paper} rx={r}/><text x={center?x:x+25} y="99" textAnchor="middle" fill={foreground===ink?paper:ink} fontSize="8" fontWeight="600">{t("Details")}</text></g>}
      {layout?.footer==="large" ? <text x="12" y="149" fontSize="29" fontWeight="900" letterSpacing="-2">Forma</text> :
        layout?.footer==="centered" ? <text x={mid} y="140" fontWeight="700" fontSize="12" textAnchor="middle">Forma</text> :
        <g><path d={`M${inset+12} 124H228`} stroke={ink} opacity=".24"/><text x={inset+13} y="139" fontWeight="700" fontSize="9">Forma</text>
          {[106,151,196].map(a=><g key={a}><rect x={a} y="134" width="29" height="3" fill={ink} opacity=".52"/>{layout?.footer==="columns" && <rect x={a} y="142" width="19" height="2" fill={ink} opacity=".28"/>}</g>)}</g>}
    </> : <g transform={`translate(${inset+10} 0) scale(${(220-inset)/220} 1)`}>
      <text x="0" y="42" fontWeight="700" fontSize="15">{t("Projects")}</text>
      {["1,240","84%","+16"].map((v,i)=><g key={v} transform={`translate(${i*75} 50)`}><rect width="69" height="27" rx={r} fill={accent} opacity=".1"/><text x="8" y="18" fontSize="13" fontWeight="700">{v}</text></g>)}
      <rect y="85" width="139" height="58" rx={r} fill={ink} opacity=".045"/>
      {[20,35,27,40,32,36,47,29,38,45].map((v,i)=><rect key={i} x={8+i*12.6} y={137-v} width="9" height={v} rx={r/2} opacity={i % 2 ? .6 : 1} fill={accent}/>)}
      <circle cx="184" cy="114" r="22" fill="none" strokeWidth="10" stroke={accent} opacity=".18"/>
      <circle cx="184" cy="114" r="22" fill="none" strokeWidth="10" stroke={accent} strokeDasharray="94 150" transform="rotate(-90 184 114)"/>
    </g>}
  </svg>;
}
