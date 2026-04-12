import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Fix __dirname
const __filename = fileURLToPath(import.meta.url);
const PROJECT_ROOT = path.dirname(__filename);

export default defineConfig({
  root: path.resolve(PROJECT_ROOT, "client"),

  plugins: [
    react(),
    tailwindcss()
  ],

  resolve: {
    alias: {
      "@": path.resolve(PROJECT_ROOT, "client/src"),
      "@shared": path.resolve(PROJECT_ROOT, "shared")
    }
  },

  build: {
    outDir: path.resolve(PROJECT_ROOT, "client/dist"),
    emptyOutDir: true
  },

  server: {
    port: 3001,
    host: true
  }
});