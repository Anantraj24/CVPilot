import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { cloudflare } from "@cloudflare/vite-plugin";
import tailwind from "@tailwindcss/vite";
import { fileURLToPath, URL } from "node:url";
export default defineConfig({
  root: fileURLToPath(new URL(".", import.meta.url)),
  plugins: [
    react(),
    tailwind(),
    cloudflare({
      configPath: "../backend/wrangler.jsonc",
      inspectorPort: false,
    }),
  ],
  worker: { format: "es" },
  build: { outDir: "../dist/client", emptyOutDir: true },
});
