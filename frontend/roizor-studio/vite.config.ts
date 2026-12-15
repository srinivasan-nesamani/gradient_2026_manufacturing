import { fileURLToPath, URL } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  // The Studio API (demo/api, `make studio-api`): /api goes to it, so the browser never makes a cross-origin call.
  // STUDIO_API_PORT points it at an API on another port (python -m demo.api --port N); 8000 by default
  server: {
    proxy: { "/api": { target: `http://127.0.0.1:${process.env.STUDIO_API_PORT ?? "8000"}`, changeOrigin: false } },
  },
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  build: {
    rolldownOptions: {
      output: {
        // React and the icon set change rarely: their own chunks cache across releases and keep the app chunk small
        codeSplitting: {
          groups: [
            { name: "react", test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
            { name: "icons", test: /node_modules[\\/]lucide[\\/]/ },
          ],
        },
      },
    },
  },
});
