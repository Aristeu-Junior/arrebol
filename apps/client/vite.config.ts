import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  // As contas usam cookie, então precisam sair do mesmo endereço da página.
  server: { port: 5173, strictPort: true, proxy: { "/api": "http://localhost:2567" } },
  build: {
    target: "es2022",
    // As imagens viajam como arquivos, para o navegador guardar e não inchar o código.
    assetsInlineLimit: 0,
    // O Phaser sozinho passa de 1 MB; ele fica num arquivo próprio para o navegador guardar.
    chunkSizeWarningLimit: 2000,
    rollupOptions: { output: { manualChunks: (id) => (id.includes("node_modules/phaser") ? "phaser" : undefined) } },
  },
});
