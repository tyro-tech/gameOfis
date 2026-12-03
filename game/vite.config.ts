import { defineConfig, type Plugin } from 'vite';
import { mkdirSync, readdirSync, renameSync, rmSync } from 'node:fs';
import { execSync } from 'node:child_process';
import path from 'node:path';

/**
 * T21 yeni sürüm bildirimi: derleme kimliği (sha + zaman). Pakete `__OFIS_BUILD__` olarak gömülür, aynısı
 * `version.json` olarak dist'e yazılır; oyun sunucudakini okuyup kendininkiyle karşılaştırır (platform/update.ts).
 * sha: GitHub Actions'ta GITHUB_SHA, yerelde git; ikisi de yoksa 'local'.
 */
function buildInfo() {
  let sha = process.env.GITHUB_SHA?.slice(0, 12) ?? '';
  if (!sha)
    try {
      sha = execSync('git rev-parse --short=12 HEAD', { stdio: ['ignore', 'pipe', 'ignore'] })
        .toString()
        .trim();
    } catch {
      sha = 'local';
    }
  const time = new Date().toISOString();
  return { id: `${sha}.${time}`, sha, time };
}
const BUILD = buildInfo();

function versionFile(): Plugin {
  return {
    name: 'ofis-version-file',
    apply: 'build',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify(BUILD) + '\n' });
    },
  };
}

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
  plugins: [moveMaps(), versionFile()],
  define: { __OFIS_BUILD__: JSON.stringify(BUILD) },
  // kök node_modules (npm workspace) dev sunucusunda okunabilsin
  server: { host: true, port: 5173, fs: { allow: ['..'] } },
  build: { target: 'es2020', assetsInlineLimit: 0, chunkSizeWarningLimit: 2000, sourcemap: 'hidden' },
});
