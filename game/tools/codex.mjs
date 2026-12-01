// Oyun kataloğu (game bible): `npm run game:catalog` → docs/generated/catalog.html (tek dosya, görseller gömülü).
// Kendi Vite sunucusunu açar, oyunu sessiz headless tarayıcıda ?test ile yükler, src/codex/build.ts'i çalıştırır.
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { createServer } from 'vite';
import { chromium } from 'playwright';

const here = dirname(fileURLToPath(import.meta.url)),
  root = resolve(here, '..'),
  out = resolve(root, '../docs/generated/catalog.html');
const server = await createServer({ root, logLevel: 'error', server: { port: 0, host: '127.0.0.1' } });
await server.listen();
const url = server.resolvedUrls.local[0];
const b = await chromium.launch({ args: ['--mute-audio'] });
try {
  const pg = await b.newPage({ viewport: { width: 393, height: 852 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto(url + '?test&silent');
  await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 30000 });
  const html = await pg.evaluate(() => window.__codex());
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, html);
  console.log(
    `docs/generated/catalog.html yazıldı (${Math.round(html.length / 1024)} KB)`,
    errs.length ? errs : '',
  );
} finally {
  await b.close();
  await server.close();
}
