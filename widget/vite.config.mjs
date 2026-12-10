// Build skrip widget lapor masalah: satu berkas IIFE tanpa dependensi di public/widget/v1.js
// (disajikan Next sebagai file statis dan di-commit). Jalankan: pnpm widget:build
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const here = (p) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  root: here("."),
  publicDir: false,
  logLevel: "warn",
  build: {
    outDir: here("../public/widget"),
    emptyOutDir: false, // demo.html juga tinggal di sana
    target: "es2019",
    minify: true,
    sourcemap: false,
    reportCompressedSize: true,
    lib: {
      entry: here("src/main.ts"),
      name: "__helpdeskWidgetBundle",
      formats: ["iife"],
      fileName: () => "v1.js",
    },
  },
});
