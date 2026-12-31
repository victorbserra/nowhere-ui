import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { afterAll, expect, test } from "vitest";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { parse, compileScript, compileTemplate } from "@vue/compiler-sfc";

const root = mkdtempSync(join(tmpdir(), "ui-platforms-"));
const cli = fileURLToPath(new URL("../composer/cli.mjs", import.meta.url));
afterAll(() => rmSync(root, { recursive: true, force: true }));

test.each(["vue", "nuxt", "react-native"])("%s plans, audits and preserves edits", target => {
  const cwd = join(root, target);
  const prefix = target === "nuxt" ? "app/" : "src/";
  const native = target === "react-native";
  mkdirSync(join(cwd, prefix), { recursive: true });
  const write = (file: string, body: string) => writeFileSync(join(cwd, file), body);
  const run = (...args: string[]) => JSON.parse(execFileSync(process.execPath, [cli, ...args, "--json"],
    { cwd, encoding: "utf8", stdio: "pipe" }));
  const parts = ["button", "disclosure"];
  write("package.json", JSON.stringify({dependencies: native ? {react:"19", "react-native":"0.82", expo:"54"} : {[target]:"^3.5.0"}}));
  write("tsconfig.json", "{}");
  const plan = run(target, "plan", ...parts);
  expect(plan.prefix).toBe(prefix);
  expect(plan.expo).toBe(native);
  expect(plan.add).toHaveLength(2);
  expect(run(target, "apply", ...parts).written).toEqual(plan.add);
  expect(run(target, "apply", ...parts).unchanged).toEqual(plan.add);
  if (!native) for (const filename of plan.add) {
    const {descriptor, errors} = parse(readFileSync(join(cwd, filename), "utf8"), {filename});
    expect(errors).toEqual([]);
    compileScript(descriptor, {id:"test"});
    expect(compileTemplate({filename, id:"test", source:descriptor.template!.content, ssr:true, ssrCssVars:[]}).errors).toEqual([]);
  }
  write(native ? "App.tsx" : "App.vue", native ?
    'import { Pressable as Tap, FlatList } from "react-native"; const demo = <><Tap/><Tap onPress={()=>{}}/><FlatList keyExtractor={(item,i)=>String(i)}/></>' :
    '<template><main><button/><NuxtImg v-for="item in items" :src="item.src" /></main></template>');
  const audit = run("audit");
  expect(audit.scanned).toBe(3);
  expect(audit.counts).toMatchObject(native ? {"native-role":1,"native-name":1,"native-list-index":1} :
    {"vue-key":1,"image-alt":1,"image-space":1,"button-name":1});
  write(plan.add[0], "edited");
  expect(() => run(target, "apply", ...parts)).toThrow();
  expect(readFileSync(join(cwd, plan.add[0]), "utf8")).toBe("edited");
}, 60000);
