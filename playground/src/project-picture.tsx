/** Small previews share the theme of the editor. They never become project code. */
export function ProjectPicture({ kind }: { kind: string }) {
  const line = (x: number, y: number, width: number, opacity = .26, height = 3) =>
    <rect x={x} y={y} width={width} height={height} rx={height / 2} fill="currentColor" opacity={opacity} />;
  return <svg viewBox="0 0 180 90" aria-hidden className="h-16 w-full rounded-lg bg-subtle sm:h-24 text-primary">
    <rect x="16" y="9" width="148" height="73" rx="5" className="fill-card stroke-border" />
    {[23, 28, 33].map(x => <circle key={x} cx={x} cy="15" r="1.4" fill="currentColor" opacity=".65" />)}
    <path d="M16 21H164" className="stroke-border" />
    {kind === "site" && <>
      {line(27, 32, 50, .96, 6)}{line(27, 42, 39, .96, 6)}
      {line(27, 55, 53)}{line(27, 60, 41)}{line(27, 68, 23, 1, 7)}
      <rect x="94" y="28" width="62" height="47" rx="4" fill="currentColor" opacity=".1" />
      <circle cx="135" cy="40" r="7" fill="currentColor" opacity=".6" />
      <path d="M94 71L116 44L134 62L144 53L156 68V75H94Z" fill="currentColor" opacity=".8"/>
    </>}
    {kind === "shop" && [24, 70, 116].map((x,i) => <g key={x} transform={`translate(${x}, 27)`} fill="currentColor">
      <rect width="40" height="32" rx="3" opacity=".09"/>
      <path d="M12 11H28L30 26H10Z" opacity={1 - i * .22}/>
      <path d="M16 14V10a4 4 0 0 1 8 0v4" fill="none" stroke="currentColor" strokeWidth="1.6" />
      {line(0, 37, 30, .8)}{line(0, 43, 16)}<circle cx="36" cy="44" r="3.5"/>
    </g>)}
    {kind === "tool" && <>
      {line(24, 29, 35, .9, 4)}
      {[38, 51].map(y => <rect key={y} x="24" y={y} width="54" height="10" rx="2" className="stroke-border fill-subtle"/>)}
      {line(24, 66, 54, 1, 8)}
      <rect x="86" y="28" width="70" height="46" rx="3" fill="currentColor" opacity=".09" />
      <path d="M121 35Q122 50 137 51Q122 52 121 67Q120 52 105 51Q120 50 121 35Z" fill="currentColor"/>
    </>}
    {(kind === "dashboard" || kind === "system") && <>
      <rect x="17" y="22" width="34" height="55" fill="currentColor" opacity=".08"/>
      {[29,39,49,59].map((y,i) => <g key={y}>{line(23,y,21,i === 0 ? .95 : .35)}</g>)}
      {kind === "dashboard" ? <>
        {[58, 92, 126].map(x => <rect key={x} x={x} y="27" width="30" height="13" rx="2" fill="currentColor" opacity=".2" />)}
        {[16, 22, 14, 24, 19, 30, 25, 33].map((h,i) => <rect key={i} x={60+i*12} y={75-h} width="9" height={h} fill="currentColor" opacity={i%2 ? 1 : .55} rx="1.5" />)}
      </> : [29, 39, 49, 59, 69].map((y,i) => <g key={y}>
        <circle cx="62" cy={y+1} r="3" fill="currentColor" opacity=".5"/>
        {line(70, y, 27-i%3*3, .7)}{line(107, y, 19)}{line(136, y-1, 17, i%2 ? .3 : .8, 5)}
      </g>)}
    </>}
    {kind === "assistant" && <>
      {line(90, 27, 65, .85, 11)}{line(25, 42, 90, .16, 17)}
      {line(33, 46, 67, .65)}{line(33, 52, 46, .55)}
      <rect x="25" y="64" width="130" height="12" rx="6" className="stroke-border fill-subtle"/>
      <circle cx="148" cy="70" r="4" fill="currentColor"/>
    </>}
  </svg>;
}
