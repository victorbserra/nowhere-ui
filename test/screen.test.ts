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
test("the CLI emits the same editable screen for all targets", () => {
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
