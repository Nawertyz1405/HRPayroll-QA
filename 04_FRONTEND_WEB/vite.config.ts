import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig({
  plugins: [react()],
  build: { rollupOptions: { output: { inlineDynamicImports: true } } },
  // `npm run dev` (thu muc goc): API local chay o cong 8888; Vite chuyen /api sang do.
  server: { port: 5173, proxy: { "/api": process.env.HRP_VITE_PROXY_TARGET ?? "http://127.0.0.1:8888" } },
});
