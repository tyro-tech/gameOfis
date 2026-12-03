#!/usr/bin/env node
// "SONRA" mock'larının taban katmanı: gerçek oyundan, HUD'sız dünya karesi (UI sahnesi gizli) + önerilen dünya zoom'u
// (docs/ux/layout-system.md §9: görüş alanı ≈ 200k birim², tam sayı cihaz pikseli). Sessiz: ?test + of_mute=1.
// Kullanım: BASE=http://localhost:5199 node game/tools/playtests/2026-12-03-layout-capture-world.mjs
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
// ad, genişlik, yükseklik, dsf, dokunmatik, dünya zoom (cihaz pikseli)
const SHOTS = [
  ['pc1920', 1920, 1080, 1, false, 3],
  ['pc1366', 1366, 768, 1, false, 2],
  ['phone390', 390, 844, 3, true, 4],
  ['se375', 375, 667, 2, true, 2],
  ['ipad820', 820, 1180, 2, true, 4],
];
const b = await chromium.launch({ args: ['--mute-audio'] });
for (const [name, w, h, dsf, touch, z] of SHOTS) {
  const ctx = await b.newContext({
    viewport: { width: w, height: h },
    deviceScaleFactor: dsf,
    hasTouch: touch,
    isMobile: touch,
  });
  const pg = await ctx.newPage();
  const active = (k) => pg.waitForFunction((k) => window.__ofis?.scene.isActive(k), k, { timeout: 30000 });
  await pg.goto(`${BASE}/?test`);
  await pg.evaluate((sv) => {
    localStorage.clear();
    localStorage.setItem('of_mute', '1');
    localStorage.setItem('of_save_phaser_v1', JSON.stringify(sv));
  }, SAVE);
  await pg.reload();
  await active('Title');
  await pg.evaluate(() =>
    window.__ofis.scene.getScene('Title').scene.start('Game', { persona: 'pinar', seed: 7, manual: true }),
  );
  await active('UI');
  await pg.waitForTimeout(600);
  await pg.evaluate((z) => {
    const G = window.__ofis.scene.getScene('Game');
    G.cameras.main.setZoom(z);
    G.scene.pause?.();
    window.__ofis.scene.getScene('UI').scene.setVisible(false);
    // kalabalık: oyuncunun çevresine dağınık düşman (öğleden sonra kalabalığı)
    const types = ['zombie', 'zombie', 'yalaka', 'wa', 'mail'];
    let s = 7;
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 46; i++) {
      const a = r() * Math.PI * 2,
        d = 50 + r() * 190;
      G.spawn(types[i % types.length], G.ps.x + Math.cos(a) * d, G.ps.y + Math.sin(a) * d);
    }
  }, z);
  await pg.waitForTimeout(700);
  await pg.screenshot({ path: path.join(here, `world-${name}.png`) });
  await ctx.close();
}
await b.close();
console.log('tamam');
