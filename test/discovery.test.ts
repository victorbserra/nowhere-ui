import { expect, test } from "vitest";
import { application } from "../composer/application.mjs";
import { kit, loadCatalog } from "../composer/catalog.mjs";
import { docs, SMALLEST } from "../composer/docs.mjs";
import { VERSION } from "../composer/compose.mjs";

const catalog = loadCatalog();
test.each(["react","next","vue","nuxt"])("%s exports public discovery files only",target=>{
  const spec=structuredClone(SMALLEST);
  spec.site.url="https://example.org";
  spec.screens.help={...structuredClone(spec.screens.home),title:"Help",path:"/support"};
  spec.screens.help.zones.content[0].title="Help";
  const {files}=application(target,spec,catalog);
  expect(files["public/robots.txt"]).toContain("https://example.org/sitemap.xml");
  expect(files["public/sitemap.xml"]).toContain("https://example.org/support");
  expect(files["public/llms.txt"]).toContain("https://example.org/support.md");
  expect(files["public/support.md"]).toContain("Help");
  expect(files["AGENT-READINESS.md"]).toContain("Markdown negotiation");
  expect(files["public/AGENT-READINESS.md"]).toBeUndefined();
  expect(files["public/index.md"]).toBeTruthy();
  if(target==="vue" || target==="nuxt"){
    const dir=target==="vue"?"src/":"app/";
    expect(JSON.parse(files[dir+"paths.json"]).help).toBe("/support");
  }
  const privateFiles=application(target,kit("customers"),catalog).files;
  expect(privateFiles["public/llms.txt"]).toBeUndefined();
  expect(privateFiles["public/sitemap.xml"]).toBeUndefined();
});
test("agent guide uses package metadata",()=>{
  const guide=docs("")["llms.txt"];
  expect(guide).toContain("Version "+VERSION+".");
  expect(guide).not.toContain("not on npm yet");
});
test.each(["react","next","vue","nuxt"])("%s generates configured discovery routes",target=>{
 const spec={...SMALLEST,site:{url:"https://example.org",discovery:{
   api:"https://api.example.org",openapi:"https://api.example.org/openapi.json",
   auth:"https://example.org/login",training:"deny",webmcp:true,
   resource:{resource:"https://api.example.org",authorization_servers:["https://auth.example.org"]},
   oauth:{issuer:"https://auth.example.org",authorization_endpoint:"https://auth.example.org/authorize",token_endpoint:"https://auth.example.org/token",response_types_supported:["code"]},
   mcp:{name:"sample",version:"1",remotes:[{type:"streamable-http",url:"https://api.example.org/mcp"}]},
   skills:{skills:[{name:"sample",description:"Sample",type:"skill-md",url:"https://example.org/sample/SKILL.md",digest:"sha256:"+"a".repeat(64)}]},
   a2a:{name:"sample",version:"1",description:"Sample",url:"https://api.example.org/a2a",skills:[{id:"sample"}]}
 }}};
 const {files}=application(target,spec,catalog);
 for(const key of ["api-catalog","mcp.json","agent-card.json","agent-skills/index.json","oauth-authorization-server","oauth-protected-resource"])
   expect(JSON.parse(files["public/.well-known/"+key])).toBeTruthy();
 expect(files["agent-edge.mjs"]).toContain("/index.md");
 expect(files["public/_headers"]).toContain("api-catalog");
 expect(files["public/auth.md"]).toContain("https://example.org/login");
 expect(files["public/robots.txt"]).toContain("ai-train=no");
 expect(files["public/agent-pages.js"]).toContain("list_public_pages");
 expect(files[({vue:"index.html",react:"index.html",nuxt:"nuxt.config.ts",next:"app/layout.jsx"})[target]!]).toContain("agent-pages.js");
});
test("rejects credentials, invalid metadata and unsupported configuration",()=>{
 for(const discovery of [{api:"https://example.org"},{auth:"https://user:pass@example.org"},{auth:"javascript:alert(1)"},{training:"sometimes"},{mcp:{name:"test",version:"1",remotes:[{type:"sse",url:"https://example.org",headers:{Authorization:"test"}}]}},{oauth:{client_secret:"example"}}]){
   expect(()=>application("vue",{...SMALLEST,site:{discovery}},catalog)).toThrow();
 }
});
test("Markdown middleware serves only selected public paths", async()=>{
 const spec={...SMALLEST,site:{discovery:{training:"deny"}}};
 const {files}=application("vue",spec,catalog);
 const edge=await import(/* @vite-ignore */ "data:text/javascript;base64,"+btoa(files["agent-edge.mjs"]));
 const request=(path:string,accept:string,extra={})=>edge.onRequest({
   request:new Request("https://example.org"+path,{headers:{accept,...extra}}),
   env:{ASSETS:{fetch:(href:string)=>new Response(new URL(href).pathname)}},
   next:()=>new Response("pass")
 });
 expect(await (await request("/","text/markdown")).text()).toBe("/index.md");
 expect(await (await request("/","text/markdown;q=0")).text()).toBe("pass");
 expect(await (await request("/","text/markdown",{Cookie:"private=1"})).text()).toBe("pass");
 expect(await (await request("/private","text/markdown")).text()).toBe("pass");
 expect(await (await request("/","text/html")).text()).toBe("pass");
});
