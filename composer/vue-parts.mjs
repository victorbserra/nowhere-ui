import {tableTemplate,tableScript} from "./vue-table.mjs";
import {shellTemplate,shellScript,maskScript,markdownScript,markdownDeps} from "./vue-extensions.mjs";
// Only developer-authored templates go into source. Project content stays in JSON.
const templates = Object.create(null);
const scripts = Object.create(null);
function part(ids, template, script = "") {
  for (const id of ids.split(" ")) {
    templates[id] = template;
    scripts[id] = script;
  }
}
const heading = '<p v-if="p.eyebrow" class="text-sm font-semibold text-primary">{{p.eyebrow}}</p><h2 v-if="p.title" class="text-2xl font-semibold">{{p.title}}</h2><p v-if="p.description" class="text-muted-foreground">{{p.description}}</p>';
const panel = "rounded-xl border border-border bg-card p-5 space-y-3";
const action = "inline-flex min-h-11 items-center justify-center rounded-lg bg-primary px-4 font-medium text-primary-foreground disabled:opacity-50";
const input = "min-h-11 w-full rounded-lg border border-input bg-background px-3 py-2";
part("section", `<section :id="p.id" class="space-y-6 px-4 py-16" :class="{'bg-subtle':p.tone==='subtle'}">${heading}<slot/></section>`);
part("stack", '<div class="flex min-w-0 flex-col gap-4" :style="{gap:p.gap}"><slot/></div>');
part("row button-group", '<div role="group" :aria-label="p.label" class="flex flex-wrap items-center gap-3" :style="{justifyContent:p.justify}"><slot/></div>');
part("grid", '<div class="grid gap-5 sm:grid-cols-[repeat(var(--cols),minmax(0,1fr))]" :style="{\'--cols\':+p.columns||2}"><slot/></div>');
part("cell", '<div class="min-w-0 sm:col-span-[var(--span)]" :style="{\'--span\':+p.columns||1}"><slot/></div>');
part("split", '<div class="grid gap-6 md:grid-cols-[var(--ratio)]" :style="{\'--ratio\':p.ratio===\'2:1\'?\'2fr 1fr\':p.ratio===\'1:2\'?\'1fr 2fr\':\'1fr 1fr\'}"><div><slot name="start"/></div><div><slot name="end"/></div></div>');
part("layer", '<div class="relative isolate"><slot name="base"/><div class="absolute inset-0 grid content-end p-6" :class="{\'bg-black/40 text-white\':p.shade}"><slot/></div></div>');
part("box card", `<section class="${panel}">${heading}<slot/></section>`);
part("code", '<div><slot>{{p.name}}</slot></div>');
part("page", '<main class="mx-auto max-w-7xl space-y-6"><slot/></main>');
part("page-header", `<header class="space-y-2">${heading}<slot/></header>`);
part("heading", '<h2 class="text-3xl font-semibold"><slot>{{p.text}}</slot></h2>');
part("text prose", '<p class="max-w-prose whitespace-pre-line leading-relaxed" :class="{\'text-muted-foreground\':p.tone===\'muted\'}"><slot>{{p.text}}</slot></p>');
part("badge", '<span class="inline-flex rounded-full bg-subtle px-3 py-1 text-sm font-medium"><slot>{{p.text}}</slot></span>');
part("alert empty-state sync-notice", `<section :role="p.tone==='danger'?'alert':'status'" class="${panel}" :class="{'border-danger':p.tone==='danger'}">${heading}<slot>{{p.message || p.text}}</slot><button v-if="p.failed" type="button" @click="emit('action','retry')">↻ {{p.label}}</button></section>`);
part("link", '<a class="text-primary underline" :href="url(p.href)"><slot>{{p.text}}</slot> {{p.arrow?"→":""}}</a>');
part("image", '<figure><img v-if="url(p.src)" :src="url(p.src)" :alt="p.alt||\'\'" loading="lazy" class="w-full rounded-xl object-cover"/><div v-else class="aspect-video rounded-xl bg-subtle" role="img" :aria-label="p.alt"/><figcaption v-if="p.caption">{{p.caption}}</figcaption></figure>');
part("video", '<video controls preload="metadata" class="w-full rounded-xl" :src="url(p.src)" :aria-label="p.title"/>');
part("icon", '<span role="img" :aria-label="p.label||p.icon" class="inline-grid size-10 place-items-center rounded-xl bg-subtle text-primary">{{glyph(p.icon)}}</span>', 'const glyph = name => ({check:"✓",close:"×",plus:"+",star:"★",home:"⌂",heart:"♥",search:"⌕",mail:"✉",menu:"☰",arrow:"→"})[name] || "◆"');
part("list", '<ul class="list-inside space-y-2"><li v-for="(item,i) in items" :key="i">{{p.marker==="check"?"✓":"•"}} {{label(item)}}</li></ul>');
part("quote", '<figure class="border-l-4 border-primary pl-5"><blockquote>{{p.text}}</blockquote><figcaption>{{p.name}} {{p.role}}</figcaption></figure>');
part("divider", '<div role="separator" class="flex items-center gap-3"><hr class="grow"/>{{p.label}}<hr class="grow"/></div>');
part("accordion faq tree", `<section class="divide-y divide-border">${heading}<details v-for="(item,i) in items" :key="i" class="py-4"><summary class="cursor-pointer font-medium">{{item.question||label(item)}}</summary><p>{{item.answer||item.text}}</p><a v-for="a in item.items" :key="a.href" class="block py-2" :href="url(a.href)">{{label(a)}}</a></details></section>`);
part("tabs", `<div><div role="tablist" :aria-label="p.label" class="flex gap-3"><button v-for="(item,i) in items" :key="i" role="tab" type="button" class="min-h-11 border-b-2" :class="i===index?'border-primary':'border-transparent'" :aria-selected="i===index" :tabindex="i===index?0:-1" @keydown.left.prevent="tab($event,-1)" @keydown.right.prevent="tab($event,1)" @click="index=i">{{label(item)}}</button></div><div role="tabpanel" class="py-4"><slot name="content" :nodes="items[index]?.content">{{items[index]?.text}}</slot></div></div>`, 'function tab(e,d){index.value=(index.value+d+items.value.length)%items.value.length;e.target.parentNode.children[index.value].focus()}');
part("avatar avatar-group", `<div class="flex -space-x-1"><span v-for="(a,i) in items.length?items:[p]" :key="i" :title="label(a)" class="inline-grid size-10 place-items-center overflow-hidden rounded-full bg-subtle"><img v-if="url(a.src)" :src="url(a.src)" :alt="label(a)"/><template v-else>{{String(label(a)).split(" ").map(s=>s[0]).join("").slice(0,2)}}</template></span></div>`);
part("breadcrumb nav-menu table-of-contents bottom-nav", `<nav :aria-label="p.label" class="flex flex-wrap gap-4 bg-card" :class="{'fixed inset-x-0 bottom-0 z-30 justify-around md:hidden':kind==='bottom-nav'}"><a v-for="(a,i) in items" :key="i" :href="url(a.href)" :aria-current="p.current===a.href?'page':undefined" class="py-3 text-primary">{{label(a)}}</a></nav>`);
part("carousel", `<section :aria-label="p.label"><div aria-live="polite"><slot name="content" :nodes="p.children?.slice(index,index+1)">{{label(items[index])}}</slot></div><div class="flex gap-3"><button type="button" aria-label="Previous" :disabled="!index" @click="index--">←</button><button type="button" aria-label="Next" :disabled="index+1 >= (p.children?.length||items.length)" @click="index++">→</button></div></section>`);
part("kbd", '<kbd class="rounded border border-border bg-subtle px-2 py-1">{{p.text}}</kbd>');
part("progress", '<label>{{p.label}} {{value}}%<progress class="w-full accent-primary" :max="p.max||100" :value="value"/></label>');
part("spinner", '<span role="status"><span class="inline-block size-5 animate-spin rounded-full border-2 border-primary border-t-transparent"></span> {{p.label}}</span>');
part("skeleton", '<div aria-busy="true" class="h-20 animate-pulse rounded-xl bg-subtle" :aria-label="p.label"/>');
part("code-block copy-button", `<div class="rounded-lg bg-subtle p-3">{{p.title}} <button type="button" class="text-primary" @click="copy">{{copied?'✓':p.label||'Copy'}}</button><pre v-if="p.code" class="overflow-x-auto"><code>{{p.code}}</code></pre></div>`, 'const copied=ref(false); async function copy(){try{await navigator.clipboard.writeText(p.code||p.text);copied.value=true}catch{emit("action","copy-failed")}}');
part("compare-images", `<div class="relative"><img class="w-full" :src="url(p.after)" :alt="p.afterLabel"/><img class="absolute inset-0 w-full" :style="{clipPath:'inset(0 '+(100-position)+'% 0 0)'}" :src="url(p.before)" :alt="p.beforeLabel"/><input v-model.number="position" type="range" class="w-full" :aria-label="p.label"/></div>`, 'const position=ref(50)');
part("presence", '<div v-show="p.show!==false"><slot/></div>');
part("marquee", '<div class="flex gap-6 overflow-x-auto motion-safe:scroll-smooth"><slot/></div>');
part("device-frame", '<div class="overflow-hidden rounded-xl border border-border"><header class="bg-subtle p-2 text-center">{{p.address}}</header><slot/></div>');
part("spotlight", '<div class="relative rounded-xl p-6" @pointermove="shine"><slot/></div>', 'function shine(e){const a=e.currentTarget,b=a.getBoundingClientRect();a.style.background="radial-gradient(circle at "+(e.clientX-b.left)+"px "+(e.clientY-b.top)+"px,var(--subtle),transparent 65%)"}');
part("theme-toggle", '<button class="min-h-11" type="button" :aria-label="p.label||\'Theme\'" @click="toggle">☀ / ☾</button>', 'function toggle(){const el=document.documentElement;el.dataset.theme=el.classList.toggle("dark")?"dark":"light";emit("change",el.dataset.theme)}');
part("countdown", '<time :datetime="p.date">{{p.label}} {{remaining}}</time>', 'const remaining=ref("");let timer;onMounted(()=>{function tick(){const s=Math.max(0,Math.ceil((Date.parse(p.date)-Date.now())/1000));remaining.value=s?Math.floor(s/86400)+"d "+[Math.floor(s%86400/3600),Math.floor(s%3600/60),s%60].map(v=>String(v).padStart(2,"0")).join(":"):p.done}tick();timer=setInterval(tick,1000)});onUnmounted(()=>clearInterval(timer))');
part("counter metric", '<div class="space-y-2"><span>{{p.label}}</span><strong class="block text-3xl tabular-nums">{{fmt(value,p.format)}}{{p.suffix}}</strong><small v-if="p.previous">{{((value-p.previous)/p.previous*100).toFixed(1)}}%</small></div>');

// Native controls retain browser keyboard and form semantics.
for (const [id,type] of Object.entries({input:"text",date:"date","date-field":"date","time-input":"time","number-input":"number","amount-input":"number","code-input":"text",slider:"range","inline-edit":"text"})) {
  part(id,`<label class="grid gap-2">{{p.label}}<input type="${type}" class="${input}" :value="value" :step="p.step" :min="p.min" :max="p.max" :placeholder="p.placeholder" :required="p.required" :disabled="p.disabled" :maxlength="p.length" @input="update(${['number','range'].includes(type)?'!$event.target.value.length ? null : $event.target.valueAsNumber':'$event.target.value'})" @keydown.enter="emit('action',value)"/></label>`);
}
part("checkbox switch",`<label class="inline-flex min-h-11 items-center gap-3"><input type="checkbox" :role="kind==='switch'?'switch':undefined" :checked="value" :disabled="p.disabled" class="size-5 accent-primary" @change="update($event.target.checked)"/>{{p.label}}<slot/></label>`);
part("color-input",`<div role="group" :aria-label="p.label" class="flex flex-col gap-3">
  <div class="flex h-10 items-center gap-2 rounded-md border border-input bg-card px-2 focus-within:border-primary focus-within:ring-3 focus-within:ring-primary/25">
    <input type="color" :aria-label="p.label" :value="color" @input="choose($event.target.value)" class="size-7 shrink-0 cursor-pointer rounded-sm border border-border bg-transparent p-0 [&::-webkit-color-swatch]:border-0 [&::-webkit-color-swatch-wrapper]:p-0"/>
    <input :aria-label="p.hexLabel||p.label+', #'" :value="draft??color" maxlength="7" spellcheck="false" class="min-w-0 flex-1 bg-transparent font-mono text-sm text-foreground outline-none" @input="choose($event.target.value)" @blur="draft=null"/>
  </div>
  <div v-if="swatches.length" class="flex flex-wrap gap-2">
    <button v-for="s in swatches" :key="s.color" type="button" :aria-label="s.name" :title="s.name" :aria-pressed="s.color.toUpperCase()===color" :style="{backgroundColor:s.color}" class="size-8 rounded-full border border-border aria-pressed:ring-2 aria-pressed:ring-foreground aria-pressed:ring-offset-2 aria-pressed:ring-offset-card" @click="choose(s.color)"/>
  </div>
</div>`,`const valid=s=>/^#[0-9a-f]{6}$/i.test(s)
const draft=ref(null)
const color=computed(()=>valid(value.value)?value.value.toUpperCase():"#000000")
const swatches=computed(()=>(p.swatches||[]).filter(s=>valid(s.color)))
function choose(text){
 const full=text.startsWith("#")?text:"#"+text
 if(valid(full)){draft.value=null;update(full.toUpperCase())}else draft.value=text
}`);
part("color-wheel", `<div role="slider" tabindex="0" :aria-label="p.label" aria-valuemin="0" aria-valuemax="359" :aria-valuenow="Math.round(hue)%360" :aria-valuetext="Math.round(hue)%360+'°'"
 class="relative aspect-square w-full cursor-crosshair touch-none rounded-full outline-offset-4 select-none focus-visible:outline-2 focus-visible:outline-primary"
 :style="{background:spectrum}" @pointerdown="pick($event,true)" @pointermove="pick($event,false)" @keydown="rotate">
 <svg viewBox="0 0 100 100" class="pointer-events-none size-full" aria-hidden="true">
 <g stroke="var(--foreground)" stroke-width=".7" fill="none">
 <line v-for="pt in points" :key="pt.i" x1="50" y1="50" :x2="pt.x" :y2="pt.y"/>
 <circle cx="50" cy="50" r="1" fill="var(--background)"/></g>
 <g v-for="pt in [...points].reverse()" :key="pt.i">
 <circle :cx="pt.x" :cy="pt.y" :r="pt.i?3.2:4.4" :fill="p.colors?.[pt.i]||'var(--card)'" stroke="var(--foreground)" stroke-width="1.6"/>
 <circle :cx="pt.x" :cy="pt.y" :r="pt.i?3.2:4.4" fill="none" stroke="var(--background)" stroke-width=".9"/>
 </g></svg></div>`,`const spectrum="radial-gradient(circle closest-side, oklch(98% 0 0), transparent),conic-gradient("+Array.from({length:73},(_,i)=>"oklch(73% 0.21 "+i*5+")").join(",")+")"
const angle=n=>(n%360+360)%360
const hue=computed(()=>angle(value.value?.hue??p.hue??0))
const radius=computed(()=>Math.max(0,Math.min(1,value.value?.radius??p.radius??.8)))
const points=computed(()=>(p.offsets||[0]).map((offset,i)=>{
 const rad=(hue.value+offset)*Math.PI/180
 return {i,offset,x:50+Math.sin(rad)*45*radius.value,y:50-Math.cos(rad)*45*radius.value}
}))
let handle=0
function pick(e,start){
 const el=e.currentTarget
 if(!e.isPrimary||(start?e.button!==0:!el.hasPointerCapture(e.pointerId)))return
 const rect=el.getBoundingClientRect()
 if(!rect.width||!rect.height)return
 const x=(e.clientX-rect.left)*100/rect.width-50,y=(e.clientY-rect.top)*100/rect.height-50
 if(start){
  el.setPointerCapture(e.pointerId)
  const dist=pt=>Math.hypot(pt.x-50-x,pt.y-50-y)
  handle=[...points.value].sort((a,b)=>dist(a)-dist(b))[0]?.offset||0
 }
 const r=Math.hypot(x,y)
 update({hue:r<1?hue.value:angle(Math.atan2(x,-y)*180/Math.PI-handle),radius:r<1?0:Math.min(1,r/45)})
}
function rotate(e){
 const step=e.shiftKey?15:1,h=hue.value
 const next={ArrowLeft:h-step,ArrowRight:h+step,ArrowUp:h+step,ArrowDown:h-step,Home:0,End:359}
 if(Object.hasOwn(next,e.key)){e.preventDefault();update({hue:angle(next[e.key]),radius:radius.value})}
}`);
part("range",`<fieldset class="grid gap-2"><legend>{{p.label}} · {{bounds[0]}} – {{bounds[1]}}</legend>
<input v-for="i in [0,1]" :key="i" class="w-full accent-primary" type="range" :aria-label="p.label+(i?' max':' min')" :step="p.step||1" :min="p.min??0" :max="p.max??100" :value="bounds[i]" :disabled="p.disabled" @input="changeBound(i,$event.target.valueAsNumber)"/></fieldset>`,
`const bounds=computed(()=>Array.isArray(value.value)?value.value:[p.min??0,p.max??100])
function changeBound(i,n){const [lo,hi]=bounds.value;update(i?[lo,Math.max(n,lo)]:[Math.min(n,hi),hi])}`);
part("combobox",`<div class="relative grid gap-2" @focusout="!$event.currentTarget.contains($event.relatedTarget)&&(open=false)">
<label :for="uid">{{p.label}}</label>
<input :id="uid" role="combobox" autocomplete="off" aria-autocomplete="list" :aria-controls="uid+'-list'" :aria-activedescendant="open&&matches.length?uid+'-'+index:undefined" :aria-expanded="open" class="${input}" :disabled="p.disabled" :placeholder="p.placeholder" :value="open?query:caption" @focus="begin" @click="!open&&begin()" @input="query=$event.target.value;index=0;open=true" @keydown="keys"/>
<ul v-show="open" :id="uid+'-list'" role="listbox" class="absolute top-full z-20 max-h-60 w-full overflow-auto rounded-lg border border-border bg-card p-1">
<li v-for="(o,i) in matches" :id="uid+'-'+i" :key="o.value??o" role="option" :aria-selected="i===index" class="cursor-pointer rounded-md p-2 aria-selected:bg-subtle" @mousedown.prevent @click="choose(o)">{{label(o)}}<small class="block">{{o.description}}</small></li>
</ul><button type="button" v-if="p.clearable&&caption" :disabled="p.disabled" @click="update('')">×</button></div>`,
`const open=ref(false)
const caption=computed(()=>label(items.value.find(o=>(o.value??o)===value.value)))
const matches=computed(()=>items.value.filter(o=>!o.disabled&&[label(o),o.description].join(" ").toLowerCase().includes(query.value.toLowerCase())))
function begin(){query.value="";index.value=0;open.value=true}
function choose(o){if(o!=null)update(o.value??o);open.value=false}
function keys(e){
 if(e.key==="Escape"){open.value=false;return}
 if(e.key==="Enter"&&open.value){e.preventDefault();choose(matches.value[index.value]);return}
 if(["ArrowUp","ArrowDown"].includes(e.key)){
  e.preventDefault()
  if(!open.value)return begin()
  const count=matches.value.length||1
  index.value=(index.value+count+(e.key==="ArrowUp"?-1:1))%count
  requestAnimationFrame(()=>document.getElementById(uid+"-"+index.value)?.scrollIntoView({block:"nearest"}))
 }
}`);
part("select",`<label class="grid gap-2">{{p.label}}<select class="${input}" :value="value" :disabled="p.disabled" @change="update($event.target.value)"><option v-for="o in items" :key="o.value??o" :value="o.value??o">{{label(o)}}</option></select></label>`);
part("radio-group toggle-group",`<fieldset><legend>{{p.label}}</legend><label v-for="o in items" :key="o.value??o" class="inline-flex min-h-11 items-center gap-2 pr-4"><input :name="uid" type="radio" :checked="value===(o.value??o)" @change="update(o.value??o)"/>{{label(o)}}</label></fieldset>`);
part("textarea",`<label>{{p.label}}<textarea class="${input}" :value="value" :placeholder="p.placeholder" :disabled="p.disabled" @input="update($event.target.value)"/></label>`);
part("period",`<fieldset><legend>{{p.label}}</legend><input v-for="k in ['from','to']" :key="k" type="date" :aria-label="k" :value="value?.[k]" @change="update({...value,[k]:$event.target.value})"/></fieldset>`);
part("file-upload import-data",`<label class="block rounded-xl border border-dashed border-border p-6">{{p.label||p.title}}<input class="block max-w-full" type="file" :accept="kind==='import-data'?'.csv':p.accept" :multiple="p.multiple" @change="emit('action',Array.from($event.target.files))"/></label>`);
part("field",'<label class="grid gap-2">{{p.label}}<slot/><span v-if="p.error" role="alert">{{p.error}}</span><small v-else>{{p.help}}</small></label>');
part("conversation",`<section class="${panel}"><p v-if="p.greeting">{{p.greeting}}</p><template v-for="(m,i) in p.entries" :key="i"><Markdown v-if="kind==='conversation'&&markdown" :text="m.text"/><p v-else>{{m.text}}</p></template><slot/><button v-for="s in p.suggestions" :key="s" type="button" @click="emit('action',s)">{{s}}</button><form class="flex gap-2" @submit.prevent="emit('action',query);query=''"><textarea aria-label="Message" v-model="query" class="${input}" required/><button class="${action}" :disabled="p.busy">{{p.label||'Send'}}</button></form></section>`);
part("tags-input",`<label>{{p.label}}<button v-for="t in value" :key="t" type="button" @click="update(value.filter(x=>x!==t))">{{t}} ×</button><input v-model="query" class="${input}" @keydown.enter.prevent="add"/></label>`, 'function add(){if(query.value.trim())update([...new Set([...(value.value||[]),query.value.trim()])]);query.value=""}');
part("stepper",`<ol class="flex flex-wrap gap-4"><li v-for="(s,i) in p.steps" :key="i" :aria-current="p.current===i?'step':undefined">{{i+1}} · {{label(s)}}</li></ol>`);
part("prompt",templates.conversation.replace(/<template v-for="\(m,i\)[\s\S]*?<\/template>/,'<p v-for="(m,i) in p.entries" :key="i">{{m.text}}</p>'));
part("message",`<section class="${panel}"><strong>{{p.role||p.title||p.name}}</strong><Markdown v-if="markdown" :text="p.text"/><p v-else class="whitespace-pre-wrap">{{p.text||p.status}}</p><slot/></section>`);
part("tool-call tool-result",`<section class="${panel}"><strong>{{p.role||p.title||p.name}}</strong><p class="whitespace-pre-wrap">{{p.text||p.status}}</p><pre v-if="p.result||p.entry" class="overflow-auto">{{p.result||p.entry}}</pre><slot/></section>`);
part("rating",`<div role="group" :aria-label="p.label"><button v-for="n in 5" :key="n" type="button" :aria-label="String(n)" :aria-pressed="n<=value" @click="update(n)">{{n<=value?'★':'☆'}}</button> {{p.count}}</div>`);
part("load-more",`<button class="${action}" type="button" :disabled="p.busy||p.disabled" @click="emit('action',++index)">{{p.label||'Load more'}}</button>`);
part("pagination",`<nav class="flex items-center gap-4"><button type="button" :disabled="page<=1" @click="update(page-1)">←</button>{{page}} / {{p.pages||1}}<button type="button" :disabled="page>=(p.pages||1)" @click="update(page+1)">→</button></nav>`, 'const page=computed(()=>Number(value.value||p.page||1))');
part("sortable",`<ol><li v-for="(item,i) in list" :key="item.id??i" class="flex items-center gap-3 border-b border-border py-2" draggable="true" @dragstart="index=i" @dragover.prevent @drop.prevent="move(index,i)"><span class="grow">{{label(item)}}</span><button type="button" :disabled="!i" aria-label="Move up" @click="move(i,i-1)">↑</button><button type="button" :disabled="i===list.length-1" aria-label="Move down" @click="move(i,i+1)">↓</button></li></ol>`, 'const list=computed(()=>Array.isArray(value.value)?value.value:items.value);function move(a,b){const copy=list.value.slice();copy.splice(b,0,...copy.splice(a,1));update(copy)}');
part("split-panel",`<div class="grid gap-2 md:grid-cols-[var(--left)_2rem_minmax(0,1fr)]" :style="{'--left':(value||45)+'%'}"><div><slot name="start"/></div><input aria-label="Resize" type="range" min="15" max="80" class="w-full" @input="update($event.target.valueAsNumber)"/><div><slot name="end"/></div></div>`);
part("calendar",`<section class="max-w-sm"><div class="flex justify-between"><button type="button" @click="offset--">←</button>{{month.toISOString().slice(0,7)}}<button type="button" @click="offset++">→</button></div><div class="grid grid-cols-7"><button v-for="n in days" :key="n" :style="{gridColumnStart:n===1?month.getUTCDay()+1:undefined}" type="button" class="min-h-11 rounded-lg aria-pressed:bg-primary aria-pressed:text-primary-foreground" :aria-pressed="value===iso(n)" @click="update(iso(n))">{{n}}</button></div></section>`,`const offset=ref(0),base=ref('2000-01-01')
onMounted(()=>{base.value=new Date().toISOString().slice(0,10)})
const month=computed(()=>{const d=new Date(p.value||base.value);return new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+offset.value,1))})
const days=computed(()=>new Date(Date.UTC(month.value.getUTCFullYear(),month.value.getUTCMonth()+1,0)).getUTCDate())
const iso=n=>month.value.toISOString().slice(0,8)+String(n).padStart(2,"0")`);
part("dialog drawer sheet confirm-action command command-menu",`<div><button class="${action}" type="button" @click="modal.showModal()"><slot name="trigger">{{p.label||p.title||'Open'}}</slot></button><dialog ref="modal" :aria-label="p.title||p.label" class="m-auto w-full max-w-lg rounded-xl bg-card p-6 text-foreground backdrop:bg-black/40" :class="{'mr-0 h-full':kind==='drawer','mb-0':kind==='sheet'}" @close="emit('change',false)"><form method="dialog" class="float-right"><button aria-label="Close">×</button></form>${heading}<slot/><template v-if="kind.startsWith('command')"><input v-model="query" class="${input}" type="search" aria-label="Search"/><button v-for="item in items.filter(x=>String(label(x)).toLowerCase().includes(query.toLowerCase()))" class="block py-2" type="button" @click="emit('action',item);modal.close()">{{label(item)}}</button></template><button v-if="kind==='confirm-action'" type="button" class="${action}" @click="emit('action',true);modal.close()">{{p.confirmLabel||'Confirm'}}</button></dialog></div>`, 'const modal=ref(null);onMounted(()=>{if(p.open)modal.value.showModal()})');
part("popover hover-card menu speed-dial",`<details class="relative" @keydown.esc="$event.currentTarget.open=false"><summary class="cursor-pointer list-none py-2"><slot name="trigger">{{p.label||p.title||'Menu'}}</slot></summary><div class="absolute z-30 ${panel}"><a v-for="a in items" :key="label(a)" class="block py-2" :href="url(a.href)" @click="emit('action',a)">{{label(a)}}</a><slot/></div></details>`);
part("tooltip",'<span tabindex="0" :title="p.text" :aria-label="p.text"><slot/></span>');
part("toast",'<div v-if="visible" role="status" class="fixed bottom-4 right-4 z-40 rounded-xl bg-card p-4 shadow-lg">{{p.text||p.message}}<button type="button" aria-label="Close" @click="visible=false">×</button></div>','const visible=ref(true);let timer;onMounted(()=>timer=setTimeout(()=>visible.value=false,p.duration||4500));onUnmounted(()=>clearTimeout(timer))');

// Collections, data and app actions
part("table data-list",tableTemplate,tableScript);
part("simple-table comparison heatmap permissions",`<section class="min-w-0 space-y-4">${heading}
  <input v-if="has('filter')" v-model="query" aria-label="Search" type="search" class="${input}" @input="index=0"/>
  <details v-if="has('columns')"><summary>{{strings[0]}}</summary>
    <label v-for="c in allColumns" :key="c.key" class="mr-4 inline-flex items-center gap-1">
      <input type="checkbox" :checked="!hidden.includes(c.key)" :disabled="cols.length===1&&!hidden.includes(c.key)" @change="toggle(c.key)"/>{{c.label}}
    </label>
  </details>
  <div role="region" :aria-label="p.title||p.label" tabindex="0" class="relative overflow-x-auto">
    <table class="w-full border-collapse text-left"><caption class="sr-only">{{p.label||p.title}}</caption>
      <thead><tr><th v-if="has('select')"/><th v-if="matrix"/><th v-for="c in cols" :key="c.key" scope="col" class="border-b border-border px-3 py-3">
        <button v-if="has('sort')" type="button" @click="sort(c.key)">{{c.label}} {{order===c.key?(asc?'↑':'↓'):''}}</button><template v-else>{{c.label}}</template>
      </th></tr></thead>
      <tbody><tr v-for="(r,i) in shown" :key="r.id??i" class="border-b border-border hover:bg-subtle" @click="emit('action',r)">
        <td v-if="has('select')"><input v-model="selection" type="checkbox" :aria-label="'Select '+(i+1)" :value="r" @click.stop @change="emit('change',selection)"/></td>
        <th v-if="matrix" scope="row">{{r.name||r.action}}</th>
        <td v-for="(c,j) in cols" :key="c.key" class="px-3 py-3" :style="kind==='heatmap'?{background:'color-mix(in srgb,var(--primary) '+Number(cell(r,c,j))+'%, transparent)'}:{}">{{show(cell(r,c,j),c)}}</td>
      </tr></tbody>
      <tfoot v-if="has('summary')" class="font-semibold tabular-nums"><tr>
        <td v-if="has('select')"/><td v-if="matrix"/>
        <td v-for="(c,i) in cols" :key="c.key" class="px-3 py-3">{{summary(c,i)}}</td>
      </tr></tfoot>
    </table>
  </div>
  <button v-if="has('export')" type="button" @click="download">CSV ↓</button>
  <div v-if="has('paginate')" class="flex gap-3"><button type="button" :disabled="index===0" @click="index--">←</button>{{index+1}} / {{Math.max(1,Math.ceil(sorted.length/size))}}<button type="button" :disabled="(index+1)*size>=sorted.length" @click="index++">→</button></div>
</section>`, String.raw`const matrix=["comparison","permissions","heatmap"].includes(kind)
const hidden=ref([])
const strings=computed(()=>({pt:["Colunas","Total","Média"],it:["Colonne","Totale","Media"],es:["Columnas","Total","Media"]})[p.locale?.slice(0,2)]||["Columns","Total","Average"])
function toggle(key){hidden.value=hidden.value.includes(key)?hidden.value.filter(k=>k!==key):[...hidden.value,key]}
const cols=computed(()=>allColumns.value.filter(c=>!hidden.value.includes(c.key)))
function summary(c,i){
 const field=p.fields?.[c.key]
 const numeric=field?.type==="number"||c.type==="number"||["currency","percent","number"].includes(c.format)
 const mode=c.total||(numeric?(c.format==="percent"?"average":"sum"):"none")
 if(mode==="none")return i===0?strings.value[1]:""
 const values=sorted.value.map(r=>r[c.key]).filter(x=>x!=null&&x!=="").map(Number).filter(Number.isFinite)
 if(!values.length)return "–"
 const sum=values.reduce((a,b)=>a+b,0)
 return mode==="average"?strings.value[2]+" "+fmt(sum/values.length,c.format):fmt(sum,c.format)
}
const allColumns=computed(()=>(p.columns||p.roles||Object.keys(p.rows?.[0]||{})).map(c=>typeof c==="string"?{key:c,label:p.fields?.[c]?.label||c,format:p.fields?.[c]?.format}:{...c,key:c.key||c.id}))
const has=name=>p.features?.includes(name)
const size=Number(p.pageSize)||10,selection=ref([]),order=ref(null),asc=ref(true)
function sort(key){asc.value=order.value!==key||!asc.value;order.value=key;index.value=0}
const cell=(row,col,j)=>Array.isArray(row)?row[j]:matrix?(row.values||row.allowed||[])[j]:row[col.key]
const show=(v,c)=>typeof v==="boolean"?(v?"✓":"−"):fmt(v,c.format)
const sorted=computed(()=>{
  const list=(p.rows||items.value).filter(r=>Object.values(r).join(" ").toLowerCase().includes(query.value.toLowerCase()))
  if(order.value!==null)list.sort((a,b)=>String(a[order.value]).localeCompare(String(b[order.value]),p.locale,{numeric:true})*(asc.value?1:-1))
  return list
})
watch(sorted,()=>{index.value=0})
const shown=computed(()=>has("paginate")?sorted.value.slice(index.value*size,(index.value+1)*size):sorted.value)
function download(){
  const quote=v=>'"'+String(v??"").replace(/^[=+@\-\t\r]/,"'"+'\u0024&').replaceAll('"','""')+'"'
  const csv=[cols.value.map(c=>c.label),...sorted.value.map(r=>cols.value.map((c,i)=>cell(r,c,i)))].map(row=>row.map(quote).join(",")).join("\r\n")
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv"}));a.download="export.csv";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),100)
}`);
part("metric-row",`<dl class="grid grid-cols-[repeat(auto-fit,minmax(12rem,1fr))] gap-4"><div v-for="m in p.metrics" :key="m.label" class="${panel}"><dt>{{m.label}}</dt><dd class="text-3xl font-semibold tabular-nums">{{fmt(total(m,p.rows||[]),m.format)}}</dd></div></dl>`);
part("sparkline chart chart-card",`<figure class="min-w-0">${heading}<svg viewBox="0 0 320 128" role="img" :aria-label="p.title||p.label||p.measure?.label" class="w-full text-primary">
<template v-if="kind==='sparkline'||p.form==='line'||p.form==='area'">
<polygon v-if="p.form==='area'&&points.length" :points="x(0)+','+zero+' '+line+' '+x(points.length-1)+','+zero" fill="currentColor" opacity=".2"/>
<polyline :points="line" fill="none" stroke="currentColor" stroke-width="2"/>
<circle v-for="(d,i) in points" :key="i" :cx="x(i)" :cy="d.y" :r="kind==='sparkline'?1:2" fill="currentColor"><title>{{tip(d)}}</title></circle>
</template>
<template v-else-if="p.form==='bar'">
<rect v-for="(d,i) in points" :key="i" :x="Math.min(d.x,origin)" :y="(i+.2)*128/points.length" :width="Math.abs(d.x-origin)" :height="76.8/points.length" fill="currentColor"><title>{{tip(d)}}</title></rect>
</template>
<rect v-else v-for="(d,i) in points" :key="i" :x="x(i)-unit*.3" :y="Math.min(zero,d.y)" :width="unit*.6" :height="Math.abs(zero-d.y)" fill="currentColor"><title>{{tip(d)}}</title></rect>
</svg>
<details v-if="kind!=='sparkline'"><summary>{{p.measure?.label||p.title||'Data'}}</summary><div v-for="d in points" :key="d.label">{{d.label}} · {{fmt(d.value,p.measure?.format)}}</div></details></figure>`,`const series=computed(()=>{
 let data=(p.data||p.values||[]).map((v,i)=>typeof v==="number"?{label:i,value:v}:v)
 if(p.group){const groups=new Map();for(const row of p.rows||[]){let key=String(row[p.group]);if(p.group==="date")key=key.slice(0,7);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(row)}
 data=Array.from(groups,([label,rows])=>({label,value:total(p.measure||{},rows)}))}
 return data.filter(d=>Number.isFinite(Number(d.value)))
})
const domain=computed(()=>{
 const low=series.value.reduce((n,d)=>Math.min(n,+d.value),0)
 const high=series.value.reduce((n,d)=>Math.max(n,+d.value),0)
 return {low,span:high-low||1}
})
const fraction=v=>(v-domain.value.low)/domain.value.span
const zero=computed(()=>122-116*fraction(0))
const origin=computed(()=>6+308*fraction(0))
const points=computed(()=>series.value.map(d=>({...d,y:122-116*fraction(d.value),x:6+308*fraction(d.value)})))
const line=computed(()=>points.value.map((d,i)=>x(i)+','+d.y).join(' '))
const tip=d=>d.label+' · '+fmt(d.value,p.measure?.format||p.format)
const unit=computed(()=>320/Math.max(1,points.value.length)),x=i=>unit.value*(i+.5)`);
part("filter-bar",`<div class="flex flex-wrap gap-4"><label v-for="c in p.choices" :key="c.id||c">{{c.label||p.fields?.[c]?.label||c}}<select class="${input}" @change="update({...value,[c.id||c]:$event.target.value})"><option value="">—</option><option v-for="v in c.options||[...new Set((p.rows||[]).map(r=>r[c]))]" :key="v">{{v}}</option></select></label><template v-if="p.period"><input v-for="k in ['from','to']" :key="k" type="date" :aria-label="k" @change="update({...value,[k]:$event.target.value})"/></template></div>`);
part("form record-form settings-group step-form sign-in sign-up recover send-form ask-form",`<form class="${panel}" @submit.prevent="submit">${heading}<h3 v-if="step">{{step.title}}</h3>
<label v-for="f in fields" :key="f.key" class="grid gap-1">{{f.label||f.key}}
  <span v-if="f.type==='radio'"><label v-for="o in f.options" :key="label(o)" class="mr-3"><input type="radio" :name="f.key" :required="f.required" v-model="draft[f.key]" :value="o.value??o"/> {{label(o)}}</label></span>
  <span v-else-if="f.type==='search'"><input type="search" v-model="draft[f.key]" :list="uid+'-'+f.key" class="${input}" :required="f.required"/><datalist :id="uid+'-'+f.key"><option v-for="o in f.options" :key="label(o)" :value="o.value??o">{{label(o)}}</option></datalist></span>
  <select v-else-if="f.options" v-model="draft[f.key]" :required="f.required" class="${input}"><option v-for="o in f.options" :key="label(o)" :value="o.value??o">{{label(o)}}</option></select>
  <textarea v-else-if="['long','textarea'].includes(f.type)" v-model="draft[f.key]" class="${input}" :required="f.required"/>
  <input v-else-if="['boolean','toggle','checkbox'].includes(f.type)" v-model="draft[f.key]" type="checkbox"/>
  <input v-else v-model="draft[f.key]" class="${input}" :name="f.key" :required="f.required" :type="f.type||'text'"/>
</label><slot/><button v-if="index" type="button" @click="index--">←</button>
<button class="${action}" :disabled="p.busy">{{index+1 < p.steps?.length?'→':p.submitLabel||p.label||'Save'}}</button></form>`,`const draft=ref({...p.record})
watch(()=>p.record,v=>draft.value={...v})
const step=computed(()=>p.steps?.[index.value])
const fields=computed(()=>{
 const fallback=['sign-in','sign-up','recover'].includes(kind)?[{key:'email',type:'email',required:true},...(kind==='recover'?[]:[{key:'password',type:'password',required:true}])]:[]
 const list=step.value?.fields||p.fields||fallback
 return Array.isArray(list)?list.map((f,i)=>typeof f==='string'?{...p.schema?.[f],key:f}:{key:f.name||f.id||String(i),...f}):Object.entries(list).map(([key,f])=>({...f,key}))
})
function submit(){if(index.value+1<p.steps?.length)index.value++;else emit('action',{...draft.value})}`);
part("approval bulk-actions",`<div class="${panel}"><p>{{p.title||p.interrupts?.[index]?.message||p.count}}</p><button v-for="a in (p.choices?.length?p.choices:['Approve','Reject'])" :key="label(a)" class="${action}" type="button" @click="emit('action',a)">{{label(a)}}</button></div>`);
part("add-to-cart cart-button",`<button type="button" class="${action}" :disabled="p.soldOut" @click="emit('action',p.product||'cart')">{{p.label||p.name||'Cart'}} {{p.count}}</button>`);
part("cart-view",`<section class="${panel}"><div v-for="item in items" :key="item.id">{{item.name}} × {{item.quantity}}<button type="button" @click="emit('change',item)">−</button></div><a v-if="!items.length" :href="url(p.shopHref)">{{p.label||'Shop'}}</a><button v-else type="button" class="${action}" @click="emit('action',items)">{{p.submitLabel||'Checkout'}}</button></section>`);
part("unsaved",'<slot :dirty="p.dirty"/>',`function leave(e){if(p.dirty){e.preventDefault();e.returnValue=""}}
onMounted(()=>window.addEventListener("beforeunload",leave));onUnmounted(()=>window.removeEventListener("beforeunload",leave))`);
part("hero story call-to-action banner contact product-detail",`<section :id="p.id" class="grid items-center gap-8 rounded-xl px-5 py-12" :class="{'bg-primary text-primary-foreground':kind==='call-to-action'||kind==='banner','md:grid-cols-2':p.media}"><div class="space-y-5"><p v-if="p.eyebrow">{{p.eyebrow}}</p><h1 class="text-balance text-4xl font-semibold sm:text-6xl">{{p.title||p.name||p.text}}</h1><p>{{p.description||p.hours}}</p><a v-if="p.email" :href="'mailto:'+p.email">{{p.email}}</a><p v-if="p.price">{{fmt(p.price,'currency')}}</p><ul><li v-for="point in p.points" :key="point">{{point}}</li></ul><div class="flex flex-wrap gap-3"><slot name="actions"/></div><slot/></div><slot name="media"/></section>`);
part("features logos stats process testimonials team pricing gallery articles products timeline description-list",`<section :id="p.id" class="space-y-8 py-8">${heading}<div class="grid gap-5" :class="kind==='timeline'||kind==='description-list'?'':'sm:grid-cols-2 lg:grid-cols-3'"><article v-for="(item,i) in items" :key="i" class="space-y-2" :class="{'rounded-xl border border-border p-5':kind==='pricing'}">
<img v-if="url(item.src||item.image)" :src="url(item.src||item.image)" :alt="item.alt||''" loading="lazy" class="w-full rounded-lg"/>
<span v-if="kind==='process'">{{i+1}}</span><small>{{item.date||item.eyebrow}}</small>
<h3 class="text-xl font-semibold"><a v-if="url(item.href)" :href="url(item.href)">{{label(item)}}</a><template v-else>{{label(item)}}</template></h3>
<p v-if="item.price!=null" class="text-2xl">{{fmt(item.price,'currency')}} {{item.period}}</p><strong v-if="item.value!=null">{{item.value}}</strong><p>{{item.description||item.quote||item.role||item.caption||item.excerpt}}</p><ul><li v-for="v in item.includes" :key="v">{{v}}</li></ul><a v-if="item.action" class="${action}" :href="url(item.href)">{{item.action}}</a></article></div></section>`);
part("dashboard list-detail settings auth wizard assistant",`<section class="mx-auto max-w-7xl space-y-6 p-5">${heading}<slot name="header"/><slot name="filters"/><slot name="notice"/><slot name="metrics"/><div class="grid gap-6 md:grid-cols-2"><slot name="charts"/></div><slot name="table"/><div class="grid gap-6 lg:grid-cols-[2fr_1fr]"><slot name="list"/><slot name="detail"/></div><slot name="task"/><slot name="conversation"/><slot name="result"/><slot name="form"/><slot name="groups"/><slot/></section>`);
part("app-shell",shellTemplate,shellScript);
part("site-shell",`<div class="min-h-screen bg-background text-foreground"><header class="flex flex-wrap items-center justify-between gap-5 border-b border-border px-6 py-4"><strong>{{p.name}}</strong><nav class="flex flex-wrap gap-4"><a v-for="a in items" :key="a.href" :aria-current="a.href===p.current?'page':undefined" class="hover:underline aria-current:text-primary" :href="url(a.href)">{{label(a)}}</a></nav><a v-if="p.action" class="${action}" :href="url(p.action.href)">{{label(p.action)}}</a></header><slot/><footer class="p-6"><div v-for="g in p.footer" :key="g.title"><strong>{{g.title}}</strong><a v-for="a in g.links" :key="a.href" class="ml-4" :href="url(a.href)">{{label(a)}}</a></div>{{p.note}}</footer></div>`);

part("button",`<component :is="url(p.href)&&!p.disabled&&!p.busy?'a':'button'" :href="p.disabled||p.busy?undefined:url(p.href)" type="button" :disabled="p.disabled||p.busy" :aria-busy="!!p.busy" class="inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-4 font-medium disabled:opacity-50" :class="p.tone==='neutral'?'border border-border bg-card':p.tone==='danger'?'bg-danger text-white':'bg-primary text-primary-foreground'" @click="emit('click',$event);emit('action',p.id)"><span v-if="p.busy">…</span><slot>{{p.label||p.text}}</slot></component>`);
part("disclosure",'<details><summary class="min-h-11 cursor-pointer">{{p.label}}</summary><slot>{{p.text}}</slot></details>');
export const vueIds=Object.keys(templates);
export const vueName=id=>"Nowhere"+id.split("-").map(x=>x[0].toUpperCase()+x.slice(1)).join("");
export function vueSource(id){
 if (!Object.hasOwn(templates,id)) throw Error("Unsupported Vue component: "+id);
 const script=scripts[id]+(id==="input"?maskScript:["message","conversation"].includes(id)?markdownScript:"");
 const template=id==="input"?templates[id].replace('@input="update($event.target.value)"','@input="masked($event.target)"'):templates[id];
 const source=template+" "+script;
 const uses=name=>new RegExp("\\b"+name+"\\b").test(source);
 const helpers = {
   uid:'const uid=useId()',
   kind:'const kind='+JSON.stringify(id),
   index:'const index=ref(0)',
   query:'const query=ref("")',
   items:'const items=computed(()=>p.items||p.options||p.links||p.screens||[])',
   label:'const label=a=>a?.label??a?.title??a?.name??a?.text??a?.term??(typeof a==="string"?a:"")',
   url:'const url=href=>typeof href==="string" && /^(?:https?:|mailto:|tel:|[/?#.]|[a-z0-9_-]+(?:[/?#.]|$))/i.test(href) && !/[\\u0000-\\u001f\\\\]/.test(href)?href:undefined',
   total:'function total(m,rows){if(m.count)return rows.length;if(!m.sum&&!m.average)return m.value;const sum=rows.reduce((n,r)=>n+(Number(r[m.sum||m.average])||0),0);return m.average?sum/Math.max(1,rows.length):sum}',
   fmt:'function fmt(v,type){if(typeof v!=="number"&&type!=="currency")return v;if(!Number.isFinite(Number(v)))return v;return Intl.NumberFormat(p.locale||"en-US",type==="currency"?{style:"currency",currency:p.currency||"USD"}:type==="percent"?{style:"percent",maximumFractionDigits:2}:{}).format(v)}'
 };
 return `<script setup>
import {ref, computed, watch, onMounted, onUnmounted, useId, useAttrs} from 'vue'
defineOptions({inheritAttrs:false})
const props=defineProps({config:Object,modelValue:null})
const attrs=useAttrs()
const emit=defineEmits(['action','change','rows-change','click','update:modelValue'])
const p=new Proxy({}, {get(_,key){return props.config?.[key]??attrs[key]}})
${uses('update')||uses('value')?`const local=ref(p.value??p.checked)
watch(()=>props.config?.value,v=>local.value=v)
const value=computed(()=>props.modelValue===undefined?local.value:props.modelValue)
function update(v){local.value=v;emit("update:modelValue",v);emit("change",v)}`:""}
${Object.entries(helpers).filter(([key])=>uses(key)).map(([,code])=>code).join("\n")}
${script}
</script>

<template>
  ${template}
</template>
`;
}
export function vueBundle(parts,prefix){
 const files={},entries={};
 for(const id of new Set(parts)){
  const path=prefix+"components/nowhere/"+vueName(id)+".vue";
  entries[id]=path; files[path]=vueSource(id);
 }
 return {files,entries,dependencies:{vue:"3.5.48",...(parts.some(id=>["message","conversation"].includes(id))?markdownDeps:{})},guidance:"Import the default Vue 3.5 SFC by path. Pass reactive settings via :config, bind v-model and listen for action. Use Tailwind 4 and the catalog theme for styles."};
}
