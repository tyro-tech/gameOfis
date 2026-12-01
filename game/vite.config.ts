import { defineConfig } from 'vite';

// base './' → build çıktısı herhangi bir klasörden / statik hostingden açılabilir.
export default defineConfig({
  base: './',
  // kök node_modules (npm workspace) dev sunucusunda okunabilsin
  server: { host: true, port: 5173, fs: { allow: ['..'] } },
  build: { target: 'es2020', assetsInlineLimit: 0, chunkSizeWarningLimit: 2000 },
});
