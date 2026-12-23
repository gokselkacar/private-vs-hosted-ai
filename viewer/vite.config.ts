import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  publicDir: false,
  define: { "process.env.NODE_ENV": '"production"' },
  build: {
    target: "es2022",
    lib: {
      entry: "src/main.tsx",
      formats: ["iife"],
      name: "VerificationStudy",
      fileName: () => "viewer.js",
      cssFileName: "viewer",
    },
    cssCodeSplit: false,
  },
  server: { host: "127.0.0.1", port: 7631, strictPort: true },
});
