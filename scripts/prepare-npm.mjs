import { appendFile, readFile, writeFile } from "node:fs/promises";
import { docs } from "../composer/docs.mjs";

const root = new URL("../playground/dist/", import.meta.url);
const notices = new URL("THIRD-PARTY.md", root);
const bundled = await readFile(notices, "utf8");
for (const name of ["fraunces", "inter", "manrope", "source-serif-4", "space-grotesk"]) {
  const license = await readFile(new URL("../node_modules/@fontsource-variable/" + name + "/LICENSE", import.meta.url), "utf8");
  if (!bundled.includes(license.trim())) await appendFile(notices, "\n\n## @fontsource-variable/" + name + "\n\n" + license);
}
await writeFile(new URL("llms.txt", root), docs()["llms.txt"]);
