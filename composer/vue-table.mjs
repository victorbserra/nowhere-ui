export const tableTemplate = `<section class="min-w-0 space-y-3">
  <h2 v-if="p.title" class="text-2xl font-semibold">{{p.title}}</h2>
  <div class="flex flex-wrap items-center gap-3">
    <input v-if="has('filter')" v-model="query" :aria-label="t[3]" :placeholder="t[3]" type="search" class="min-h-11 grow rounded-lg border border-border bg-background px-3"/>
    <select v-if="has('group')" v-model="group" :aria-label="t[4]" class="min-h-11 rounded-lg border border-border bg-background px-3">
      <option value="">{{t[4]}}</option><option v-for="c in allColumns" :key="c.key" :value="c.key">{{c.label}}</option>
    </select>
    <details v-if="has('columns')"><summary>{{t[0]}}</summary>
      <label v-for="c in allColumns" :key="c.key" class="mr-4 inline-flex items-center gap-2">
        <input type="checkbox" :checked="!hidden.includes(c.key)" :disabled="cols.length===1&&!hidden.includes(c.key)" @change="toggle(c.key)"/>{{c.label}}
      </label>
    </details>
    <button v-if="has('export')" type="button" class="min-h-11 rounded-md border border-border px-3" @click="download">CSV ↓</button>
  </div>
  <div ref="frame" role="region" :aria-label="p.title||p.label" tabindex="0" class="relative overflow-auto" :class="stackClass" :style="virtual?{maxHeight:'480px'}:{}" @scroll="top=$event.target.scrollTop">
    <table class="w-full border-collapse text-left" :aria-rowcount="records.length+1">
      <caption class="sr-only">{{p.label||p.title}}</caption>
      <thead class="sticky top-0 z-10 bg-card"><tr>
        <th v-if="has('select')"><input type="checkbox" :aria-label="t[5]" :checked="allSelected" :indeterminate="someSelected&&!allSelected" @change="selectAll($event.target.checked)"/></th>
        <th v-if="has('drag')||has('expand')"/>
        <th v-for="c in cols" :key="c.key" scope="col" :style="style(c)" class="border-b border-border px-3 py-3" :aria-sort="order===c.key?(asc?'ascending':'descending'):undefined">
          <button v-if="has('sort')" type="button" @click="sort(c.key)">{{c.label}} {{order===c.key?(asc?'↑':'↓'):''}}</button><template v-else>{{c.label}}</template>
          <button v-if="has('pin')" :aria-label="t[6]+' '+c.label" :aria-pressed="pin===c.key" type="button" class="mx-2 aria-pressed:text-primary" @click="pin=pin===c.key?null:c.key">⌖</button>
          <button v-if="has('resize')" type="button" class="touch-none cursor-col-resize px-2" :aria-label="t[7]+' '+c.label" @pointerdown="resizeStart($event,c)" @pointermove="resizeMove($event,c)" @keydown.left.prevent="resize(c,-16)" @keydown.right.prevent="resize(c,16)" @dblclick="delete widths[c.key]">↔</button>
        </th>
      </tr></thead>
      <tbody>
        <tr v-if="start" aria-hidden="true"><td :colspan="span" :style="{height:start*48+'px'}"/></tr>
        <template v-for="(entry,i) in viewport" :key="entry.key">
          <tr v-if="entry.group" class="h-12 bg-subtle"><th :colspan="span"><button type="button" :aria-expanded="!closed.has(entry.key)" @click="flip(closed,entry.key)">{{closed.has(entry.key)?'▸':'▾'}} {{entry.name}} ({{entry.count}})</button></th></tr>
          <template v-else>
            <tr class="border-b border-border hover:bg-subtle" :aria-rowindex="start+i+2" :draggable="canMove" @dragstart="source=entry.pos" @dragover.prevent @drop.prevent="move(source,entry.pos)" @click="emit('action',entry.row)">
              <td v-if="has('select')" @click.stop><input type="checkbox" :aria-label="t[5]+' '+(entry.pos+1)" :checked="selected.has(entry.row)" @change="pick(entry.row)"/></td>
              <td v-if="has('drag')||has('expand')" @click.stop>
                <button v-if="has('expand')" type="button" :aria-label="t[8]" :aria-expanded="expanded.has(entry.row)" @click="flip(expanded,entry.row)">↕</button>
                <template v-if="has('drag')"><button type="button" :aria-label="t[9]" :disabled="!canMove||!entry.pos" @click="move(entry.pos,entry.pos-1)">↑</button>
                <button type="button" :aria-label="t[10]" :disabled="!canMove||entry.pos===rows.length-1" @click="move(entry.pos,entry.pos+1)">↓</button></template>
              </td>
              <td v-for="c in cols" :key="c.key" :style="style(c)" :data-label="c.label" class="px-3">
                <div :class="virtual?'h-12 truncate leading-[48px]':'py-3'">{{show(entry.row[c.key],c)}}</div>
              </td>
            </tr>
            <tr v-if="expanded.has(entry.row)"><td :colspan="span" class="p-4"><slot name="detail" :row="entry.row"><dl><template v-for="c in allColumns" :key="c.key"><dt>{{c.label}}</dt><dd>{{show(entry.row[c.key],c)}}</dd></template></dl></slot></td></tr>
          </template>
        </template>
        <tr v-if="end<records.length" aria-hidden="true"><td :colspan="span" :style="{height:(records.length-end)*48+'px'}"/></tr>
      </tbody>
      <tfoot v-if="has('summary')" class="font-semibold tabular-nums"><tr><td v-if="span>cols.length" :colspan="span-cols.length"/><td v-for="(c,i) in cols" :key="c.key" class="px-3 py-3">{{summary(c,i)}}</td></tr></tfoot>
    </table>
  </div>
  <div v-if="has('paginate')" class="flex items-center gap-3"><button type="button" :disabled="!index" @click="index--">←</button>{{index+1}} / {{Math.max(1,Math.ceil(sorted.length/size))}}<button type="button" :disabled="(index+1)*size>=sorted.length" @click="index++">→</button></div>
</section>`;
export const tableScript = String.raw`const frame=ref(null),top=ref(0),group=ref(""),source=ref(-1),pin=ref(null),widths=ref(Object.create(null))
const closed=ref(new Set()),expanded=ref(new Set()),selected=ref(new Set())
const has=name=>!!p.features?.some(f=>(f.id||f)===name)
const rows=ref(p.rows||p.items||[])
watch(()=>p.rows||p.items,v=>{rows.value=v||[];selected.value.clear();expanded.value.clear()})
const t=computed(()=>({
 pt:["Colunas","Total","Média","Buscar","Agrupar","Selecionar","Fixar","Redimensionar","Detalhes","Subir","Descer"],
 es:["Columnas","Total","Media","Buscar","Agrupar","Seleccionar","Fijar","Cambiar tamaño","Detalles","Subir","Bajar"],
 it:["Colonne","Totale","Media","Cerca","Raggruppa","Seleziona","Fissa","Ridimensiona","Dettagli","Sposta su","Sposta giù"]
})[p.locale?.slice(0,2)]||["Columns","Total","Average","Search","Group","Select","Pin","Resize","Details","Move up","Move down"])
const hidden=ref([])
function toggle(key){flipArray(hidden,key)}
function flipArray(arr,key){arr.value=arr.value.includes(key)?arr.value.filter(k=>k!==key):[...arr.value,key]}
function flip(set,key){if(set.has(key))set.delete(key);else set.add(key)}
const allColumns=computed(()=>(p.columns||Object.keys(rows.value[0]||{})).map(c=>typeof c==="string"?{...p.fields?.[c],label:p.fields?.[c]?.label||c,key:c}:{...c,key:c.key||c.id}))
const cols=computed(()=>allColumns.value.filter(c=>!hidden.value.includes(c.key)).sort((a,b)=>Number(b.key===pin.value)-Number(a.key===pin.value)))
const span=computed(()=>cols.value.length+Number(has("select"))+Number(has("drag")||has("expand")))
const size=computed(()=>Math.max(1,Number(p.pageSize)||10))
const order=ref(null),asc=ref(true)
function sort(key){asc.value=order.value!==key||!asc.value;order.value=key}
const sorted=computed(()=>{
 const q=query.value.toLowerCase()
 const list=rows.value.filter(r=>!q||allColumns.value.some(c=>String(r[c.key]??"").toLowerCase().includes(q)))
 if(order.value!==null){
  const collator=new Intl.Collator(p.locale||"en",{numeric:true})
  list.sort((a,b)=>{const x=a[order.value],y=b[order.value];return (typeof x==="number"&&typeof y==="number"?x-y:collator.compare(String(x),String(y)))*(asc.value?1:-1)})
 }
 return list
})
const records=computed(()=>{
 const offset=has("paginate")?index.value*size.value:0
 const page=has("paginate")?sorted.value.slice(offset,offset+size.value):sorted.value
 const entries=page.map((row,i)=>({row,key:"row-"+(i+offset),pos:i+offset}))
 if(!group.value)return entries
 const groups=new Map()
 for(const entry of entries){const name=String(entry.row[group.value]??"");if(!groups.has(name))groups.set(name,[]);groups.get(name).push(entry)}
 return [...groups].flatMap(([name,list])=>{const key="group-"+name;return [{group:true,name,key,count:list.length},...closed.value.has(key)?[]:list]})
})
watch([sorted,group],()=>{index.value=0;closed.value.clear()})
watch([index,sorted,group],()=>{if(frame.value)frame.value.scrollTop=0;top.value=0})
const virtual=computed(()=>has("virtualize")&&!expanded.value.size)
const start=computed(()=>virtual.value?Math.min(Math.max(0,records.value.length-16),Math.max(0,Math.floor(top.value/48)-5)):0)
const end=computed(()=>virtual.value?Math.min(records.value.length,start.value+21):records.value.length)
const viewport=computed(()=>records.value.slice(start.value,end.value))
const stackClass=computed(()=>has("stack")&&!virtual.value?"@container @max-xl:[&_thead]:sr-only @max-xl:[&_tbody]:block @max-xl:[&_tfoot]:block @max-xl:[&_tr]:block @max-xl:[&_td]:flex @max-xl:[&_td]:justify-between @max-xl:[&_td]:gap-4 @max-xl:[&_td[data-label]]:before:content-[attr(data-label)] @max-xl:[&_td]:items-center":"")
function style(c){
 const w=widths.value[c.key]
 return {...(w?{minWidth:w+"px",maxWidth:w+"px",width:w+"px"}:{}),...(pin.value===c.key?{position:"sticky",left:"0",background:"var(--card)"}:{})}
}
let drag=null
function resizeStart(e,c){e.currentTarget.setPointerCapture(e.pointerId);drag={x:e.clientX,w:e.currentTarget.parentElement.offsetWidth}}
function resize(c,n){widths.value[c.key]=Math.max(72,Math.min(1200,(widths.value[c.key]||160)+n))}
function resizeMove(e,c){if(drag&&e.currentTarget.hasPointerCapture(e.pointerId)){widths.value[c.key]=drag.w;resize(c,e.clientX-drag.x)}}
const allSelected=computed(()=>!!sorted.value.length&&sorted.value.every(r=>selected.value.has(r)))
const someSelected=computed(()=>sorted.value.some(r=>selected.value.has(r)))
function selectAll(checked){for(const row of sorted.value)checked?selected.value.add(row):selected.value.delete(row);emit("change",[...selected.value])}
function pick(row){flip(selected.value,row);emit("change",[...selected.value])}
const canMove=computed(()=>has("drag")&&!order.value&&!group.value&&!query.value)
function move(a,b){
 source.value=-1
 if(!canMove.value||a===b||a<0||b<0||b>=rows.value.length)return
 const next=rows.value.slice();next.splice(b,0,...next.splice(a,1));rows.value=next;emit("rows-change",next)
}
const show=(v,c)=>typeof v==="boolean"?(v?"✓":"−"):fmt(v,c.format)
function summary(c,i){
 const numeric=c.type==="number"||["currency","number","percent"].includes(c.format)
 const mode=c.total||(numeric?(c.format==="percent"?"average":"sum"):"none")
 if(mode==="none")return i===0?t.value[1]:""
 const values=sorted.value.map(r=>r[c.key]).filter(x=>x!=null&&x!=="").map(Number).filter(Number.isFinite)
 if(!values.length)return "–"
 const sum=values.reduce((a,b)=>a+b,0)
 return mode==="average"?t.value[2]+" "+fmt(sum/values.length,c.format):fmt(sum,c.format)
}
function download(){
 const quote=v=>'"'+String(v??"").replace(/^[=+@\-\t\r]/,x=>"'"+x).replaceAll('"','""')+'"'
 const csv=[cols.value.map(c=>c.label),...sorted.value.map(r=>cols.value.map(c=>r[c.key]))].map(row=>row.map(quote).join(",")).join("\r\n")
 const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv"}));a.download="export.csv";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),100)
}`;
