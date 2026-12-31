import {extraBlocks,initialValue,choice,rows,mono,expandable} from "./mobile-blocks.mjs";
import { z } from "zod";

export const screenTargets = ["react", "next", "vue", "nuxt", "react-native", "html"];
const text = z.string().trim().min(1).max(500);
const id = z.string().regex(/^[a-z][a-z0-9_-]{0,47}$/);
export const screenSpec = z.strictObject({
  version: z.literal(1),
  title: text,
  language: z.enum(["en","pt","es","it"]),
  accent: z.string().regex(/^#[a-fA-F0-9]{6}$/),
  layout: z.enum(["stack","grid"]).optional(),
  blocks: z.array(z.discriminatedUnion("type", [
    ...extraBlocks,
    z.strictObject({ type: z.literal("menu"), label: text, items: z.array(z.strictObject({id,label:text})).min(1).max(12) }),
    z.strictObject({ type: z.literal("bar-chart"), label: text, items: z.array(z.strictObject({label:text,value:z.number().min(0).max(1e12)})).min(1).max(24) }),
    z.strictObject({ type: z.literal("table"), label: text, columns: z.array(text).min(1).max(8),
      rows: z.array(z.array(z.union([text,z.number()])).min(1).max(8)).min(1).max(50) }),
    z.strictObject({ type: z.literal("text"), text }),
    z.strictObject({ type: z.literal("heading"), text }),
    z.strictObject({ type: z.literal("divider") }),
    z.strictObject({ type: z.literal("progress"), label: text, value:z.number().int().min(0).max(100) }),
    z.strictObject({ type: z.literal("switch"), id, label:text }),
    z.strictObject({ type: z.literal("textarea"), id, label:text }),
    z.strictObject({ type: z.literal("input"), id, label: text }),
    z.strictObject({ type: z.literal("disclosure"), label: text, text }),
    z.strictObject({ type: z.literal("button"), id, label: text })
  ])).min(1).max(32)
});

const literal = value => JSON.stringify(value).replaceAll("<","\\u003c").replaceAll(">","\\u003e").replaceAll("&","\\u0026");
function ink(hex) {
  const [r,g,b] = hex.slice(1).match(/../g).map(n => parseInt(n,16)/255)
    .map(x => x <= .04045 ? x/12.92 : ((x+.055)/1.055)**2.4);
  return .2126*r+.7152*g+.0722*b > .179 ? "#000000" : "#ffffff";
}

export function renderScreen(target, input) {
  z.enum(screenTargets).parse(target);
  const spec = screenSpec.parse(input);
  const ids = new Set();
  for (const block of spec.blocks) {
    if (block.type === "table" && block.rows.some(row=>row.length !== block.columns.length))
      throw new Error("Provide one cell per column in each table row");
  }
  for (const block of spec.blocks.flatMap(b=>b.type==="menu" ? b.items : [b])) if (block.id) {
    if (ids.has(block.id) || block.id === "constructor" || block.id === "prototype") throw new Error("Choose a unique field or action ID instead of " + block.id);
    ids.add(block.id);
  }
  const data = literal(spec);
  const color = ink(spec.accent);
  const mobile = target === "react-native";
  const vue = target === "vue" || target === "nuxt";
  const html = target === "html";
  const filename = html ? "index.html" : vue ? "NowhereScreen.vue" : "NowhereScreen.tsx";
  const has = type => spec.blocks.some(b=>b.type===type);
  const panels = has("bar-chart") || has("table");
  const grid = spec.layout === "grid";
  let css = `.nw-screen{display:grid;gap:16px;max-width:36rem;margin:auto;padding:20px;font:1rem/1.5 system-ui,sans-serif;overflow-wrap:anywhere}
.nw-screen :is(h1,p){margin:0}.nw-screen h1{font-size:1.75rem;line-height:1.2}
.nw-screen label{display:grid;gap:6px;min-width:0}
.nw-screen :is(input,textarea,button,summary){box-sizing:border-box;min-height:48px;font:inherit;padding:10px}
.nw-screen .nw-card{display:grid;gap:8px;padding:16px;border:1px solid #8294a755;border-radius:12px;min-width:0}
.nw-screen fieldset{min-width:0}
.nw-screen label:has(input:is([type=checkbox],[type=radio])){display:flex;align-items:center}
.nw-screen input:is([type=checkbox],[type=radio]){width:24px;vertical-align:middle;accent-color:var(--accent,currentColor)}
.nw-screen hr{width:100%;border:0;border-top:1px solid currentColor;opacity:.3}
.nw-screen :is(input:not([type=checkbox],[type=radio]),textarea){width:100%;min-width:0;background:transparent;color:inherit;border:1px solid currentColor;border-radius:8px}
.nw-screen :is(summary,button){cursor:pointer}.nw-screen button{border:0;border-radius:8px;background:${spec.accent};color:${color};font-weight:600}`;
  if (grid) css += `
.nw-screen{max-width:68rem;grid-template-columns:repeat(auto-fit,minmax(min(100%,max(19rem,45%)),1fr));align-items:start}
.nw-screen>h1,.nw-screen>.nw-menu{grid-column:1/-1}`;
  if (has("menu")) css += `
.nw-screen .nw-menu{display:flex;flex-wrap:wrap;gap:8px}
.nw-screen .nw-menu button{border:1px solid currentColor;color:inherit;background:transparent;padding-inline:16px}
.nw-screen .nw-menu button:hover{background:color-mix(in srgb,currentColor 8%,transparent)}`;
  if (panels) css += `
.nw-screen .nw-panel{min-width:0;padding:18px;margin:0;border:1px solid color-mix(in srgb,currentColor 20%,transparent);border-radius:14px}
.nw-screen :is(caption,figcaption){text-align:start;font-size:1.1rem;font-weight:650;padding-bottom:12px}`;
  if (has("table")) css += `
.nw-table{overflow:auto}.nw-table table{border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums}
.nw-table :is(th,td){padding:10px 6px;text-align:start;border-bottom:1px solid color-mix(in srgb,currentColor 14%,transparent);min-width:5rem}
.nw-table :is(th,td):last-child{text-align:end}`;
  if (has("bar-chart")) css += `
.nw-bars ul{margin:0;padding:0;list-style:none;display:grid;gap:16px}
.nw-bars li{display:grid;grid-template-columns:1fr auto;gap:6px}
.nw-bars li div{grid-column:1/-1;background:color-mix(in srgb,currentColor 9%,transparent);border-radius:5px}
.nw-bars i{display:block;height:10px;background:${spec.accent};border-radius:5px}`;
  // Scope styles to this palette when several exported screens share a page.
  const rootClass = "nw-screen-" + spec.accent.slice(1) + (grid ? "-grid" : "");
  css = css.replaceAll(".nw-screen", "."+rootClass).replaceAll(".nw-table", "."+rootClass+" .nw-table").replaceAll(".nw-bars", "."+rootClass+" .nw-bars");
  const ref = i => "screen.blocks[" + i + "]";
  const hasAction = has("menu") || has("button");
  const field = b=>initialValue(b)!==undefined;
  const hasFields = hasAction || spec.blocks.some(field);
  const lines = spec.blocks.map((block,i) => {
    const b = ref(i), key = literal(block.id ?? "");
    const content = prop => vue ? "{{ " + b + "." + prop + " }}" : html ?
      escapeHTML(block[prop] ?? "") : "{" + b + "." + prop + "}";
    const label = content("label"), body = content("text");
    const cls = vue || html ? "class" : "className";
    const write = (expr, value) => html ? escapeHTML(String(value)) : vue ? "{{ " + expr + " }}" : "{" + expr + "}";
    if (block.type === "menu") {
      const items = block.items.map((item,j) => {
        const title = write(b+".items["+j+"].label", item.label);
        const action = literal(item.id);
        if (mobile) return `<Pressable accessibilityRole="button" style={styles.menuItem} onPress={() => onAction(${action}, {...fields.current})}><Text style={styles.body}>${title}</Text></Pressable>`;
        const attr = html ? `data-action=${action}` : vue ? `@click="emit('action', '${item.id}', { ...fields })"` : `onClick={() => onAction(${action}, {...fields.current})}`;
        return `<button type="button" ${attr}>${title}</button>`;
      }).join("\n      ");
      if (mobile) return `<View style={styles.menu} accessibilityLabel=${label}>${items}</View>`;
      const aria = html ? `aria-label="${escapeHTML(block.label).replaceAll('"','&quot;')}"` : vue ? `:aria-label="${b}.label"` : `aria-label={${b}.label}`;
      return `<nav ${cls}="nw-menu" ${aria}>${items}</nav>`;
    }
    if (block.type === "table") {
      if (mobile) return `<View style={styles.panel}>
      <Text accessibilityRole="header" style={styles.title}>${label}</Text>
      {${b}.rows.map((row,r) => <View key={r} style={styles.row}>
        {row.map((value,c) => <View key={c} style={styles.pair}><Text style={styles.body}>{${b}.columns[c]}</Text><Text style={styles.value}>{value}</Text></View>)}
      </View>)}
    </View>`;
      const headers = block.columns.map((col,c) => `<th scope="col">${write(b+".columns["+c+"]",col)}</th>`).join("");
      const rows = html ? block.rows.map(row => "<tr>"+row.map(v=>"<td>"+escapeHTML(String(v))+"</td>").join("")+"</tr>").join("\n") :
        vue ? `<tr v-for="(row,r) in ${b}.rows" :key="r"><td v-for="(value,c) in row" :key="c">{{ value }}</td></tr>` :
        `{${b}.rows.map((row,r) => <tr key={r}>{row.map((value,c) => <td key={c}>{value}</td>)}</tr>)}`;
      return `<div ${cls}="nw-panel nw-table" ${vue||html?'tabindex="0"':"tabIndex={0}"}><table><caption>${label}</caption><thead><tr>${headers}</tr></thead><tbody>${rows}</tbody></table></div>`;
    }
    if (block.type === "bar-chart") {
      const max = Math.max(...block.items.map(item=>item.value)) || 1;
      const bars = block.items.map((item,j) => {
        const at = b+".items["+j+"]";
        const name = write(at+".label",item.label), value = write(at+".value",item.value);
        const width = +(item.value/max*100).toFixed(3)+"%";
        if (mobile) return `<View><View style={styles.pair}><Text style={styles.body}>${name}</Text><Text style={styles.value}>${value}</Text></View><View style={styles.track}><View style={{width:"${width}",height:10,borderRadius:5,backgroundColor:screen.accent}} /></View></View>`;
        return `<li><span>${name}</span><strong>${value}</strong><div aria-hidden="true"><i ${html||vue ? 'style="width:'+width+'"' : 'style={{width:"'+width+'"}}'}></i></div></li>`;
      }).join("\n      ");
      return mobile ? `<View style={styles.panel}><Text accessibilityRole="header" style={styles.title}>${label}</Text>${bars}</View>` :
        `<figure ${cls}="nw-panel nw-bars"><figcaption>${label}</figcaption><ul>${bars}</ul></figure>`;
    }
    if (block.type==="heading") return mobile ? `<Text accessibilityRole="header" style={{fontSize:21,fontWeight:"600",color:"black"}}>${body}</Text>` : `<h2>${body}</h2>`;
    if (block.type==="divider") return mobile ? '<View style={{height:1,backgroundColor:"#cbd5e1"}} />' : "<hr />";
    if (block.type==="progress") return mobile ? `<View accessibilityRole="progressbar" accessibilityLabel=${label} accessibilityValue={{min:0,max:100,now:${block.value}}}><Text style={styles.body}>${label} · ${block.value}%</Text><View style={{height:6,backgroundColor:"#e2e8f0"}}><View style={{height:6,width:"${block.value}%",backgroundColor:screen.accent}} /></View></View>` :
      `<label>${label} · ${block.value}% <progress max=${html||vue?'"100"':'{100}'} value=${html||vue?'"'+block.value+'"':'{'+block.value+'}'}></progress></label>`;
    if(block.type==="spinner")return mobile?`<View><ActivityIndicator color={screen.accent}/><Text style={styles.body}>${label}</Text></View>`:`<label>${label}<progress></progress></label>`;
    if(block.type==="number-input"){
      if(mobile)return `<View><Text style={styles.body}>${label}</Text><TextInput keyboardType="decimal-pad" style={styles.input} accessibilityLabel=${label} onChangeText={value=>{fields.current[${key}]=value}} /></View>`;
      const change=html?"":vue?`v-model="fields['${block.id}']"`:`onChange={e=>{fields.current[${key}]=e.currentTarget.value}}`;
      return `<label>${label}<input input${vue||html?"mode":"Mode"}="decimal" name=${key} ${change}/></label>`;
    }
    if(block.type==="checkbox"&&mobile)return `<Pressable accessibilityRole="checkbox" accessibilityState={{checked:!!open[${i}]}} style={styles.toggle} onPress={()=>{fields.current[${key}]=String(!open[${i}]);setOpen(s=>({...s,[${i}]:!s[${i}]}))}}><Text style={styles.body}>{open[${i}]?"☑ ":"☐ "}${label}</Text></Pressable>`;
    if(choice(block)){
      const options=block.options.map((v,j)=>{
        const name=write(b+".options["+j+"]",v);
        if(mobile)return `<Pressable style={styles.toggle} accessibilityRole="radio" accessibilityState={{checked:!!open[${1000+i*10+j}]}} onPress={()=>{fields.current[${key}]=${b}.options[${j}];setOpen(s=>({...s,${block.options.map((_,k)=>(1000+i*10+k)+":"+(k===j)).join(",")}}))}}><Text style={styles.body}>{!!open[${1000+i*10+j}]?"◉ ":"○ "}${name}</Text></Pressable>`;
        const attr=html?'value="'+escapeHTML(v).replaceAll('"','&quot;')+'"':vue?`:value="${b}.options[${j}]" v-model="fields['${block.id}']"`:`value={${b}.options[${j}]} onChange={e=>{fields.current[${key}]=e.currentTarget.value}}`;
        return `<label><input type="radio" name=${key} ${attr}/>${name}</label>`;
      }).join("\n");
      return mobile?`<View accessibilityRole="radiogroup"><Text style={styles.body}>${label}</Text>${options}</View>`:`<fieldset><legend>${label}</legend>${options}</fieldset>`;
    }
    const entries=rows(block);
    if(entries){
      const values=entries.map((entry,j)=>{
        const item=b+".items["+j+"]";
        const name=entry.label ? write(block.items?item+".label":b+".label",entry.label):"";
        const value=write(block.items?item+(block.type==="list"?"":".text"):b+".text",block.type==="list"?block.items[j]:entry.text);
        if(expandable(block)){
          const slot=100+i*24+j;
          return mobile?`<View><Pressable style={styles.toggle} accessibilityRole="button" accessibilityState={{expanded:!!open[${slot}]}} onPress={()=>setOpen(s=>({...s,[${slot}]:!s[${slot}]}))}><Text style={styles.body}>{open[${slot}]?"− ":"+ "}${name}</Text></Pressable>{open[${slot}]&&<Text style={styles.body}>${value}</Text>}</View>`:`<details><summary>${name}</summary><p>${value}</p></details>`;
        }
        const title=(block.type==="timeline"?(j+1)+". ":"")+name;
        const line=block.type==="quote"?"“"+value+"”":block.type==="list"?"• "+value:value;
        if(mobile)return (title?`<Text style={{fontSize:17,fontWeight:"600",color:"black"}}>${title}</Text>`:"")+`<Text selectable style={${mono(block)?'{fontFamily:Platform.OS==="ios"?"Menlo":"monospace",color:"black"}':block.type==="metric"?"styles.heading":"styles.body"}}>${line}</Text>`;
        const tag=mono(block)?"code":block.type==="metric"?"strong":"p";
        return (title?`<strong>${title}</strong>`:"")+`<${tag}>${line}</${tag}>`;
      }).join("\n");
      return mobile?`<View style={{gap:8,padding:12,borderRadius:12,backgroundColor:"#f1f5f9"}}>${values}</View>`:`<div ${cls}="nw-card">${values}</div>`;
    }

    if (block.type==="switch"||block.type==="checkbox") {
      if (mobile) return `<View><Text style={styles.body}>${label}</Text><Switch accessibilityLabel=${label} value={!!open[${i}]} onValueChange={v=>{fields.current[${key}]=String(v);setOpen(s=>({...s,[${i}]:v}))}} /></View>`;
      const change=html?"":vue?`v-model="fields['${block.id}']" true-value="true" false-value="false"`:`onChange={e=>{fields.current[${key}]=String(e.currentTarget.checked)}}`;
      return `<label><input role="${block.type}" type="checkbox" name=${key} ${change} /> ${label}</label>`;
    }
    if (block.type==="textarea" && !mobile) {
      const change=html?"":vue?`v-model="fields['${block.id}']"`:`onChange={e=>{fields.current[${key}]=e.currentTarget.value}}`;
      return `<label>${label}<textarea name=${key} ${change}></textarea></label>`;
    }
    if (mobile) switch(block.type) {
      case "text": return `<Text style={styles.body}>${body}</Text>`;
      case "textarea":
      case "input": return `<View><Text style={styles.body}>${label}</Text><TextInput ${block.type==="textarea"?"multiline numberOfLines={4} ":""}style={styles.input} accessibilityLabel=${label} onChangeText={value => { fields.current[${key}] = value }} /></View>`;
      case "button": return `<Pressable accessibilityRole="button" style={styles.button} onPress={() => onAction(${key}, {...fields.current})}><Text style={{color:"${color}", fontWeight:"600"}}>${label}</Text></Pressable>`;
      case "disclosure": return `<View><Pressable accessibilityRole="button" style={styles.toggle} accessibilityState={{expanded:!!open[${i}]}} onPress={() => setOpen(s => ({...s,[${i}]:!s[${i}]}))}><Text style={styles.body}>{open[${i}] ? "− " : "+ "}${label}</Text></Pressable>{open[${i}] && <Text style={styles.body}>${body}</Text>}</View>`;
    }
    switch(block.type) {
      case "text": return `<p>${body}</p>`;
      case "disclosure": return `<details><summary>${label}</summary><p>${body}</p></details>`;
      case "input": return `<label>${label}<input name=${key} ${html ? "" : vue ? `v-model="fields['${block.id}']"` : `onChange={e => { fields.current[${key}] = e.currentTarget.value }}`} /></label>`;
      case "button": return `<button type="button" ${html ? `data-action=${key}` : vue ? `@click="emit('action', '${block.id}', { ...fields })"` : `onClick={() => onAction(${key}, {...fields.current})}`}>${label}</button>`;
    }
  }).map((line,i) => mobile && grid && spec.blocks[i].type !== "menu" ? `<View style={styles.cell}>${line}</View>` : line).join("\n    ");
  const initial = literal(Object.fromEntries(spec.blocks.filter(field).map(b => [b.id,initialValue(b)])));
  const action = "(id: string, values: Record<string, string>) => void";
  let code;
  if (html) code = `<!doctype html>
<html lang="${spec.language}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHTML(spec.title)}</title><style>${css}</style></head>
<body><main class="${rootClass}"><h1>${escapeHTML(spec.title)}</h1>
    ${lines}
</main><script>
const root = document.querySelector(".${rootClass}");
root.addEventListener("click", event => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const values = ${initial};
  for(const input of root.querySelectorAll("input,textarea")) if(input.type!=="radio"||input.checked) values[input.name]=input.type==="checkbox"?String(input.checked):input.value;
  root.dispatchEvent(new CustomEvent("nowhere-action", { bubbles:true, detail:{id:button.dataset.action,values} }));
});
</script></body></html>`;
  else if (vue) code = `<script setup lang="ts">
${hasFields ? 'import { reactive } from "vue";' : ""}
const screen = ${data} as const;
${hasFields ? `const fields = reactive<Record<string,string>>(${initial});` : ""}
${hasAction ? "const emit = defineEmits<{action:[id:string, values:Record<string,string>]}>();" : ""}
</script>
<template>
  <section class="${rootClass}" :lang="screen.language"><h1>{{ screen.title }}</h1>
    ${lines}
  </section>
</template>
<style scoped>${css}</style>`;
  else if (mobile) {

    const press = has("disclosure") || has("checkbox") || spec.blocks.some(expandable) || spec.blocks.some(choice);
    const toggle = press || has("switch");
    code = `${hasFields||toggle ? `import { ${[hasFields && "useRef",toggle && "useState"].filter(Boolean).join(", ")} } from "react";`:""}
import { ScrollView, Text, StyleSheet${grid||panels||has("number-input")||has("spinner")||spec.blocks.some(rows)||has("menu")||toggle||has("divider")||has("progress")||has("textarea")||has("input")?", View":""}${has("number-input")||has("input")||has("textarea")?", TextInput":""}${has("switch")?", Switch":""}${has("spinner")?", ActivityIndicator":""}${spec.blocks.some(mono)?", Platform":""}${press||hasAction?", Pressable":""} } from "react-native";
const screen = ${data} as const;
export default function NowhereScreen(${hasAction ? `{onAction}: {onAction: ${action}}` : ""}) {
  ${hasFields ? `const fields = useRef<Record<string,string>>(${initial});` : ""}
  ${toggle ? "const [open,setOpen] = useState<Record<number,boolean>>({});" : ""}
  return <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
    <Text accessibilityRole="header" style={styles.heading}>{screen.title}</Text>
    ${grid ? `<View style={styles.grid}>${lines}</View>` : lines}
  </ScrollView>;
}
const styles = StyleSheet.create({
  page:{width:"100%",maxWidth:${grid?1088:576},alignSelf:"center",gap:16,padding:20,backgroundColor:"white"},
  ${grid ? `grid:{flexDirection:"row",flexWrap:"wrap",gap:16,alignItems:"flex-start"},
  cell:{flexGrow:1,flexShrink:1,flexBasis:304,minWidth:"45%",maxWidth:"100%"},` : ""}
  ${has("menu") ? `menu:{width:"100%",flexDirection:"row",flexWrap:"wrap",gap:8},
  menuItem:{maxWidth:"100%",minHeight:48,borderRadius:8,borderWidth:1,paddingHorizontal:16,justifyContent:"center"},` : ""}
  ${panels ? `panel:{borderWidth:1,borderColor:"#ced5dd",borderRadius:14,padding:18,gap:14},
  title:{fontSize:18,fontWeight:"600",color:"black"},
  pair:{flexDirection:"row",flexWrap:"wrap",justifyContent:"space-between",gap:6},
  value:{fontSize:16,fontWeight:"600",color:"black"},` : ""}
  ${has("table") ? 'row:{gap:6,paddingTop:8,borderTopWidth:1,borderColor:"#ced5dd"},' : ""}
  ${has("bar-chart") ? 'track:{marginTop:6,borderRadius:5,backgroundColor:"#edf0f3"},' : ""}
  heading:{fontSize:28,fontWeight:"700",color:"black"},body:{fontSize:16,color:"black"},
  input:{minHeight:48,fontSize:16,color:"black",borderWidth:1,borderRadius:8,padding:10,marginTop:6},
  toggle:{minHeight:48,justifyContent:"center"},
  button:{minHeight:48,alignItems:"center",justifyContent:"center",borderRadius:8,padding:10,backgroundColor:screen.accent}
});`;
  } else code = `${target === "next" ? '"use client";\n' : ""}${hasFields ? 'import { useRef } from "react";' : ""}
const screen = ${data} as const;
export default function NowhereScreen(${hasAction ? `{onAction}: {onAction: ${action}}` : ""}) {
  ${hasFields ? `const fields = useRef<Record<string,string>>(${initial});` : ""}
  return <section className="${rootClass}" lang={screen.language}>
    <style>{${literal(css)}}</style>
    <h1>{screen.title}</h1>
    ${lines}
  </section>;
}`;
  return { target, filename, code: code+"\n", spec };
}
function escapeHTML(value) {
  return value.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
}
