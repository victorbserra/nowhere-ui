// Public discovery data only. No network calls or credentials are needed at generation time.
export const routes = {
  oauth: ".well-known/oauth-authorization-server",
  resource: ".well-known/oauth-protected-resource",
  a2a: ".well-known/agent-card.json",
  skills: ".well-known/agent-skills/index.json",
  mcp: ".well-known/mcp.json"
};
export const options = {
  api: { type:"string", format:"uri" }, openapi: {type:"string",format:"uri"},
  auth: { type:"string", format:"uri" },
  training:{enum:["allow","deny"]}, webmcp:{type:"boolean"},
  ...Object.fromEntries(Object.keys(routes).map(id=>[id,{type:"object"}]))
};
function https(value) {
  if(typeof value!=="string" || !/^https:\/\/[^\s<>"'?#\\]+$/.test(value) || !URL.canParse(value))return false;
  const url=new URL(value);
  return !url.username && !url.password && !url.search && !url.hash;
}
const list=(a)=>Array.isArray(a)&&a.length>0;
const checks={
  oauth:v=>https(v.issuer)&&https(v.authorization_endpoint)&&https(v.token_endpoint)&&list(v.response_types_supported),
  resource:v=>https(v.resource)&&list(v.authorization_servers)&&v.authorization_servers.every(https),
  a2a:v=>v.name&&v.description&&v.version&&list(v.skills)&&(https(v.url)||Array.isArray(v.supportedInterfaces)&&v.supportedInterfaces.some(x=>https(x?.url))),
  skills:v=>list(v.skills)&&v.skills.every(x=>x?.name&&x.description&&x.type==="skill-md"&&https(x.url)&&/^sha256:[a-f0-9]{64}$/.test(x.digest)),
  mcp:v=>v.name&&v.version&&list(v.remotes)&&v.remotes.every(x=>https(x?.url)&&["streamable-http","sse"].includes(x.type))
};
function unsafe(value, depth=0) {
  if(depth>12)return true;
  if(typeof value==="string")return /(?:bearer\s+\S+|-----BEGIN .*PRIVATE KEY|sk-[\w-]{12,}|[?&](?:key|token|signature|api_key)=|https?:\/\/[^/ ]+@)/i.test(value) ||
    (/^[a-z]+:\/\//i.test(value) && !https(value));
  if(!value||typeof value!=="object")return false;
  return Object.entries(value).some(([key,x])=>/^(?:__proto__|prototype|constructor|authorization|cookie|client[_-]?secret|private[_-]?key|password|api[_-]?key|(?:access|refresh|id)[_-]?token|headers)$/i.test(key)||unsafe(x,depth+1));
}
export function discoveryProblems(config) {
  if(!config||Array.isArray(config)||typeof config!=="object")return ["discovery"];
  const errors=[];
  for(const [key,v] of Object.entries(config)){
    if(!Object.hasOwn(options,key) || JSON.stringify(v)?.length>32768 || unsafe(v))errors.push(key);
    else if(Object.hasOwn(routes,key)){
      if(!v||Array.isArray(v)||typeof v!=="object"||!checks[key](v))errors.push(key);
    }else if(key==="training"?!["allow","deny"].includes(v):key==="webmcp"?typeof v!=="boolean":!https(v))errors.push(key);
  }
  if(!!config.api!==!!config.openapi)errors.push(config.api?"openapi":"api");
  return errors;
}
export function discoveryFiles(config,files,pages) {
  if(!config)return;
  if(discoveryProblems(config).length)throw Error("Invalid public discovery settings");
  const json=value=>JSON.stringify(value,null,2)+"\n";
  const publicPaths=pages.map(({path})=>[path,path==="/"?"/index.md":path+".md"]);
  files["agent-edge.mjs"]="// Optional Cloudflare Pages middleware. Copy to functions/_middleware.js for a static site\n// or compose with your existing middleware after access checks. Do not replace a framework worker.\nexport async function onRequest({request,env,next}){\n  const url=new URL(request.url);\n  const pages=new Map(PUBLIC_PAGES);\n  const file=pages.get(url.pathname);\n  if(!file||request.method!==\"GET\"||request.headers.has(\"Authorization\")||request.headers.has(\"Cookie\")||url.search)return next();\n  const accept=(request.headers.get(\"Accept\")||\"\").toLowerCase();\n  const wantsMarkdown=accept.split(\",\").some(entry=>{\n    const [type,...params]=entry.trim().split(\";\");\n    return type.trim()===\"text/markdown\" && !params.some(param=>/^q\\s*=/.test(param.trim()) && !(Number(param.split(\"=\")[1])>0));\n  });\n  const response=wantsMarkdown ? await env.ASSETS.fetch(new URL(file,url).href) : await next();\n  if(wantsMarkdown && (!response.ok||response.headers.get(\"Content-Type\")?.includes(\"text/html\")))return next();\n  const headers=new Headers(response.headers);\n  headers.append(\"Vary\",\"Accept, Cookie, Authorization\");\n  if(wantsMarkdown)headers.set(\"Content-Type\",\"text/markdown; charset=utf-8\");\n  return new Response(response.body,{status:response.status,headers});\n}\n".replace("PUBLIC_PAGES",()=>JSON.stringify(publicPaths));
  const headers=[];
  for(const [key,route] of Object.entries(routes))if(config[key]){
    files["public/"+route]=json(config[key]);
    headers.push("/"+route+"\n  Content-Type: application/json");
  }
  if(config.training){
    const deny=config.training==="deny";
    files["public/robots.txt"]=files["public/robots.txt"].replace("Allow: /","Allow: /\nContent-Signal: ai-train="+(deny?"no":"yes"))+
      ["GPTBot","ClaudeBot"].map(name=>"\nUser-agent: "+name+"\n"+(deny?"Disallow":"Allow")+": /\n").join("");
  }
  const links=[];
  if(config.api){
    files["public/.well-known/api-catalog"]=json({linkset:[{anchor:config.api,"service-desc":[{href:config.openapi,type:"application/vnd.oai.openapi+json"}]}]});
    headers.push("/.well-known/api-catalog\n  Content-Type: application/linkset+json");
    links.push('</.well-known/api-catalog>; rel="api-catalog"');
  }
  if(config.auth){
    files["public/auth.md"]="# Authentication\n\n[Sign-in instructions]("+config.auth+")\n";
    files["public/.well-known/auth.md"]=files["public/auth.md"];
  }
  if(files["public/sitemap.xml"])links.push('</sitemap.xml>; rel="sitemap"');
  if(links.length)headers.push("/*\n  Link: "+links.join(", "));
  if(headers.length)files["public/_headers"]=headers.join("\n\n")+"\n";
  if(config.webmcp)files["public/agent-pages.js"]='if (typeof navigator.modelContext?.registerTool === "function") navigator.modelContext.registerTool({name:"list_public_pages",description:"List public pages on this site",inputSchema:{type:"object",properties:{},additionalProperties:false},execute:async()=>({content:[{type:"text",text:'+JSON.stringify(JSON.stringify(pages))+'}]})});\n';
}
