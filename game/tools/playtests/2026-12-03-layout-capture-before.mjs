#!/usr/bin/env node
// "ÖNCE" kareleri: bugünkü oyundan gerçek ekran görüntüsü (FB1). Sessiz: ?test + of_mute=1 + --mute-audio.
// Kullanım (dev sunucu açıkken): BASE=http://localhost:5199 node game/tools/playtests/2026-12-03-layout-capture-before.mjs
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
// kayıt klasörü (mock.html, kareler): docs/ux/playtests/2026-12-03-layout/
const here = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../../docs/ux/playtests/2026-12-03-layout',
);
const BASE = process.env.BASE ?? 'http://localhost:5199';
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
const SHOTS = [
  // ad, genişlik, yükseklik, dsf, dokunmatik, ekranlar, güvenli alan (?sa=üst,alt; gerçek cihaz payı)
  ['pc1920', 1920, 1080, 1, false, ['game', 'cards', 'title'], '0,0'],
  ['pc1366', 1366, 768, 1, false, ['game'], '0,0'],
  ['phone390', 390, 844, 3, true, ['game', 'cards', 'title'], '47,34'],
  ['se375', 375, 667, 2, true, ['game'], '20,0'],
  ['ipad820', 820, 1180, 2, true, ['game'], '24,20'],
];
const b = await chromium.launch({ args: ['--mute-audio'] });
const errs = [];
for (const [name, w, h, dsf, touch, screens, sa] of SHOTS) {
  const ctx = await b.newContext({
    viewport: { width: w, height: h },
    deviceScaleFactor: dsf,
    hasTouch: touch,
    isMobile: touch,
  });
  const pg = await ctx.newPage();
  pg.on('pageerror', (e) => errs.push(`${name} PAGE ${e.message}`));
  const active = (k) => pg.waitForFunction((k) => window.__ofis?.scene.isActive(k), k, { timeout: 30000 });
  const shot = (s) => pg.screenshot({ path: path.join(here, `before-${name}-${s}.png`) });
  await pg.goto(`${BASE}/?test&sa=${sa}`);
  await pg.evaluate((sv) => {
    localStorage.clear();
    localStorage.setItem('of_mute', '1');
    localStorage.setItem('of_save_phaser_v1', JSON.stringify(sv));
  }, SAVE);
  await pg.reload(); // ?sa korunur
  await active('Title');
  await pg.waitForTimeout(1200);
  if (screens.includes('title')) await shot('title');
  await pg.evaluate(() =>
    window.__ofis.scene.getScene('Title').scene.start('Game', { persona: 'pinar', seed: 7, manual: true }),
  );
  await active('UI');
  await pg.waitForTimeout(500);
  await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game');
    G.t = 150; // öğleye doğru: kalabalık
  });
  await pg.waitForTimeout(9000);
  if (screens.includes('game')) await shot('game');
  if (screens.includes('cards')) {
    await pg.evaluate(() => {
      const G = window.__ofis.scene.getScene('Game');
      G.w = { latte: 3, cay: 2 };
      G.pendingLv = 1;
      G.openLevelUp();
    });
    await pg.waitForTimeout(1200);
    await shot('cards');
  }
  await ctx.close();
}
console.log(errs.length ? errs.join('\n') : 'hata yok');
await b.close();
