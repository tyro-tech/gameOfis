#!/usr/bin/env node
// Düzen sistemi kareleri (docs/ux/layout-system.md §10): her profil için Title, oyun içi, terfi, mola.
// Sessiz: ?test + of_mute=1 + --mute-audio. Dünya `manual: true` (adım yok) → aynı tohumla kareler karşılaştırılabilir.
// Kullanım (dev sunucu açıkken): BASE=http://localhost:5173 OUT=/tmp/kareler TAG=after node game/tools/layout-shots.mjs [ad…]
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import path from 'node:path';

const BASE = process.env.BASE ?? 'http://localhost:5173';
const OUT = process.env.OUT ?? path.resolve('game/tests/shots-layout');
const TAG = process.env.TAG ?? 'shot';
mkdirSync(OUT, { recursive: true });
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
// ad, genişlik, yükseklik, dsf, dokunmatik, ekranlar, güvenli alan (?sa=üst,alt)
const ALL = [
  ['pc1920', 1920, 1080, 1, false, ['title', 'shop', 'sicil', 'game', 'cards', 'pause'], '0,0'],
  ['pc1366', 1366, 768, 1, false, ['title', 'shop', 'sicil', 'game', 'cards'], '0,0'],
  ['phone402', 402, 874, 3, true, ['title', 'shop', 'sicil', 'game', 'cards', 'pause'], '47,34'],
  ['se375', 375, 667, 2, true, ['title', 'game', 'cards'], '20,0'],
  ['ipad820', 820, 1180, 2, true, ['title', 'game', 'cards'], '24,20'],
  ['ipad1180', 1180, 820, 2, true, ['game', 'cards'], '0,0'],
];
const pick = process.argv.slice(2);
const SHOTS = pick.length ? ALL.filter((s) => pick.includes(s[0])) : ALL;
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
  const shot = (s) => pg.screenshot({ path: path.join(OUT, `${TAG}-${name}-${s}.png`) });
  await pg.goto(`${BASE}/?test&sa=${sa}`);
  await pg.evaluate((sv) => {
    localStorage.clear();
    localStorage.setItem('of_mute', '1');
    localStorage.setItem('of_save_phaser_v1', JSON.stringify(sv));
  }, SAVE);
  await pg.reload();
  await active('Title');
  await pg.waitForTimeout(1500);
  if (screens.includes('title')) await shot('title');
  for (const [k, scene, data] of [
    ['shop', 'Shop', { weekend: false, persona: 'pinar' }],
    ['sicil', 'Sicil', {}],
  ]) {
    if (!screens.includes(k)) continue;
    await pg.evaluate(([sc, d]) => window.__ofis.scene.getScene('Title').scene.start(sc, d), [scene, data]);
    await active(scene);
    await pg.waitForTimeout(1200);
    await shot(k);
    await pg.evaluate((sc) => window.__ofis.scene.getScene(sc).scene.start('Title'), scene);
    await active('Title');
    await pg.waitForTimeout(600);
  }
  await pg.evaluate(() =>
    window.__ofis.scene.getScene('Title').scene.start('Game', { persona: 'pinar', seed: 7, manual: true }),
  );
  await active('UI');
  await pg.waitForTimeout(500);
  await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game');
    G.t = 150;
    for (let i = 0; i < 120; i++) G.step(1 / 60);
  });
  await pg.waitForTimeout(2500);
  if (screens.includes('game')) await shot('game');
  if (screens.includes('pause')) {
    await pg.evaluate(() => window.__ofis.scene.getScene('Game').pause());
    await pg.waitForTimeout(800);
    await shot('pause');
    await pg.evaluate(() => window.__ofis.scene.getScene('Game').resume());
    await pg.waitForTimeout(300);
  }
  if (screens.includes('cards')) {
    await pg.evaluate(() => {
      const G = window.__ofis.scene.getScene('Game');
      G.w = { latte: 3, cay: 2 };
      G.pendingLv = 1;
      G.openLevelUp();
    });
    await pg.waitForTimeout(1500);
    await shot('cards');
  }
  await ctx.close();
}
console.log(errs.length ? errs.join('\n') : 'hata yok');
await b.close();
