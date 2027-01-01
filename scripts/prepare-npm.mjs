import { appendFile, readFile, writeFile } from "node:fs/promises";
import { docs } from "../composer/docs.mjs";

const root = new URL("../playground/dist/", import.meta.url);
const {default:combos}=await import("../composer/live-bundle.mjs");
await writeFile(new URL("combos-020.mjs",root),combos+"\nexport const mountCombo=NowhereLive.mountCombo;\n");
const notices = new URL("THIRD-PARTY.md", root);
const bundled = await readFile(notices, "utf8");
for (const name of ["fraunces", "inter", "manrope", "source-serif-4", "space-grotesk"]) {
  const license = await readFile(new URL("../node_modules/@fontsource-variable/" + name + "/LICENSE", import.meta.url), "utf8");
  if (!bundled.includes(license.trim())) await appendFile(notices, "\n\n## @fontsource-variable/" + name + "\n\n" + license);
}
await writeFile(new URL("llms.txt", root), docs()["llms.txt"]);
