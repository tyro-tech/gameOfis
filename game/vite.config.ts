import { defineConfig, type Plugin } from 'vite';
import { mkdirSync, readdirSync, renameSync, rmSync } from 'node:fs';
import path from 'node:path';

/**
 * Üretim sourcemap'i 'hidden' (JS'te sourceMappingURL yok); .map dosyaları dist'ten `game/maps/`e taşınır, böylece
 * GitHub Pages'e (game/dist yüklenir) ve iOS paketine çıkmaz. Telefondan gelen `of_lastErr` yığınını çözmek için
 * yerelde `game/maps/` kullanılır (gitignore'da).
 */
function moveMaps(): Plugin {
  let outDir = 'dist';
  return {
    name: 'ofis-move-maps',
    apply: 'build',
    configResolved(c) {
      outDir = path.resolve(c.root, c.build.outDir);
    },
    closeBundle() {
      const assets = path.join(outDir, 'assets'),
        dest = path.resolve(outDir, '..', 'maps');
      rmSync(dest, { recursive: true, force: true });
      mkdirSync(dest, { recursive: true });
      let files: string[];
      try {
        files = readdirSync(assets);
      } catch {
        return;
      }
      for (const f of files) if (f.endsWith('.map')) renameSync(path.join(assets, f), path.join(dest, f));
    },
  };
}

// base './' → build çıktısı herhangi bir klasörden / statik hostingden açılabilir.
export default defineConfig({
  base: './',
  plugins: [moveMaps()],
  // kök node_modules (npm workspace) dev sunucusunda okunabilsin
  server: { host: true, port: 5173, fs: { allow: ['..'] } },
  build: { target: 'es2020', assetsInlineLimit: 0, chunkSizeWarningLimit: 2000, sourcemap: 'hidden' },
});
