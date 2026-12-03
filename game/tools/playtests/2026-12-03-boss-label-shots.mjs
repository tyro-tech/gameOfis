#!/usr/bin/env node
// FB5 önce/sonra kareleri (docs/ux/playtests/2026-12-03-boss-label/): AI Ajan Bedo oyuncunun yanında, ad plakası +
// can çubuğu + "ÖĞRENDİ" durumu, kahraman/boss/düşman balonları aynı anda. PC ve telefon. Sessiz: ?test + of_mute=1 +
// --mute-audio; dünya `manual: true` (adım yalnız burada).
// Kullanım (sunucu açıkken): BASE=http://localhost:5173 OUT=docs/ux/playtests/2026-12-03-boss-label TAG=after \
//   node game/tools/playtests/2026-12-03-boss-label-shots.mjs [pc1920 phone402 …]
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const BASE = process.env.BASE ?? 'http://localhost:5173';
const OUT = process.env.OUT ?? path.resolve('docs/ux/playtests/2026-12-03-boss-label');
const TAG = process.env.TAG ?? 'after';
mkdirSync(OUT, { recursive: true });
const SAVE = { seenTut: true, seenProlog: true, seenOpening: true, day: 2, gold: 640, runs: 4, wins: 2 };
// ad, genişlik, yükseklik, dsf, dokunmatik, güvenli alan
const VIEWS = [
  ['mac1512', 1512, 892, 2, false, '0,0'],
  ['pc1920', 1920, 1080, 1, false, '0,0'],
  ['pc1366', 1366, 768, 1, false, '0,0'],
  ['pc2560', 2560, 1440, 1, false, '0,0'],
  ['phone402', 402, 874, 3, true, '47,34'],
  ['se375', 375, 667, 2, true, '20,0'],
];
const pick = process.argv.slice(2);
const b = await chromium.launch({ args: ['--mute-audio'] });
const errs = [],
  info = {};
for (const [name, w, h, dsf, touch, sa] of VIEWS.filter((v) => !pick.length || pick.includes(v[0]))) {
  const ctx = await b.newContext({
    viewport: { width: w, height: h },
    deviceScaleFactor: dsf,
    hasTouch: touch,
    isMobile: touch,
  });
  const pg = await ctx.newPage();
  pg.on('pageerror', (e) => errs.push(`${name} PAGE ${e.message}`));
  const active = (k) => pg.waitForFunction((k) => window.__ofis?.scene.isActive(k), k, { timeout: 60000 });
  await pg.goto(`${BASE}/?test&sa=${sa}`);
  await pg.evaluate((sv) => {
    localStorage.clear();
    localStorage.setItem('of_mute', '1');
    localStorage.setItem('of_save_phaser_v1', JSON.stringify(sv));
  }, SAVE);
  await pg.reload();
  await active('Title');
  await pg.waitForTimeout(1200);
  await pg.evaluate(() =>
    window.__ofis.scene.getScene('Title').scene.start('Game', { persona: 'pinar', seed: 7, manual: true }),
  );
  await active('UI');
  await pg.waitForTimeout(500);
  await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game');
    G.t = 150;
    for (let i = 0; i < 60; i++) G.step(1 / 60);
    const p = G.p;
    // Bedo oyuncunun sağ üstünde, iki çalışan yanında
    const e = G.spawn('bedo', p.x + 56, p.y - 6);
    const z1 = G.spawn('zombie', p.x + 120, p.y + 30),
      z2 = G.spawn('zombie', p.x - 70, p.y + 50);
    window.__fb5 = { e, z1, z2 };
    for (let i = 0; i < 4; i++) G.step(1 / 60);
    e.x = p.x + 56;
    e.y = p.y - 6;
    z1.x = p.x + 120;
    z1.y = p.y + 30;
    // bağışık silaha vuruş: "ÖĞRENDİ" durum yazısı (20% zar; birkaç vuruş)
    e.imm = { latte: 8 };
    for (let i = 0; i < 12; i++) G.hit(e, 1, 0, 0, 'latte');
    G.say(p, 'Bu toplantı mail olabilirdi.', 4, 'hero');
    G.say(e, 'Aslında bu benim fikrimdi.', 4, 'boss');
    G.say(z1, 'Görev tamamlandı. Sizinki de.', 4, 'enemy');
    G.say(z2, 'Ben sadece biraz parlattım.', 4, 'enemy');
  });
  await pg.waitForTimeout(250);
  await pg.screenshot({ path: path.join(OUT, `${TAG}-${name}.png`) });
  // yakın plan: oyuncu + boss çevresi (ekranın ortası)
  const cw = Math.min(w, 760),
    ch = Math.min(h, 440);
  await pg.screenshot({
    path: path.join(OUT, `${TAG}-${name}-zoom.png`),
    clip: { x: Math.round((w - cw) / 2), y: Math.round((h - ch) / 2), width: cw, height: ch },
  });
  info[name] = await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game'),
      U = window.__ofis.scene.getScene('UI'),
      { e } = window.__fb5,
      c = G.cameras.main,
      l = window.__layout.current;
    const ui = U.bossUi?.get(e);
    const nb = ui?.name?.visible ? ui.name.getBounds() : null;
    const z = c.zoom / U.cameras.main.zoom,
      top = (e.spr.y - e.spr.displayHeight * e.spr.originY - c.worldView.y) * z;
    const bt = (U.bubbleTexts ?? []).filter((t) => t.visible).map((t) => t.style.fontSize);
    return {
      s: l.s,
      dpr: l.dpr,
      zoom: c.zoom,
      nameBottom: nb ? Math.round(nb.bottom) : null,
      nameFont: ui?.name?.style.fontSize,
      spriteTop: Math.round(top),
      bubbleFont: bt[0],
    };
  });
  await ctx.close();
}
writeFileSync(path.join(OUT, `${TAG}-info.json`), JSON.stringify(info, null, 1));
console.log(JSON.stringify(info));
console.log(errs.length ? errs.join('\n') : 'hata yok');
await b.close();
