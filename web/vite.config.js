import { defineConfig } from 'vite';
import { resolve } from 'path';
// SITE=1 → production site (index only) into ../site ; otherwise tools build (render + video pages)
const site = process.env.SITE === '1';
export default defineConfig({
  base: './',
  build: {
    outDir: site ? '../site' : '../tools/app',
    emptyOutDir: true,
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 1500,
    rollupOptions: { input: site ? { index: resolve(import.meta.dirname, 'index.html'), product: resolve(import.meta.dirname, 'product.html') } : {
      index: resolve(import.meta.dirname, 'index.html'), product: resolve(import.meta.dirname, 'product.html'), render: resolve(import.meta.dirname, 'render.html'), video: resolve(import.meta.dirname, 'video.html') } },
  },
  server: { host: '127.0.0.1', port: 5173 },
});
