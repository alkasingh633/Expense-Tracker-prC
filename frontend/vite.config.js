import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "path";
import { fileURLToPath } from "node:url";

const currentDir = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(currentDir, "./src"),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (
            id.includes("node_modules/react") ||
            id.includes("node_modules/scheduler")
          )
            return "react-vendor";
          if (
            id.includes("node_modules/radix-ui") ||
            id.includes("node_modules/@radix-ui")
          )
            return "radix-vendor";
          if (
            id.includes("node_modules/@tanstack") ||
            id.includes("node_modules/react-hook-form") ||
            id.includes("node_modules/zod")
          )
            return "data-vendor";
        },
      },
    },
  },
});
