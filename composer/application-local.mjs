import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve, dirname, relative, isAbsolute } from "node:path";
import { application } from "./application.mjs";

// Generate in memory before creating a fresh directory. No update or deletion mode.
export function writeApplication(folder, target, spec, catalog, options={}) {
  const base = resolve(folder);
  if (existsSync(base)) throw new Error("Choose a new directory for the application");
  const {files,manifest}=application(target,spec,catalog,options);
  const entries=Object.entries(files);
  for (const [name] of entries) {
    const path=relative(base,resolve(base,name));
    if (!path || isAbsolute(path) || path.startsWith("..") || /[:\\]/.test(name) || name.split("/").some(s=>!s || s==="." || s==="..")) throw new Error("Invalid project path");
  }
  if (!options.preview) {
    mkdirSync(dirname(base),{recursive:true});
    mkdirSync(base);
    for (const [name,body] of entries) {
      const path=resolve(base,name);
      mkdirSync(dirname(path),{recursive:true});
      writeFileSync(path,body,{flag:"wx"});
    }
  }
  return {target,runtime:manifest.runtime,items:manifest.items.length,screens:manifest.screens.length,
    preview:!!options.preview,files:Object.keys(files),warnings:manifest.warnings};
}
