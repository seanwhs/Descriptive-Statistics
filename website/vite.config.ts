import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The base path is injected by the GitHub Pages workflow (and any local
// build) via VITE_BASE, e.g. VITE_BASE=/descriptive-stats-suite/ npm run build.
// Default "/" keeps local dev and root-domain deployments working unchanged.
const base = process.env.VITE_BASE ?? "/";

export default defineConfig({
  base,
  plugins: [react()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  build: {
    outDir: "dist",
    sourcemap: false,
    chunkSizeWarningLimit: 1600,
  },
});
