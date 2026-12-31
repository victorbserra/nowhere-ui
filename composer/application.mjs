import { portableApplication } from "./portable-app.mjs";
import { compose } from "./compose.mjs";
import { screenTargets } from "./screen.mjs";

import { mobileTargets } from "./mobile.mjs";
export const appTargets = [...screenTargets,...mobileTargets];
const json = value => JSON.stringify(value,null,2)+"\n";
const desc = {
  react: "React application with Vite",
  html: "Static HTML distribution with React and JavaScript assets",
  next: "Next.js App Router with a React client application",
  vue: "Vue 3 application with a React catalog mounted on the client",
  nuxt: "Nuxt application with a prebuilt React client",
  "react-native": "Expo WebView with a separately hosted React application"
};

function addHost(files, target, spec) {
  // Keep icon barrels out of the compiler graph, including in small starter apps.
  for(const path of Object.keys(files)) {
    if(!/^src\/.*\.tsx?$/.test(path)) continue;
    files[path]=files[path].replace(/^(import|export) \{([^{}]+)\} from "@phosphor-icons\/react";/gm,(all,kind,list)=>{
      const names=list.split(",").map(s=>s.trim()).filter(Boolean);
      if(!names.every(n=>/^[A-Z][A-Za-z0-9]*$/.test(n)&&n!=="Icon")) return all;
      return names.map(n=>kind+' { '+n+' } from "@phosphor-icons/react/dist/csr/'+n.replace(/Icon$/,"")+'";').join("\n");
    });
  }
  const pkg = JSON.parse(files["package.json"]);
  files["vite.config.ts"] = files["vite.config.ts"].replace("resolve: { alias:",'resolve: { dedupe: ["react","react-dom"], alias:');
  const dev = pkg.devDependencies;
  const deps = pkg.dependencies;
  const site = spec.kind === "site";
  const title = JSON.stringify(spec.name).replaceAll("<","\\u003c");
  const lang = JSON.stringify(spec.format?.locale ?? "en-US");
  const original = {...pkg.scripts};
  if (target === "vue") {
    deps.vue = "3.5.48";
    dev["@vitejs/plugin-vue"] = "6.1.2";
    files["vite.config.ts"] = 'import vue from "@vitejs/plugin-vue";\n'+files["vite.config.ts"].replace("plugins: [react()", "plugins: [vue(), react()");
    files["index.html"] = files["index.html"].replace('id="root"', 'id="host"').replace('/src/main.tsx','/src/host.js');
    files["src/host.js"] = 'import { createApp } from "vue";\nimport Host from "./Host.vue";\ncreateApp(Host).mount("#host");\n';
    files["src/Host.vue"] = `<script setup>
import { onMounted } from "vue";
onMounted(() => import("./main.tsx"));
</script>
<template><div id="root"></div></template>
`;
    if (site) pkg.scripts.build = "tsc && vite build";
  }
  if (target === "nuxt" || target === "next") {
    const prepare = "vite build --base /_ui/ --outDir .client && node scripts/client-assets.mjs";
    files["scripts/client-assets.mjs"] = `import {readFileSync,cpSync,mkdirSync,writeFileSync} from "node:fs";
const html = readFileSync(".client/index.html","utf8");
const script = html.match(/src="(\\/_ui\\/assets\\/[^"]+\\.js)"/)?.[1];
if(!script) throw new Error("Missing compiled catalog entry");
const css = Array.from(html.matchAll(/href="(\\/_ui\\/assets\\/[^"]+\\.css)"/g),m=>m[1]);
mkdirSync("public/_ui",{recursive:true});
cpSync(".client/assets","public/_ui/assets",{recursive:true});
writeFileSync("app/assets.json",JSON.stringify({script,css}));
`;
    if (target==="next") {
      deps.next="16.5.3";
      dev["@types/node"]="24.10.1";
      pkg.scripts={dev:prepare+" && next dev",build:"tsc && "+prepare+" && next build --webpack",start:"next start",preview:"next start","build:static":original.build};
      files["next.config.mjs"]='export default { outputFileTracingRoot: process.cwd(), experimental: { cpus: 1 } };\n';
      files["app/layout.jsx"]=`import assets from "./assets.json";
export const metadata = {title:${title}};
export default function Layout({children}){
  return <html lang={${lang}}><head>{assets.css.map(href=><link key={href} rel="stylesheet" href={href}/>)}</head><body>{children}</body></html>;
}
`;
      files["app/[[...path]]/page.jsx"]=`import Script from "next/script";
import assets from "../assets.json";
export default function Page(){
  return <><div id="root"/><Script src={assets.script} type="module"/></>;
}
`;
      files[".gitignore"]+="\n.next/\n";
    } else {
    deps.nuxt = "4.7.1";
    deps.vue = "3.5.48";
    pkg.scripts = {dev:prepare+" && nuxt dev",build:"tsc && "+prepare+" && nuxt build",preview:"nuxt preview",start:"node .output/server/index.mjs","build:static":original.build};
    files["nuxt.config.ts"] = 'export default defineNuxtConfig({ devtools:{enabled:false}, telemetry:false, compatibilityDate:"2025-01-01" });\n';
    files["app/app.vue"] = `<script setup>
import assets from "./assets.json";
useHead({ title:${title}, htmlAttrs:{lang:${lang}}, link:assets.css.map(href=>({rel:"stylesheet",href})) });
onMounted(()=>{
  const script = document.createElement("script");
  script.type = "module";
  script.src = assets.script;
  document.head.appendChild(script);
});
</script>
<template><div id="root"></div></template>
`;
    }
    files[".gitignore"] += "\n.client/\npublic/_ui/\n.nuxt/\n.output/\napp/assets.json\n";
    files["vite.config.ts"] = files["vite.config.ts"].replace("export default defineConfig({","export default defineConfig({\n  publicDir: false,");
  }
  if (target === "react-native") {
    files["mobile/package.json"] = json({name:"nowhere-mobile",version:"1.0.0",private:true,main:"index.js",
      scripts:{start:"expo start",android:"expo start --android",ios:"expo start --ios"},
      dependencies:{expo:"58.1.5",react:"19.3.0","react-native":"0.88.2","react-native-webview":"14.0.1","react-native-safe-area-context":"5.11.1"}});
    files["mobile/app.json"] = json({expo:{name:spec.name,slug:"nowhere-mobile",version:"1.0.0"}});
    files["mobile/index.js"] = `import { registerRootComponent } from "expo";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { Text } from "react-native";
import { WebView } from "react-native-webview";
const uri = process.env.EXPO_PUBLIC_APP_URL;
function App(){
  let origin;
  try { const url = new URL(uri); if(url.protocol==="https:" && !url.username && !url.password) origin=url.origin; } catch {}
  return <SafeAreaProvider><SafeAreaView style={{flex:1}}>
    {origin ? <WebView source={{uri}} allowFileAccess={false} mixedContentMode="never"
      onShouldStartLoadWithRequest={({url})=>{try{return new URL(url).origin===origin}catch{return false}}}/>
      : <Text>Set EXPO_PUBLIC_APP_URL to your HTTPS application URL and restart Expo.</Text>}
  </SafeAreaView></SafeAreaProvider>;
}
registerRootComponent(App);
`;
    files[".gitignore"] += "\nmobile/node_modules/\nmobile/.expo/\nmobile/.env*\n";
  }
  files["package.json"] = json(pkg);
}

export function application(target, spec, catalog, {full=false, samples=false, data={}, own={}}={}) {
  if (!appTargets.includes(target)) throw new Error("Choose a supported application target");
  if (spec?.version===1 && spec?.blocks) spec={kind:"portable-app",version:1,name:String(spec.title || "App").slice(0,100),pages:[{id:"home",screen:spec}]};
  if (spec?.kind === "portable-app") {
    if(full) throw new Error("Portable apps use framework screens. Choose a catalog project to include all React sources.");
    return portableApplication(target,spec);
  }
  if (mobileTargets.includes(target)) throw new Error("Use a portable-app or screen JSON with --spec for native Android and iOS.");
  if (!spec?.screens || !Object.keys(spec.screens).length || spec.kind === "components") throw new Error("Choose an app or site with at least one screen");
  const result = compose(spec,catalog,{samples,own,full});
  const files = {...result.files,...result.once};
  for (const [key,value] of Object.entries(data)) {
    const path = "public/data/"+key;
    if (Object.hasOwn(files,path)) files[path]=value;
  }
  addHost(files,target,spec);
  const items = Object.values(catalog.items).filter(item=>files["src/"+item.file]).map(item=>({
    id:item.id, file:"src/"+item.file, export:item.export,
    features:Object.entries(item.features??{}).filter(([,v])=>files["src/"+v.file]).map(([id,v])=>({id,file:"src/"+v.file}))
  }));
  const screens = Object.entries(spec.screens).map(([id,s])=>({id,title:s.title,file:"src/screens/"+id+".tsx"}));
  const manifest = {target,runtime:desc[target],full,items,screens,owned:Object.keys(result.once),warnings:result.warnings};
  files["application.json"]=json(manifest);
  const guide = "# "+desc[target]+"\n\nRun npm ci if a lockfile exists, otherwise npm install. Run npm run dev for development and npm run build for the production build.\n\n"+
    (target==="react-native" ? "Publish the web build from dist/ to your own HTTPS origin. In mobile/ install dependencies, set EXPO_PUBLIC_APP_URL to that origin and run npm start. The device needs network access.\n\n":"")+
    (["next","nuxt"].includes(target) ? "The client bundle is prepared on startup. Restart dev after changing React files.\n\n":"")+
    "Use application.json to find screens and component sources. React owns the catalog. Edit the exported files directly. Regenerate into a new directory and review the diff to preserve edits. For crawlers use the static HTML site export. Backend handlers, accounts, provider credentials and payments belong in your application.\n\n";
  files["README.md"] = guide + files["README.md"];
  files["AGENTS.md"] = guide + files["AGENTS.md"];
  return {manifest,files};
}
