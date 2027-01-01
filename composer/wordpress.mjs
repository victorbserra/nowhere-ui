export const layouts = ["magazine", "journal", "library"];
const words = {
  en: [
    "Magazine",
    "Journal",
    "Library",
    "How to read an index",
    "A guide to monthly data.",
    "A practical example",
    "Working with scenarios.",
    "New tools",
    "Updates from the team.",
    "Use Node 22 or later. Run npm run demo and open preview/index.html. Enable WPGraphQL on your existing WordPress. Copy .env.example to .env and set the GraphQL endpoint and the final public blog URL with a trailing slash. Optionally filter by category or language prefix. Run npm run sync in a fresh workspace and publish only dist at that URL. Rebuild on publication or on your existing schedule. Keep secrets out of the browser.",
  ],
  pt: [
    "Revista",
    "Diário",
    "Biblioteca",
    "Como ler um índice",
    "Um guia para dados mensais.",
    "Um exemplo prático",
    "Comparando cenários.",
    "Novas ferramentas",
    "Novidades da equipe.",
    "Use Node 22 ou mais recente. Rode npm run demo e abra preview/index.html. Ative o WPGraphQL no WordPress existente. Copie .env.example para .env e indique o endereço GraphQL e a URL pública final do blog, com barra no fim. Se quiser, filtre por categoria ou prefixo de idioma. Rode npm run sync em uma pasta de build limpa e publique somente dist nessa URL. Reconstrua ao publicar um post ou no agendamento existente. Mantenha credenciais fora do navegador.",
  ],
  es: [
    "Revista",
    "Diario",
    "Biblioteca",
    "Cómo leer un índice",
    "Una guía de datos mensuales.",
    "Un ejemplo práctico",
    "Comparar escenarios.",
    "Nuevas herramientas",
    "Novedades del equipo.",
    "Usa Node 22 o superior. Ejecuta npm run demo y abre preview/index.html. Activa WPGraphQL en tu WordPress. Copia .env.example a .env e indica el endpoint GraphQL y la URL pública del blog con barra final. Filtra por categoría o prefijo de idioma si lo necesitas. Ejecuta npm run sync en un directorio limpio y publica solo dist en esa URL. Repite al publicar o con tu programación actual. No expongas credenciales.",
  ],
  it: [
    "Rivista",
    "Diario",
    "Biblioteca",
    "Come leggere un indice",
    "Guida ai dati mensili.",
    "Un esempio pratico",
    "Confrontare gli scenari.",
    "Nuovi strumenti",
    "Novità dal team.",
    "Usa Node 22 o successivo. Esegui npm run demo e apri preview/index.html. Attiva WPGraphQL sul tuo WordPress. Copia .env.example in .env e indica endpoint GraphQL e URL pubblico del blog con barra finale. Puoi filtrare per categoria o prefisso di lingua. Esegui npm run sync in una cartella pulita e pubblica solo dist a questo indirizzo. Ripeti alla pubblicazione o secondo la pianificazione esistente. Non esporre credenziali.",
  ],
};
const css = `*{box-sizing:border-box}body{margin:0;background:Canvas;color:CanvasText;color-scheme:light dark;font:1.06rem/1.6 system-ui}main{max-width:70rem;padding:5vw;margin:auto}h1,h2{font-family:Georgia,serif;line-height:1.1;letter-spacing:-.03em}h1{font-size:clamp(2rem,6vw,4rem)}header{border-bottom:3px solid}a{color:inherit;text-underline-offset:5px}.entry{display:block;padding:2rem 0;text-decoration:none;border-bottom:1px solid}.entry:hover h2,.entry:focus-visible h2{text-decoration:underline}time{font: .9rem monospace}article,.journal main{max-width:44rem;margin:auto}article{padding-top:3rem}p{overflow-wrap:anywhere}.library section,.magazine section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(16rem,100%),1fr));gap:1.5rem}.magazine .entry:first-child{grid-column:1/-1;padding:2rem;background:color-mix(in srgb,CanvasText 6%,Canvas)}.magazine .entry:first-child h2{font-size:clamp(2rem,4vw,3.5rem)}.library .entry{padding:1rem;border:1px solid;border-radius:.8rem}.library section{margin-top:2rem}`;
export function blogTemplate(layout = "magazine", language = "en") {
  if (!layouts.includes(layout) || !Object.hasOwn(words, language))
    throw Error("Choose a supported layout and language");
  const w = words[language],
    title = w[layouts.indexOf(layout)];
  const posts = [0, 1, 2].map((i) => ({
    slug: "post-" + (i + 1),
    date: "2026-01-0" + (3 - i),
    title: w[3 + i * 2],
    excerpt: w[4 + i * 2],
  }));
  const files = {
    "README.md":
      "# WordPress headless · " +
      title +
      "\n\n" +
      w[9] +
      "\n\nWP_GRAPHQL_URL → https://cms.example.org/graphql\n\nBLOG_URL → https://example.org/blog/\n\nWP_CATEGORY → europe\n\nWP_LANGUAGE_PREFIX → lang- (lang-pt, lang-en, lang-it, lang-es)\n\nWP_DEFAULT_LANGUAGE → pt\n",
    ".env.example":
      "WP_GRAPHQL_URL=https://cms.example.org/graphql\nBLOG_URL=https://example.org/blog/\nWP_CATEGORY=\nWP_LANGUAGE_PREFIX=\nWP_DEFAULT_LANGUAGE=\n",
    ".gitignore": ".env\npreview/\ndist/\n",
    "theme.css": css,
    "package.json": JSON.stringify(
      {
        name: "headless-" + layout,
        private: true,
        type: "module",
        scripts: {
          demo: "node blog.mjs --demo",
          sync: "node --env-file=.env blog.mjs",
        },
      },
      null,
      2,
    ),
    "blog.json": JSON.stringify({ title, layout, language, posts }, null, 2),
    "blog.mjs": source,
  };
  return { title, posts, css, guide: w[9], files };
}
const source =
  'import {readFile,writeFile,mkdir} from "node:fs/promises";\nimport {dirname,join} from "node:path";\nimport {fileURLToPath} from "node:url";\n\nconst root=dirname(fileURLToPath(import.meta.url));\nconst cfg=JSON.parse(await readFile(join(root,"blog.json"),"utf8"));\nconst demo=process.argv.includes("--demo");\nconst env=process.env;\nconst slug=/^[a-z0-9]+(?:-[a-z0-9]+)*$/i;\nconst clean=x=>String(x??"").replace(/<script\\b[^>]*>[\\s\\S]*?<\\/script>/gi,"").replace(/<[^>]*>/g," ").replace(/&nbsp;/g," ").replace(/&amp;/g,"&").replace(/&#0*39;/g,"\'").replace(/&quot;/g,\'"\').trim();\nconst esc=x=>String(x).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll(\'"\',"&quot;");\nconst url=value=>{const u=new URL(value);if(u.protocol!=="https:"||u.username||u.password)throw Error("Use an HTTPS URL without credentials");return u};\nconst base=demo?null:url(env.BLOG_URL);\nif(base&&(!base.pathname.endsWith("/")||base.search||base.hash))throw Error("BLOG_URL must end with / and contain no query or fragment");\nconst query="query Blog($after:String){posts(first:25,after:$after,where:{status:PUBLISH,orderby:{field:DATE,order:DESC}}){nodes{slug title excerpt content date status categories(first:100){nodes{slug name}}}pageInfo{hasNextPage endCursor}}}";\nasync function collect(){\n const api=url(env.WP_GRAPHQL_URL),result=[],seen=new Set();\n let after=null;\n for(let n=0;n<40;n++){\n   const res=await fetch(api,{method:"POST",headers:{"Content-Type":"application/json"},redirect:"error",signal:AbortSignal.timeout(15000),body:JSON.stringify({query,variables:{after}})});\n   if(!res.ok)throw Error("WordPress HTTP "+res.status);\n   const json=await res.json(),page=json.data?.posts;\n   if(json.errors?.length||!page?.pageInfo||!Array.isArray(page.nodes))throw Error("Check WPGraphQL and public post access");\n   for(const post of page.nodes){\n     if(post.status?.toLowerCase()!=="publish")continue;\n     const cats=post.categories.nodes.map(c=>c.slug);\n     if(env.WP_LANGUAGE_PREFIX){\n       const langs=cats.filter(k=>k.startsWith(env.WP_LANGUAGE_PREFIX)).map(k=>k.slice(env.WP_LANGUAGE_PREFIX.length));\n       if(langs.length>1||(langs[0]||env.WP_DEFAULT_LANGUAGE)!==cfg.language)continue;\n     }\n     if(env.WP_CATEGORY&&!cats.includes(env.WP_CATEGORY))continue;\n     result.push(post);\n   }\n   if(page.pageInfo.hasNextPage===false)return result;\n   after=page.pageInfo.endCursor;\n   if(!after||seen.has(after))throw Error("Invalid pagination");\n   seen.add(after)\n }\n throw Error("More than 1000 posts. Split the feed before publishing.");\n}\nconst posts=demo?cfg.posts:await collect();\nif(!posts.length)throw Error("No published posts matched the filters.");\nconst ids=new Set();\nfor(const p of posts){\n if(!slug.test(p.slug)||ids.has(p.slug)||!clean(p.title))throw Error("Check post titles and unique ASCII slugs");\n ids.add(p.slug);\n}\nconst css=await readFile(join(root,"theme.css"),"utf8");\nfunction page(title,path,body){\n const seo=demo?\'<meta name="robots" content="noindex">\':\'<link rel="canonical" href="\'+esc(new URL(path,base).href)+\'">\';\n return \'<!doctype html><html lang="\'+esc(cfg.language)+\'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">\'+seo+\'<title>\'+esc(title)+\'</title><style>\'+css+\'</style></head><body class="\'+esc(cfg.layout)+\'"><main>\'+body+\'</main></body></html>\'\n}\nconst href=slug=>slug+"/"+(demo?"index.html":"");\nconst date=p=>esc((p.date||"").slice(0,10));\nconst out=join(root,demo?"preview":"dist");\nif(!demo)await mkdir(out);\nconst html={};\nconst list=posts.map(p=>{\n const title=esc(clean(p.title));\n const body=String(p.content||p.excerpt||"").split(/<\\/p>|\\n\\n/gi).map(clean).filter(Boolean).map(x=>"<p>"+esc(x)+"</p>").join("");\n html[p.slug+"/index.html"]=page(clean(p.title),p.slug+"/",\'<a href="../\'+(demo?"index.html":"")+\'">← \'+esc(cfg.title)+\'</a><article><time>\'+date(p)+\'</time><h1>\'+title+\'</h1>\'+body+\'</article>\');\n return \'<a class="entry" href="\'+href(p.slug)+\'"><time>\'+date(p)+\'</time><h2>\'+title+\'</h2><p>\'+esc(clean(p.excerpt))+\'</p></a>\'\n}).join("");\nhtml["index.html"]=page(cfg.title,"",\'<header><h1>\'+esc(cfg.title)+\'</h1></header><section>\'+list+\'</section>\');\nif(!demo)html["sitemap.xml"]=\'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\'+["",...posts.map(p=>p.slug+"/")].map(path=>"<url><loc>"+esc(new URL(path,base).href)+"</loc></url>").join("")+"</urlset>";\nfor(const [file,data] of Object.entries(html)){\n const destination=join(out,file);\n await mkdir(dirname(destination),{recursive:true});\n await writeFile(destination,data);\n}\nconsole.log(posts.length+" posts · "+out);\n';
