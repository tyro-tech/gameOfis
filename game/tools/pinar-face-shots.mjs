#!/usr/bin/env node
// Pınar büst yüz varyantları oyunda (kart FO1 revizyon): her varyant için karakter seçimi (Personel Dosyası) ve
// oyun içi HUD portresi. Varyant `globalThis.__pinarFace` ile seçilir (ui/heroArt.ts); tek build yeter.
// Önce: npm run game:build. Sessiz (?test, of_mute=1, --mute-audio).
// Kullanım: node game/tools/pinar-face-shots.mjs [klasör] [varyant…]   (varsayılan: a b c)
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { chromium } from 'playwright';

const here = path.dirname(fileURLToPath(import.meta.url));
const gameDir = path.resolve(here, '..');
const out = path.resolve(process.argv[2] ?? path.join(gameDir, '../docs/art/2026-12-03-opening-v3'));
const faces = process.argv.slice(3).length ? process.argv.slice(3) : ['a', 'b', 'c'];
mkdirSync(out, { recursive: true });
const PORT = await new Promise((res) => {
  const srv = net.createServer().listen(0, () => {
    const p = srv.address().port;
    srv.close(() => res(p));
  });
});
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { cwd: gameDir });
await new Promise((res, rej) => {
  const to = setTimeout(() => rej(new Error('vite preview başlamadı')), 60000);
  server.stdout.on('data', (d) => String(d).includes(String(PORT)) && (clearTimeout(to), res()));
});
const SAVE = {
  seenTut: true,
  seenProlog: true,
  day: 2,
  gold: 640,
  earned: 900,
  runs: 2,
  wins: 2,
  kills: 420,
};
const b = await chromium.launch({ args: ['--mute-audio'] });
const errs = [];
try {
  for (const f of faces) {
    const ctx = await b.newContext({
      viewport: { width: 402, height: 874 },
      deviceScaleFactor: 3,
      hasTouch: true,
      isMobile: true,
    });
    await ctx.addInitScript((v) => {
      globalThis.__pinarFace = v;
    }, f);
    const pg = await ctx.newPage();
    pg.on('pageerror', (e) => errs.push(`${f} PAGE ${e.message}`));
    const active = (k) => pg.waitForFunction((k) => window.__ofis?.scene.isActive(k), k, { timeout: 120000 });
    await pg.goto(`http://localhost:${PORT}/?test&sa=47,34`);
    await pg.evaluate((sv) => {
      localStorage.clear();
      localStorage.setItem('of_mute', '1');
      localStorage.setItem('of_save_phaser_v1', JSON.stringify(sv));
    }, SAVE);
    await pg.reload();
    await active('Title');
    await pg.waitForTimeout(2500);
    await pg.screenshot({ path: path.join(out, `pinar-face-${f}-select.png`), type: 'png' });
    await pg.evaluate(() =>
      window.__ofis.scene.getScene('Title').scene.start('Game', { persona: 'pinar', seed: 7, manual: true }),
    );
    await active('UI');
    await pg.waitForTimeout(800);
    await pg.evaluate(() => {
      const G = window.__ofis.scene.getScene('Game');
      G.t = 150;
      for (let i = 0; i < 120; i++) G.step(1 / 60);
    });
    await pg.waitForTimeout(2500);
    // HUD sol üst: portre yuvası (yakın plan)
    await pg.screenshot({
      path: path.join(out, `pinar-face-${f}-hud.png`),
      clip: { x: 0, y: 40, width: 201, height: 110 },
    });
    await ctx.close();
  }
} finally {
  await b.close();
  server.kill();
}
console.log(errs.length ? errs.join('\n') : 'hata yok', '→', out);
process.exit(errs.length ? 1 : 0);
