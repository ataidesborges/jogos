import { defineConfig } from 'vite';

export default defineConfig({
  base: './',                     // funciona em subpasta do GitHub Pages
  build: {
    outDir: 'dist',
    target: 'es2022',
    chunkSizeWarningLimit: 1600,  // o Phaser sozinho tem ~1,2 MB minificado
    rollupOptions: { output: { manualChunks: (id) => (id.includes('node_modules/phaser') ? 'phaser' : undefined) } },
  },
  server: { host: true },
});
