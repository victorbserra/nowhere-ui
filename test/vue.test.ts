import { expect, test } from "vitest";
import { parse, compileScript, compileTemplate } from "@vue/compiler-sfc";
import { kit, loadCatalog } from "../composer/catalog.mjs";
import { application } from "../composer/application.mjs";
import { platformBundle } from "../composer/platform.mjs";

const catalog = loadCatalog();
const ids = Object.keys(catalog.items);
test("Vue SFCs compile for browser and SSR, with the same sources in both exporters", () => {
  const bundle = platformBundle(catalog, "vue", ids);
  const nuxt = application("nuxt", kit("customers"), catalog, {full:true});
  expect(ids).toHaveLength(154);
  expect(new Set(Object.values(bundle.entries)).size).toBe(ids.length);
  for (const id of ids) {
    const features=nuxt.manifest.items.find(item=>item.id===id)?.features.map(f=>f.id);
    expect(features?.sort(),id).toEqual(Object.keys(catalog.items[id].features??{}).sort());
    const filename = bundle.entries[id];
    const file = bundle.files[filename];
    expect(nuxt.files["app/"+filename],id).toBe(file);
    expect(file).not.toMatch(/from ["']react/);
    const { descriptor, errors } = parse(file,{filename});
    expect(errors,id).toEqual([]);
    const script = compileScript(descriptor,{id});
    for (const ssr of [false,true]) {
      const result = compileTemplate({
        filename,id,ssr,ssrCssVars:[],source:descriptor.template!.content,
        compilerOptions:{bindingMetadata:script.bindings}
      });
      expect(result.errors,id).toEqual([]);
    }
  }
}, 60000);

test.each(["vue","nuxt"])("%s keeps project content out of templates",target=>{
  const spec=kit("customers");
  const unsafe="</script><script>alert(1)</script>";
  const {files}=application(target,{...spec,name:unsafe},catalog);
  expect(Object.keys(files).filter(k=>k.endsWith(".vue")).every(k=>!files[k].includes(unsafe))).toBe(true);
  expect(()=>platformBundle(catalog,target,["__proto__"])).toThrow();
});
