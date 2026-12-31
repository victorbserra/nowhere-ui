import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const path = (relative: string) => fileURLToPath(new URL(relative, import.meta.url));

export default defineConfig({
  root: path("."),
  base: "./",
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@": path("../catalog/src") } },
  server: { port: 5190, fs: { allow: [path("..")] } },
  // Few files: a host site may check the session on every request.
  build: { license: { fileName: "THIRD-PARTY.md" }, outDir: "dist", emptyOutDir: true, rolldownOptions: { input: [path("index.html"), path("preview.html")], output: { codeSplitting: { groups: [{ name: "vendor", test: /node_modules/ }, { name: "catalog", test: /catalog[\\/]src/ }] } } } },
});
