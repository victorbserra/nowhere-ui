import { expect, test } from "vitest";
import { parse, compileScript } from "@vue/compiler-sfc";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parse as parseTSX } from "@babel/parser";
import { renderScreen, screenTargets } from "../composer/screen.mjs";

const sample = {"version":1,"title":"Contact","language":"en","accent":"#154b80","blocks":[{"type":"text","text":"How can we help?"},{"type":"input","label":"Name","id":"name"},{"type":"disclosure","label":"Details","text":"Your app handles this request."},{"type":"button","label":"Continue","id":"continue"}]};
const dashboard = {"version":1,"title":"Contact","language":"en","accent":"#154b80","blocks":[{"type":"menu","label":"Menu","items":[{"id":"overview","label":"Overview"},{"id":"orders","label":"Orders"}]},{"type":"bar-chart","label":"Orders by day","items":[{"label":"Mon","value":12},{"label":"Tue","value":18},{"label":"Wed","value":9}]},{"type":"table","label":"Daily report","columns":["Day","Orders"],"rows":[["Mon",12],["Tue",18],["Wed",9]]},{"type":"input","label":"Name","id":"name"},{"type":"disclosure","label":"Details","text":"Your app handles this request."},{"type":"button","label":"Continue","id":"continue"}],"layout":"grid"};
const controls = {...sample,blocks:[
  {type:"heading",text:"Preferences"},{type:"divider"},{type:"progress",label:"Order",value:50},
  {type:"switch",id:"updates",label:"Alerts"},{type:"textarea",id:"notes",label:"Notes"},
  {type:"button",id:"save",label:"Save"}
]};
test("checks ranges and action IDs on portable controls",()=>{
  for(const value of [-1,0.5,101]) expect(()=>renderScreen("html",{...sample,blocks:[{type:"progress",label:"Order",value}]})).toThrow();
  expect(()=>renderScreen("react",{...controls,blocks:[...controls.blocks,{type:"input",id:"updates",label:"Updates"}]})).toThrow(/unique/);
});
test.each([sample,dashboard,controls])("the CLI emits the same editable screen for all targets %#", (sample) => {
  const dir = mkdtempSync(join(tmpdir(), "screen-"));
  try {
    const cli = fileURLToPath(new URL("../composer/cli.mjs", import.meta.url));
    writeFileSync(join(dir,"screen.json"),JSON.stringify(sample));
    for (const target of screenTargets) {
      const {code,filename} = renderScreen(target,sample);
      expect(execFileSync(process.execPath,[cli,"screen",target,"screen.json"],{cwd:dir,encoding:"utf8"})).toBe(code);
      expect(code).toContain("Contact");
      if (filename.endsWith("tsx")) {
        parseTSX(code, {sourceType:"module",plugins:["typescript","jsx"]});
      } else if (filename.endsWith("vue")) {
        const {descriptor,errors} = parse(code,{filename});
        expect(errors).toEqual([]);
        compileScript(descriptor,{id:"test",inlineTemplate:true});
      }
    }
  } finally { rmSync(dir,{recursive:true,force:true}); }
},60000);

test("rejects ambiguous actions and escapes markup in a read-only article",()=>{
  expect(()=>renderScreen("vue",{...sample,blocks:[sample.blocks[1],sample.blocks[1]]})).toThrow(/unique/);
  expect(()=>renderScreen("html",{...sample,accent:"red"})).toThrow();
  for(const target of screenTargets) {
    const {code} = renderScreen(target,{...sample,title:"</title><script>bad()",blocks:[{type:"text",text:"</script><img src=x>"}]});
    expect(code).not.toContain("<script>bad()");
    expect(code).not.toContain("<img src=x>");
  }
});
test("dashboard shape and safe labels",()=>{
  const [menu,chart,table] = dashboard.blocks;
  expect(()=>renderScreen("react",{...dashboard,blocks:[menu,menu]})).toThrow(/unique/);
  expect(()=>renderScreen("html",{...dashboard,blocks:[{...table,rows:[["A"]]}]})).toThrow(/cell/);
  expect(()=>renderScreen("nuxt",{...dashboard,blocks:[{...chart,items:[{label:"a",value:-1}]}]})).toThrow();
  const spec = {...dashboard,blocks:[{...menu,label:'"<test>'},{...chart,items:[{label:"<test>",value:0}]},{...table,rows:[["<test>",0]]}]};
  for (const t of screenTargets) {
    const {code} = renderScreen(t,spec);
    expect(code).not.toMatch(/<test>|NaN%|Infinity%/);
    expect(code).toContain("0%");
  }
  const {code} = renderScreen("html",spec);
  expect(code).toContain('aria-label="&quot;&lt;test&gt;"');
  expect(code).toContain('<td>&lt;test&gt;</td>');
  expect(code).toContain('<th scope="col">Day</th>');
});

import mobileOrders from "../examples/orders.json";
import inventory from "../catalog/items.json";
test("portable examples cover 34 block types and 32 matching catalog ids",()=>{
  const types=new Set(mobileOrders.pages.flatMap(p=>p.screen.blocks.map(b=>b.type)));
  expect(types.size).toBe(34);
  const ids=Object.values(inventory).flatMap(group=>Object.keys(group));
  expect([...types].filter(type=>!ids.includes(type)).sort()).toEqual(["bar-chart","disclosure"]);
  for(const {screen} of mobileOrders.pages)for(const target of screenTargets){
    const {code}=renderScreen(target,screen);
    if(target==="vue"||target==="nuxt")compileScript(parse(code).descriptor,{id:"orders"});
    else if(target!=="html")parseTSX(code,{sourceType:"module",plugins:["typescript","jsx"]});
  }
});
