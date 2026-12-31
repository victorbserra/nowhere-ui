import { z } from "zod";

export const screenTargets = ["react", "next", "vue", "nuxt", "react-native", "html"];
const text = z.string().trim().min(1).max(500);
const id = z.string().regex(/^[a-z][a-z0-9_-]{0,47}$/);
export const screenSpec = z.strictObject({
  version: z.literal(1),
  title: text,
  language: z.enum(["en","pt","es","it"]),
  accent: z.string().regex(/^#[a-fA-F0-9]{6}$/),
  blocks: z.array(z.discriminatedUnion("type", [
    z.strictObject({ type: z.literal("text"), text }),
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
  for (const block of spec.blocks) if (block.id) {
    if (ids.has(block.id) || block.id === "constructor" || block.id === "prototype") throw new Error("Choose a unique field or action ID instead of " + block.id);
    ids.add(block.id);
  }
  const data = literal(spec);
  const color = ink(spec.accent);
  const mobile = target === "react-native";
  const vue = target === "vue" || target === "nuxt";
  const html = target === "html";
  const filename = html ? "index.html" : vue ? "NowhereScreen.vue" : "NowhereScreen.tsx";
  const css = `.nw-screen{display:grid;gap:16px;max-width:36rem;margin:auto;padding:20px;font:1rem/1.5 system-ui,sans-serif;overflow-wrap:anywhere}
.nw-screen :is(h1,p){margin:0}.nw-screen h1{font-size:1.75rem;line-height:1.2}
.nw-screen label{display:grid;gap:6px;min-width:0}
.nw-screen :is(input,button,summary){box-sizing:border-box;min-height:48px;font:inherit;padding:10px}
.nw-screen input{width:100%;min-width:0;background:transparent;color:inherit;border:1px solid currentColor;border-radius:8px}
.nw-screen :is(summary,button){cursor:pointer}.nw-screen button{border:0;border-radius:8px;background:${spec.accent};color:${color};font-weight:600}`;
  const ref = i => "screen.blocks[" + i + "]";
  const hasAction = spec.blocks.some(b=>b.type==="button");
  const hasFields = hasAction || spec.blocks.some(b=>b.type==="input");
  const lines = spec.blocks.map((block,i) => {
    const b = ref(i), key = literal(block.id ?? "");
    const content = prop => vue ? "{{ " + b + "." + prop + " }}" : html ?
      escapeHTML(block[prop] ?? "") : "{" + b + "." + prop + "}";
    const label = content("label"), body = content("text");
    if (mobile) switch(block.type) {
      case "text": return `<Text style={styles.body}>${body}</Text>`;
      case "input": return `<View><Text style={styles.body}>${label}</Text><TextInput style={styles.input} accessibilityLabel=${label} onChangeText={value => { fields.current[${key}] = value }} /></View>`;
      case "button": return `<Pressable accessibilityRole="button" style={styles.button} onPress={() => onAction(${key}, {...fields.current})}><Text style={{color:"${color}", fontWeight:"600"}}>${label}</Text></Pressable>`;
      case "disclosure": return `<View><Pressable accessibilityRole="button" style={styles.toggle} accessibilityState={{expanded:!!open[${i}]}} onPress={() => setOpen(s => ({...s,[${i}]:!s[${i}]}))}><Text style={styles.body}>{open[${i}] ? "− " : "+ "}${label}</Text></Pressable>{open[${i}] && <Text style={styles.body}>${body}</Text>}</View>`;
    }
    switch(block.type) {
      case "text": return `<p>${body}</p>`;
      case "disclosure": return `<details><summary>${label}</summary><p>${body}</p></details>`;
      case "input": return `<label>${label}<input name=${key} ${html ? "" : vue ? `v-model="fields['${block.id}']"` : `onChange={e => { fields.current[${key}] = e.currentTarget.value }}`} /></label>`;
      case "button": return `<button type="button" ${html ? `data-action=${key}` : vue ? `@click="emit('action', '${block.id}', { ...fields })"` : `onClick={() => onAction(${key}, {...fields.current})}`}>${label}</button>`;
    }
  }).join("\n    ");
  const initial = literal(Object.fromEntries(spec.blocks.filter(b => b.type === "input").map(b => [b.id,""])));
  const action = "(id: string, values: Record<string, string>) => void";
  let code;
  if (html) code = `<!doctype html>
<html lang="${spec.language}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHTML(spec.title)}</title><style>${css}</style></head>
<body><main class="nw-screen"><h1>${escapeHTML(spec.title)}</h1>
    ${lines}
</main><script>
const root = document.querySelector(".nw-screen");
root.addEventListener("click", event => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const values = Object.fromEntries(Array.from(root.querySelectorAll("input"), input => [input.name,input.value]));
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
  <section class="nw-screen" :lang="screen.language"><h1>{{ screen.title }}</h1>
    ${lines}
  </section>
</template>
<style scoped>${css}</style>`;
  else if (mobile) {
    const has = type => spec.blocks.some(b=>b.type===type);
    const toggle = has("disclosure");
    code = `${hasFields||toggle ? `import { ${[hasFields && "useRef",toggle && "useState"].filter(Boolean).join(", ")} } from "react";`:""}
import { ScrollView, Text, StyleSheet${toggle||has("input")?", View":""}${has("input")?", TextInput":""}${toggle||has("button")?", Pressable":""} } from "react-native";
const screen = ${data} as const;
export default function NowhereScreen(${hasAction ? `{onAction}: {onAction: ${action}}` : ""}) {
  ${hasFields ? `const fields = useRef<Record<string,string>>(${initial});` : ""}
  ${toggle ? "const [open,setOpen] = useState<Record<number,boolean>>({});" : ""}
  return <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
    <Text accessibilityRole="header" style={styles.heading}>{screen.title}</Text>
    ${lines}
  </ScrollView>;
}
const styles = StyleSheet.create({
  page:{width:"100%",maxWidth:576,alignSelf:"center",gap:16,padding:20,backgroundColor:"white"},
  heading:{fontSize:28,fontWeight:"700",color:"black"},body:{fontSize:16,color:"black"},
  input:{minHeight:48,fontSize:16,color:"black",borderWidth:1,borderRadius:8,padding:10,marginTop:6},
  toggle:{minHeight:48,justifyContent:"center"},
  button:{minHeight:48,alignItems:"center",justifyContent:"center",borderRadius:8,padding:10,backgroundColor:screen.accent}
});`;
  } else code = `${target === "next" ? '"use client";\n' : ""}${hasFields ? 'import { useRef } from "react";' : ""}
const screen = ${data} as const;
export default function NowhereScreen(${hasAction ? `{onAction}: {onAction: ${action}}` : ""}) {
  ${hasFields ? `const fields = useRef<Record<string,string>>(${initial});` : ""}
  return <section className="nw-screen" lang={screen.language}>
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
