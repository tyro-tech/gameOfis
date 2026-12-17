#!/usr/bin/env node
// Faz D terfi ekranı kareleri (docs/ux/faz-cd-ulti-promo.md §5): normal, Tadil (+ kilitli B), toplu terfi ×3,
// Danışman, ayrıntı (PC kart yüzü / telefon alt sayfa). Sessiz: ?test + of_mute=1 + --mute-audio; dünya
// `manual: true`. Kartlar sabit verilir (tohumdan bağımsız) → önce/sonra karşılaştırılabilir.
// Kullanım (dev sunucu açıkken): BASE=http://localhost:5173 OUT=/tmp/kareler TAG=after node game/tools/promo-shots.mjs [ad…]
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import path from 'node:path';

const BASE = process.env.BASE ?? 'http://localhost:5173';
const OUT = process.env.OUT ?? path.resolve('game/tests/shots-promo');
const TAG = process.env.TAG ?? 'shot';
mkdirSync(OUT, { recursive: true });
const SAVE = {
  seenTut: true,
  seenProlog: true,
  day: 7,
  runs: 9,
  gold: 0,
  schema: 12, // şema 12 göçü şemasız kaydın Özlük'ünü iade eder
  up: { reroll: 2, atla: 1, kapsam: 1 },
  tips: ['terfi', 'evoCandidate', 'tadil', 'dept', 'trade', 'kapsam'],
};
// ad, genişlik, yükseklik, dsf, dokunmatik, güvenli alan
const ALL = [
  ['pc1920', 1920, 1080, 1, false, '0,0'],
  ['phone402', 402, 874, 2, true, '47,34'],
  ['pc1366', 1366, 768, 1, false, '0,0'],
  ['se375', 375, 667, 2, true, '20,0'],
];
const pick = process.argv.slice(2);
const SHOTS = pick.length ? ALL.filter((s) => pick.includes(s[0])) : ALL;
const b = await chromium.launch({ args: ['--mute-audio'] });
const errs = [];
for (const [name, w, h, dsf, touch, sa] of SHOTS) {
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
  await pg.waitForTimeout(800);
  await pg.evaluate(() =>
    window.__ofis.scene
      .getScene('Title')
      .scene.start('Game', { persona: 'pinar', seed: 7, manual: true, agenda: 'none', curse: 'none' }),
  );
  await active('UI');
  await pg.waitForTimeout(500);
  await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game');
    G.t = 150;
    G.spawnT = 1e9;
    for (let i = 0; i < 60; i++) G.step(1 / 60);
  });
  await pg.waitForTimeout(1200);
  // sahne: silahlar + kartlar; `pre` ek hazırlık
  const scene = async (key, w0, opts, pre = '') => {
    await pg.evaluate(
      ([w0, opts, pre]) => {
        const G = window.__ofis.scene.getScene('Game'),
          U = window.__ofis.scene.getScene('UI');
        U.cards?.destroy();
        U.cards = undefined;
        G.choosing = false;
        G.w = w0;
        G.recompute();
        G.pickN = 1;
        G.pickI = 1;
        G.pickTag = '';
        G.lockedB = null;
        if (pre) new Function('G', pre)(G);
        G.choosing = true;
        G.options = opts;
        G.events.emit('levelup', opts);
      },
      [w0, opts, pre],
    );
    await pg.waitForTimeout(900);
    await shot(key);
  };
  await scene('normal', { latte: 3, cay: 0 }, [
    { kind: 'w', id: 'latte', lv: 3 },
    { kind: 'w', id: 'faks', lv: 0 },
    { kind: 'p', id: 'espresso', lv: 0 },
  ]);
  await scene('tadil', { latte: 3 }, [
    { kind: 'mod', id: 'latte', br: 'a' },
    { kind: 'mod', id: 'latte', br: 'b' },
    { kind: 'w', id: 'latte', lv: 3 },
  ]);
  await scene(
    'toplu',
    { cay: 1, latte: 2, atas: 1, faks: 1 },
    [
      { kind: 'w', id: 'kase', lv: 0 },
      { kind: 'w', id: 'cay', lv: 1 },
      { kind: 'perk', id: 'story', lv: 0 },
    ],
    "G.pickN = 3; G.pickI = 1; G.pickTag = 'TOPLU TERFİ ×3';",
  );
  await scene(
    'danisman',
    { atas: 1, kart: 1 },
    [
      { kind: 'w', id: 'kartvizit', lv: 0 },
      { kind: 'evo', id: 'venti', from: 'latte' },
      { kind: 'p', id: 'linkedin', lv: 2 },
    ],
    "G.w.latte = 4; G.pas = { ...G.pas, tepsi: 1 }; G.pickN = 2; G.pickI = 1; G.pickTag = 'DANIŞMAN';",
  );
  // Faz D2 imza değiştiricileri (m3/m4) + stat satırı; yer değiştirme sorusu (iki değiştirici yürürlükte)
  await scene(
    'imza',
    { latte: 3, atas: 1 },
    [
      { kind: 'mod', id: 'latte', br: 'c' },
      { kind: 'mod', id: 'latte', br: 'd' },
      { kind: 'w', id: 'atas', lv: 1 },
    ],
    'G.p.level = 8;',
  );
  await scene(
    'swap',
    { latte: 3, atas: 1 },
    [
      { kind: 'mod', id: 'latte', br: 'a', swap: true },
      { kind: 'mod', id: 'latte', br: 'c', swap: true },
    ],
    "G.f2.kmod.latte = ['a', 'c']; G.kitPend = { kind: 'mod', id: 'latte', br: 'd' };",
  );
  // ayrıntı: PC kart yüzü döner, telefon alt sayfa
  const hasDetail = await pg.evaluate((touch) => {
    const U = window.__ofis.scene.getScene('UI'),
      f = U.cards?.getData(touch ? 'openSheet' : 'detail');
    if (f) f(0);
    return !!f;
  }, touch);
  await pg.waitForTimeout(600);
  if (hasDetail) await shot('ayrinti'); // önceki sürümde ayrıntı yok
  await ctx.close();
}
console.log(errs.length ? errs.join('\n') : 'hata yok');
await b.close();
