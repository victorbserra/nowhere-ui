import {attachCombo} from "./live-export.mjs";
import { nativeProject, mobileTargets } from "./mobile.mjs";
import { z } from "zod";
import { renderScreen, screenSpec, screenTargets } from "./screen.mjs";

const schema = z.strictObject({
  kind:z.literal("portable-app"), version:z.literal(1),
  name:z.string().trim().min(1).max(100),
  pages:z.array(z.strictObject({id:z.string().regex(/^[a-z][a-z0-9_-]{0,47}$/),screen:screenSpec})).min(1).max(24)
});
const json = value => JSON.stringify(value,null,2)+"\n";

export function portableApplication(target, input) {
  z.enum([...screenTargets,...mobileTargets]).parse(target);
  if(input?.combo!==undefined){
    const {combo,...plain}=input;
    return attachCombo(target,portableApplication(target,plain),combo,plain);
  }
  const spec=schema.parse(input);
  const {pages}=spec;
  if (new Set(pages.map(p=>p.id)).size!==pages.length) throw new Error("Use unique page IDs");
  if(mobileTargets.includes(target)){
    for(const {screen} of pages) renderScreen("html",screen);
    return nativeProject(target,spec);
  }
  const vue=target==="vue"||target==="nuxt";
  const mobile=target==="react-native";
  const html=target==="html";
  const files={"portable.json":json(spec),".gitignore":"node_modules/\ndist/\n.next/\n.nuxt/\n.output/\n.expo/\n"};
  const pkg={name:"portable-app",private:true,version:"1.0.0",type:"module",scripts:{},dependencies:{},devDependencies:{}};
  const imports=[],routes=[];
  const screens=pages.map(({id,screen},i)=>{
    const rendered=renderScreen(target,screen);
    const file=html ? (i===0?"index.html":"page-"+i+".html") : "screens/Page"+i+(vue?".vue":".tsx");
    const component="Page"+i;
    imports.push("import "+component+" from './"+file.replace(/\.tsx$/,"")+"';");
    routes.push(JSON.stringify(id)+":"+component);
    files[file]=rendered.code;
    return {id,title:screen.title,file};
  });
  const first=JSON.stringify(pages[0].id);
  const lookup="{"+routes.join(",")+"}";
  const routeMap=JSON.stringify(Object.fromEntries(screens.map(s=>[s.id,s.file])));
  const handler=`export function handleAction(id, values) {
  // Replace this callback with the app's validated business action.
  globalThis.dispatchEvent(new CustomEvent("portable-action", { detail: { id, values } }));
}
`;
  const names=imports.join("\n");
  if (html) {
    for(const {file} of screens) files[file]=files[file].replace("</body>",'<script type="module" src="./actions.js"></script></body>');
    files["actions.js"]=handler+`const pages = ${routeMap};
document.addEventListener("nowhere-action", ({detail:{id,values}}) => {
  if (Object.hasOwn(pages,id)) location.assign(pages[id]);
  else handleAction(id,values);
});
`;
    files["vite.config.js"]=`export default { base:"./", build:{rollupOptions:{input:${JSON.stringify(screens.map(s=>s.file))}}} };\n`;
  } else if (vue) {
    pkg.dependencies.vue="3.5.48";
    files["actions.js"]=handler;
    files["App.vue"]=`<script setup>
import { ref, onMounted, onUnmounted } from "vue";
import { handleAction } from "./actions.js";
${names}
const pages = ${lookup};
const current = ref(${first});
function sync() {
  const hash = location.hash.slice(1);
  current.value = Object.hasOwn(pages, hash) ? hash : ${first};
}
function select(id, values) {
  if (Object.hasOwn(pages,id)) location.hash = id;
  else handleAction(id,values);
}
onMounted(()=>{sync();window.addEventListener("hashchange",sync)});
onUnmounted(()=>window.removeEventListener("hashchange",sync));
</script>
<template><component :is="pages[current]" @action="select" /></template>
`;
    if(target==="nuxt"){
      pkg.dependencies.nuxt="4.7.1";
      files["nuxt.config.ts"]='export default defineNuxtConfig({compatibilityDate:"2025-01-01",devtools:{enabled:false}});\n';
      files["app/app.vue"]='<script setup>\nimport Root from "../App.vue";\n</script>\n<template><Root /></template>\n';
      pkg.scripts={dev:"nuxt dev",build:"nuxt build",start:"node .output/server/index.mjs"};
    } else {
      pkg.devDependencies["@vitejs/plugin-vue"]="6.1.2";
      files["vite.config.js"]='import vue from "@vitejs/plugin-vue";\nexport default {plugins:[vue()]};\n';
      files["main.js"]='import {createApp} from "vue";\nimport App from "./App.vue";\ncreateApp(App).mount("#root");\n';
    }
  } else {
    pkg.dependencies.react=mobile?"19.3.0":"19.3.1";
    pkg.devDependencies={"@types/react":"19.3.4",typescript:"7.1.2"};
    files["tsconfig.json"]=json({compilerOptions:{target:"ES2022",module:"ESNext",moduleResolution:"bundler",jsx:"react-jsx",strict:true,noEmit:true,skipLibCheck:true}});
    if (mobile) {
      Object.assign(pkg.dependencies,{expo:"58.1.5","react-native":"0.88.2","react-native-safe-area-context":"5.11.1"});
      pkg.main="index.js";
      pkg.scripts={dev:"expo start",start:"expo start",build:"expo export",typecheck:"tsc"};
      files["app.json"]=json({expo:{slug:"portable-app",name:spec.name,version:"1.0.0",platforms:["ios","android"]}});
      files["index.js"]='import {registerRootComponent} from "expo";\nimport App from "./App";\nregisterRootComponent(App);\n';
      files["actions.js"]='import { DeviceEventEmitter } from "react-native";\nexport function handleAction(id,values){ DeviceEventEmitter.emit("portable-action",{id,values}); }\n';
      files["App.jsx"]=`import { useState, useEffect } from "react";
import { BackHandler } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { handleAction } from "./actions";
${names}
const pages = ${lookup};
export default function App() {
  const [stack, setStack]=useState([${first}]);
  useEffect(()=>{
    const listener=BackHandler.addEventListener("hardwareBackPress",()=>{
      if(stack.length<2) return false;
      setStack(s=>s.slice(0,-1));
      return true;
    });
    return ()=>listener.remove();
  },[stack.length]);
  const Page=pages[stack[stack.length-1]];
  function select(id,values){
    if(Object.hasOwn(pages,id)) setStack(s=>s.includes(id)?s.slice(0,s.indexOf(id)+1):[...s,id]);
    else handleAction(id,values);
  }
  return <SafeAreaProvider><SafeAreaView style={{flex:1}}><Page onAction={select}/></SafeAreaView></SafeAreaProvider>;
}
`;
    } else {
      pkg.dependencies["react-dom"]="19.3.1";
      pkg.devDependencies["@types/react-dom"]="19.3.0";
      files["actions.js"]=handler;
      files["App.jsx"]=`"use client";
import { useEffect, useState } from "react";
import { handleAction } from "./actions.js";
${names}
const pages = ${lookup};
export default function App(){
  const [current,setCurrent]=useState(${first});
  useEffect(()=>{
    const sync=()=>{const hash=location.hash.slice(1);setCurrent(Object.hasOwn(pages,hash)?hash:${first})};
    sync();
    window.addEventListener("hashchange",sync);
    return ()=>window.removeEventListener("hashchange",sync);
  },[]);
  const Page=pages[current];
  function select(id,values){
    if(Object.hasOwn(pages,id)) location.hash=id;
    else handleAction(id,values);
  }
  return <Page onAction={select}/>;
}
`;
      if (target==="next") {
        pkg.dependencies.next="16.5.3";
        pkg.devDependencies["@types/node"]="24.10.1";
        pkg.scripts={dev:"next dev",build:"next build --webpack",start:"next start"};
        files["next.config.mjs"]='export default { experimental:{cpus:1} };\n';
        files["app/page.jsx"]='export {default} from "../App";\n';
        files["app/layout.jsx"]='export default function Layout({children}){return <html lang="'+pages[0].screen.language+'"><body>{children}</body></html>}\n';
      } else {
        pkg.devDependencies["@vitejs/plugin-react"]="6.4.0";
        files["vite.config.js"]='import react from "@vitejs/plugin-react";\nexport default {plugins:[react()]};\n';
        files["main.jsx"]='import {createRoot} from "react-dom/client";\nimport App from "./App";\ncreateRoot(document.getElementById("root")).render(<App/>);\n';
      }
    }
  }
  if (["react","vue","html"].includes(target)) {
    pkg.devDependencies.vite="8.4.6";
    pkg.scripts={dev:"vite",build:"vite build",preview:"vite preview"};
    if (!html) files["index.html"]='<!doctype html><html lang="'+pages[0].screen.language+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body><div id="root"></div><script type="module" src="./main.'+(vue?"js":"jsx")+'"></script></body></html>';
  }
  const manifest={target,runtime:"Portable screens for "+target,screens,items:[],full:false,owned:["actions.js"],warnings:[]};
  files["application.json"]=json(manifest);
  files["package.json"]=json(pkg);
  files["README.md"]=files["AGENTS.md"]="Run npm install and npm run dev. Use npm run build for distribution. See application.json for editable sources. Action IDs matching page IDs navigate. Connect remaining actions in actions.js. Validate inputs in the host. The app includes no backend.\n";
  return {manifest,files};
}
