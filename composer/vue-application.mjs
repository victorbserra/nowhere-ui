import {publicFiles} from "./site.mjs";
import {pathsOf} from "./page.mjs";
import {vueBundle,vueName} from "./vue-parts.mjs";
const json=value=>JSON.stringify(value,null,2)+"\n";

// Keep user content in JSON, never interpolate it into a Vue template or script.
const renderer=`<script setup>
import {inject,computed} from "vue"
import parts from "./registry.js"
const props=defineProps({nodes:Array})
const context=inject("nowhere")
const list=computed(()=>(props.nodes||[]).filter(n=>n&&Object.hasOwn(parts,n.use)))
</script>
<template>
  <component v-for="(node,i) in list" :key="i" :is="parts[node.use]" :config="context.propsFor(node)"
    @action="context.act(node,$event)" @change="context.change(node,$event)" @rows-change="context.reorder($event)">
    <template v-if="node.children && node.use!=='carousel'" #default><NowhereNodes :nodes="node.children"/></template>
    <template v-if="node.start" #start><NowhereNodes :nodes="node.start"/></template>
    <template v-if="node.end" #end><NowhereNodes :nodes="node.end"/></template>
    <template v-if="node.base" #base><NowhereNodes :nodes="node.base"/></template>
    <template v-if="node.actions" #actions><NowhereNodes :nodes="node.actions"/></template>
    <template v-if="Array.isArray(node.media)" #media><NowhereNodes :nodes="node.media"/></template>
    <template v-if="node.trigger" #trigger>{{node.trigger[0]?.text||node.label}}</template>
    <template #content="{nodes}"><NowhereNodes :nodes="nodes"/></template>
  </component>
</template>
`;
const context=`import {ref,computed} from 'vue'
import Papa from 'papaparse'
import project from './project.json'
import sources from './data.json'
export function workspace(screen,notify){
  const schema=project.data?.[screen.data]?.fields||{}
  const rows=ref((sources[screen.data]||[]).map(row=>({...row})))
  const record=ref(null),filters=ref({}),cart=ref([]),message=ref('')
  const visible=computed(()=>rows.value.filter(row=>Object.entries(filters.value).every(([key,v])=>{
    if(!v)return true
    if(key==='from')return row.date>=v
    if(key==='to')return row.date<=v
    return String(row[key])===v
  })))
  function propsFor(node){
    const props={...project.format,...node,schema,features:node.features??project.components?.[node.use]}
    if(node.use==='filter-bar')return {...props,rows:rows.value,fields:schema}
    if(['metric-row','chart-card','data-list'].includes(node.use))return {...props,rows:visible.value,fields:schema}
    if(node.use==='record-form')return {...props,record:record.value}
    if(node.use==='cart-view')return {...props,items:cart.value}
    if(node.use==='cart-button')return {...props,count:cart.value.length}
    return props
  }
  function change(node,value){
    if(node.use==='filter-bar')filters.value=value
    if(node.use==='cart-view')cart.value=cart.value.filter(x=>x.id!==value.id)
    notify({type:'change',part:node.use,value})
  }
  async function act(node,value){
    if(node.use==='data-list') record.value=value
    if(node.use==='record-form'||node.use==='step-form'){
      if(record.value) Object.assign(record.value,value)
      else rows.value.push({...value})
      record.value=null
    }
    if(node.use==='import-data'&&value[0]){
      const parsed=Papa.parse(await value[0].text(),{header:true,skipEmptyLines:true})
      if(parsed.errors.length){message.value=parsed.errors[0].message;return}
      rows.value.push(...parsed.data)
    }
    if(node.use==='add-to-cart'){
      const found=cart.value.find(x=>x.id===value)
      if(found)found.quantity++
      else cart.value.push({id:value,quantity:1,name:node.name,price:node.price})
    }
    notify({type:'action',part:node.use,value})
  }
  function reorder(next){
    const current=new Set(visible.value)
    if(next.length!==current.size||new Set(next).size!==current.size||next.some(row=>!current.has(row)))return
    let i=0
    rows.value=rows.value.map(row=>current.has(row)?next[i++]:row)
    notify({type:"rows-change",rows:next})
  }
  return {propsFor,act,change,message,reorder}
}
`;
export function vueApplication(target,spec,catalog,result,full,data){
  if(spec.parts&&Object.keys(spec.parts).length)throw Error("Custom source needs a Vue implementation before export.");
  const nuxt=target==="nuxt", dir=nuxt?"app/":"src/";
  const original={...result.files,...result.once};
  const ids=new Set(full?Object.keys(catalog.items):[]);
  const shell=spec.kind==="site"?"site-shell":"app-shell";
  ids.add(shell);
  function collect(x){
    if(!x||typeof x!=="object")return;
    if(typeof x.use==="string"&&Object.hasOwn(catalog.items,x.use))ids.add(x.use);
    for(const v of Object.values(x))collect(v);
  }
  collect(spec.screens);
  for(const id of Object.keys(spec.components||{}))ids.add(id);
  const screens=Object.entries(spec.screens).map(([id,s])=>{
    if(!/^[a-zA-Z0-9_-]+$/.test(id)||!Object.hasOwn(catalog.items,s.structure))throw Error("Invalid Vue screen");
    ids.add(s.structure);
    return {id,title:s.title,file:dir+"screens/"+id+".vue"};
  });
  const {files,entries,dependencies}=vueBundle([...ids],dir);
  if (spec.kind === "site") {
    // Keep discovery assets generated from public screens only. Never copy public/data here.
    Object.assign(files,publicFiles(spec,catalog));
    files[dir+"paths.json"] = json(pathsOf(spec));
  }
  const extensions={
    chart:"column bar line area", form:"choice date long toggle radio search", input:"mask", message:"markdown",
    table:"sort filter paginate select drag virtualize export columns expand group summary resize pin stack",
    "app-shell":"command toast resize motion theme"
  };
  const items=[...ids].map(id=>({
    id,file:entries[id],export:vueName(id),
    features:(extensions[id]?.split(" ")||[]).map(feature=>({id:feature,file:entries[id]}))
  }));
  dependencies.papaparse="5.7.2";
  const devDependencies={"@tailwindcss/vite":"4.3.5",tailwindcss:"4.3.5"};
  if(nuxt)dependencies.nuxt="4.7.1";
  else Object.assign(devDependencies,{vite:"8.4.6","@vitejs/plugin-vue":"6.1.2"});
  const fonts=original["src/styles/fonts.css"]||"";
  for(const name of Object.keys(catalog.packages))if(name.startsWith("@fontsource-variable/")&&fonts.includes(name+"/"))dependencies[name]=catalog.packages[name].version;
  files["package.json"]=json({name:"nowhere-"+target,private:true,type:"module",scripts:nuxt?{dev:"nuxt dev",build:"nuxt build",preview:"nuxt preview",start:"node .output/server/index.mjs"}:{dev:"vite",build:"vite build",preview:"vite preview"},dependencies,devDependencies});
  files[dir+"theme.css"]=fonts+original["src/styles/theme.css"]+"\n"+original["src/styles/brand.css"];
  files[dir+"project.json"]=json(spec);
  files[dir+"NowhereNodes.vue"]=renderer;
  const sources=Object.entries(spec.data||{}).filter(([,d])=>d.file);
  const inputs={};
  for(const [key,d] of sources){
    const path="public/data/"+d.file;
    if(!Object.hasOwn(original,path))continue;
    inputs[key]=Object.hasOwn(data,d.file)?data[d.file]:original[path];
  }
  files[dir+"data.json"]=json(inputs);
  files[dir+"workspace.js"]=context.replace("import sources from './data.json'","import csv from './data.json'\nconst sources=Object.fromEntries(Object.entries(csv).map(([id,text])=>[id,Papa.parse(text,{header:true,skipEmptyLines:true,dynamicTyping:field=>project.data[id]?.fields[field]?.type==='number'}).data]))");
  files[dir+"registry.js"]=items.map(i=>'import '+i.export+' from "./'+i.file.slice(dir.length)+'"').join("\n")+"\nexport default {\n"+items.map(i=>'  '+JSON.stringify(i.id)+': '+i.export).join(",\n")+"\n}\n";
  for(const screen of screens){
    const definition=spec.screens[screen.id];
    const slots=Object.keys(definition.zones||{}).map((zone,i)=>{
      if(!/^[a-z-]+$/.test(zone))throw Error("Invalid screen zone");
      const child='<NowhereNodes :nodes="screen.zones[\''+zone+'\']"/>';
      return definition.structure==="page"?child:'<template #'+zone+'>'+child+'</template>';
    });
    files[screen.file]=`<script setup>
import {provide} from "vue"
import project from "../project.json"
import Layout from "../${entries[definition.structure].slice(dir.length)}"
import NowhereNodes from "../NowhereNodes.vue"
import {workspace} from "../workspace.js"
const emit=defineEmits(["action"])
const screen=project.screens[${JSON.stringify(screen.id)}]
const ctx=workspace(screen,event=>emit("action",event))
provide("nowhere",ctx)
</script>
<template>
  <Layout :config="screen">
    ${slots.join("\n    ")}
  </Layout>
  <p v-if="ctx.message.value" role="alert">{{ctx.message.value}}</p>
</template>
`;
  }
  const routes=screens.map((s,i)=>JSON.stringify(s.id)+':defineAsyncComponent(()=>import("./screens/'+s.id+'.vue"))').join(",\n");
  files[dir+(nuxt?"app.vue":"App.vue")]=`<script setup>
import {ref,computed, defineAsyncComponent, watchEffect} from "vue"
import project from "./project.json"
import Shell from "./${entries[shell].slice(dir.length)}"
import "./theme.css"
const emit=defineEmits(["action"])
const shellView=ref(null)
const routes={${routes}}
const first=Object.keys(routes)[0]
${spec.kind==="site"?'import paths from "./paths.json"':'const paths=Object.fromEntries(Object.keys(routes).map(id=>[id,id===first?"/":"/"+id]))'}
const path=${nuxt?'useRoute()':'computed(()=>window.location.pathname)'}
const current=computed(()=>${nuxt?"path.path":"path.value"})
const active=computed(()=>Object.keys(routes).find(id=>paths[id]===(current.value.replace(/[/]+$/,"")||"/")) ?? first)
const links=Object.entries(project.screens).filter(([,s])=>s.menu!==false).map(([id,s])=>({href:paths[id],text:s.menu||s.title}))
const title=computed(()=>project.screens[active.value].title+" · "+project.name)
${nuxt?'useHead({title,htmlAttrs:{lang:project.format?.locale||"en"}})':'watchEffect(()=>{document.title=title.value;document.documentElement.lang=project.format?.locale||"en"})'}
</script>
<template>
  <Shell ref="shellView" :config="{...project.site,name:project.name,items:links,current,features:project.features??project.components?.['app-shell'],locale:project.format?.locale,mode:project.theme?.mode}">
    <component :is="routes[active]" :key="active" @action="$event.message && shellView?.notify?.($event.message);emit('action',$event)"/>
  </Shell>
</template>
`;
  if(nuxt){
    files["nuxt.config.ts"]='import tailwindcss from "@tailwindcss/vite"\nexport default defineNuxtConfig({ssr:true,components:false,devtools:{enabled:false},telemetry:false,compatibilityDate:"2025-01-01",vite:{plugins:[tailwindcss()]}})\n';
  }else{
    files["vite.config.js"]='import vue from "@vitejs/plugin-vue"\nimport tailwindcss from "@tailwindcss/vite"\nexport default {plugins:[vue(),tailwindcss()]}\n';
    files["src/main.js"]='import {createApp} from "vue"\nimport App from "./App.vue"\ncreateApp(App).mount("#app")\n';
    files["index.html"]='<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><div id="app"></div><script type="module" src="/src/main.js"></script></body></html>';
  }
  if(spec.site?.discovery?.webmcp){
    if(nuxt) files["nuxt.config.ts"]=files["nuxt.config.ts"].replace("ssr:true",'ssr:true,app:{head:{script:[{src:"/agent-pages.js",defer:true}]}}');
    else files["index.html"]=files["index.html"].replace("<head>",'<head><script defer src="/agent-pages.js"></script>');
  }
  const manifest={target,runtime:nuxt?"Nuxt SSR with Vue single-file components":"Vue single-file components with Vite",full,items,screens,owned:[],warnings:[...result.warnings,"Preview adapter. Extensions are embedded in the SFCs. Verify behavior with your data. Connect action events to your own backend. Data included in the project is public."]};
  files["application.json"]=json(manifest);
  files[".gitignore"]="node_modules/\ndist/\n.output/\n.nuxt/\n";
  files["README.md"]=files["AGENTS.md"]="# "+manifest.runtime+"\n\nRun npm install and npm run dev. Run npm run build for release. See application.json for screen and component paths. Configure the host to serve app routes. Data is public, edits are in memory. Connect form, agent and checkout actions to your server. Never log credentials.\n";
  return {files,manifest};
}
