export const markdownDeps={"unified":"11.0.5","remark-parse":"11.0.0","remark-gfm":"4.0.1"}
export const markdownScript=`import { h } from 'vue'
import { unified } from 'unified'
import parse from 'remark-parse'
import gfm from 'remark-gfm'
const parser=unified().use(parse).use(gfm)
const markdown=computed(()=>p.format==="markdown"||p.features?.includes("markdown"))
function Markdown({text}){
 const tree=parser.parse(String(text||""))
 const links=new Map(tree.children.filter(n=>n.type==="definition").map(n=>[n.identifier,n.url]))
 const tags={paragraph:"p",strong:"strong",emphasis:"em",delete:"del",blockquote:"blockquote",listItem:"li",tableCell:"td",tableRow:"tr"}
 function render(n){
  const children=n.children?.map(render)??[]
  if(n.type==="list")return h(n.ordered?"ol":"ul",{start:n.start,class:"pl-5 "+(n.ordered?"list-decimal":"list-disc")},children)
  if(n.type==="listItem"&&n.checked!=null)children.unshift(h("input",{type:"checkbox",disabled:true,checked:n.checked}))
  if(tags[n.type])return h(tags[n.type],{},children)
  if(n.type==="table")return h("div",{class:"overflow-auto"},[h("table",{},[h("tbody",{},children)])])
  if(n.type==="heading")return h("h"+n.depth,{class:"font-semibold"},children)
  if(n.type==="inlineCode")return h("code",{},n.value)
  if(n.type==="code")return h("pre",{class:"overflow-auto"},[h("code",{},n.value)])
  if(n.type==="break"||n.type==="thematicBreak")return h(n.type==="break"?"br":"hr")
  if(["link","image","imageReference","linkReference"].includes(n.type)){
   const dest=url(n.url??links.get(n.identifier))
   return h("a",{href:dest,rel:"noopener noreferrer",target:"_blank",class:"text-primary underline"},n.alt||children)
  }
  return n.value??children
 }
 return h("div",{class:"flex flex-col gap-3 leading-relaxed"},tree.children.map(render))
}`
export const maskScript=String.raw`const slots={"#":/\d/,"@":/\p{L}/u,"*":/[\p{L}\d]/u}
function masked(el){
 const text=el.value
 if(!p.mask)return update(text)
 if(typeof p.mask==="function"){el.value=p.mask(text);return update(el.value)}
 const patterns=[].concat(p.mask).filter(v=>typeof v==="string")
 const size=s=>[...s].filter(c=>slots[c]).length
 const typed=[...text].filter(c=>slots["*"].test(c))
 const pattern=patterns.sort((a,b)=>size(a)-size(b)).find(s=>size(s)>=typed.length)??patterns.at(-1)
 if(!pattern)return update(text)
 let out="",literal=""
 for(const c of pattern){
  if(!slots[c]){literal+=c;continue}
  while(typed.length&&!slots[c].test(typed[0]))typed.shift()
  if(!typed.length)break
  out+=literal+typed.shift();literal=""
 }
 el.value=out;update(out)
}`
export const shellScript=`const has=id=>p.features?.includes(id)
const command=ref(null),width=ref(236),theme=ref("system"),toast=ref("")
const words=computed(()=>({pt:["Buscar","Tema","Redimensionar","Fechar"],it:["Cerca","Tema","Ridimensiona","Chiudi"],es:["Buscar","Tema","Cambiar tamaño","Cerrar"]})[p.locale?.slice(0,2)]||["Search","Theme","Resize","Close"])
let timer,restore,offset
function notify(message){if(!has("toast"))return;toast.value=message;clearTimeout(timer);timer=setTimeout(()=>toast.value="",4500)}
function open(){if(has("command")){query.value="";command.value.showModal()}}
function shortcut(e){if(has("command")&&(e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==="k"){e.preventDefault();open()}}
function setTheme(v){theme.value=v;document.documentElement.dataset.theme=v;try{localStorage.setItem("nowhere-theme",v)}catch{}}
function resize(n){width.value=Math.min(420,Math.max(164,n))}
function grab(e){offset=e.clientX-width.value;e.currentTarget.setPointerCapture(e.pointerId)}
function drag(e){if(e.currentTarget.hasPointerCapture(e.pointerId))resize(e.clientX-offset)}
onMounted(()=>{
 restore=document.documentElement.getAttribute("data-theme")
 if(has("theme")){
  let initial=p.mode||"system"
  try{initial=localStorage.getItem("nowhere-theme")||initial}catch{}
  setTheme(["light","dark","system"].includes(initial)?initial:"system")
 }
 window.addEventListener("keydown",shortcut)
})
onUnmounted(()=>{
 clearTimeout(timer);window.removeEventListener("keydown",shortcut)
 if(has("theme")){if(restore==null)document.documentElement.removeAttribute("data-theme");else document.documentElement.dataset.theme=restore}
})
defineExpose({notify,open})`
export const shellTemplate=`<div class="min-h-screen bg-background text-foreground">
<header class="flex flex-wrap items-center justify-between gap-4 border-b border-border px-6 py-4">
<strong>{{p.name}}</strong>
<nav class="flex flex-wrap gap-4" :class="{'md:hidden':has('resize')}"><a v-for="a in items" :key="a.href" :aria-current="a.href===p.current?'page':undefined" class="hover:underline aria-current:text-primary" :href="url(a.href)">{{label(a)}}</a></nav>
<button v-if="has('command')" type="button" @click="open">{{words[0]}} ⌘ K</button>
<button v-if="has('theme')" type="button" :aria-label="words[1]" @click="setTheme(theme==='light'?'dark':theme==='dark'?'system':'light')">{{theme==='light'?'☀':theme==='dark'?'☾':'◐'}}</button>
<a v-if="p.action" class="inline-flex min-h-11 items-center rounded-lg bg-primary px-4 text-primary-foreground" :href="url(p.action.href)">{{label(p.action)}}</a>
</header>
<div class="flex">
 <nav v-if="has('resize')" class="hidden shrink-0 flex-col gap-3 p-4 md:flex" :style="{width:width+'px'}"><a v-for="a in items" :key="a.href" :href="url(a.href)" :aria-current="a.href===p.current?'page':undefined">{{label(a)}}</a></nav>
 <button v-if="has('resize')" type="button" :aria-label="words[2]" class="hidden w-2 touch-none cursor-col-resize bg-subtle md:block" @pointerdown="grab" @pointermove="drag" @keydown.left.prevent="resize(width-12)" @keydown.right.prevent="resize(width+12)"/>
 <Transition :css="has('motion')" mode="out-in" enter-active-class="motion-safe:transition-opacity" enter-from-class="motion-safe:opacity-0" leave-active-class="motion-safe:transition-opacity" leave-to-class="motion-safe:opacity-0">
   <main class="min-w-0 flex-1" :key="p.current"><slot/></main>
 </Transition>
</div>
<dialog v-if="has('command')" ref="command" class="m-auto w-full max-w-md rounded-xl bg-card p-4 text-foreground backdrop:bg-black/40" :aria-label="words[0]">
<button type="button" :aria-label="words[3]" class="float-right" @click="command.close()">×</button>
<input v-model="query" autofocus type="search" :aria-label="words[0]" :placeholder="words[0]" @keydown.enter.prevent="command.querySelector('a')?.click()"/>
<a v-for="a in items.filter(x=>label(x).toLowerCase().includes(query.toLowerCase()))" :key="a.href" class="block p-2" :href="url(a.href)" @click="command.close()">{{label(a)}}</a>
</dialog>
<div v-if="has('toast')" role="status" class="fixed bottom-4 right-4 rounded-xl bg-card text-foreground shadow-lg empty:hidden"><div v-if="toast" class="p-4">{{toast}} <button type="button" :aria-label="words[3]" @click="toast=''">×</button></div></div>
</div>`
