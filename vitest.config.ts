import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./catalog/src", import.meta.url)) } },
  // One worker: the suite also has to run on small machines.
  test: { include: ["test/**/*.test.{ts,tsx}"], maxWorkers: 1, testTimeout: 20_000 },
});
