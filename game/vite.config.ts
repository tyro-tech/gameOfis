import { defineConfig } from 'vite';

// base './' → build çıktısı herhangi bir klasörden / statik hostingden açılabilir.
export default defineConfig({
  base: './',
  server: { host: true, port: 5173 },
  build: { target: 'es2020', assetsInlineLimit: 0, chunkSizeWarningLimit: 2000 },
});
