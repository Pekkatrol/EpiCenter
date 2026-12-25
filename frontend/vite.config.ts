import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const target = process.env.API_PROXY_TARGET ?? "http://localhost:3000";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  server: {
    host: true,
    port: 5173,
    strictPort: true,
    // Même origine qu'en production (Caddy) : pas de CORS, cookies de session simples.
    proxy: {
      "/api": {
        target,
        configure: (proxy) => {
          proxy.on("proxyReq", (proxyReq, req) => proxyReq.setHeader("X-Real-IP", req.socket.remoteAddress ?? ""));
        },
      },
    },
  },
});
