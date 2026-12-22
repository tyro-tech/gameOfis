#!/usr/bin/env node
// T34C görme yardımı kareleri (yüksek kontrast + renk körü yardımı). Sessiz: ?test + of_mute=1 + --mute-audio.
// Dev sunucu açıkken: BASE=http://localhost:5173 OUT=docs/generated/a11y-t34c node game/tools/playtests/2026-12-23-a11y-t34c-shots.mjs
// Kareler: before-390-field.png (ikisi kapalı, bugünkü görünüm), after-390-field-cb.png (ikisi açık),
// after-390-field-cbonly.png (yalnız renk körü yardımı). Sahne: Hayro Şef + porsiyon alanı uyarısı + kepçe konisi
// + üç kademe XP kristali.
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import path from 'node:path';

const BASE = process.env.BASE ?? 'http://localhost:5173';
const OUT = path.resolve(process.env.OUT ?? 'docs/generated/a11y-t34c');
mkdirSync(OUT, { recursive: true });
const SAVE = { seenTut: true, seenProlog: true, seenOpening: true, day: 2, gold: 640, runs: 4, wins: 2 };
const SHOTS = [
  ['before-390-field', {}],
  ['after-390-field-cb', { of_hicon: '1', of_cbaid: '1' }],
  ['after-390-field-cbonly', { of_cbaid: '1' }],
];
const errs = [];
const b = await chromium.launch({ args: ['--mute-audio'] });
for (const [name, st] of SHOTS) {
  const ctx = await b.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 3,
    hasTouch: true,
    isMobile: true,
  });
  const pg = await ctx.newPage();
  pg.setDefaultTimeout(120000);
  pg.on('pageerror', (e) => errs.push(`${name} PAGE ${e.message}`));
  const active = (k) => pg.waitForFunction((k) => window.__ofis?.scene.isActive(k), k, { timeout: 120000 });
  await pg.goto(`${BASE}/?test&modes=0&ocak=0&seed=7&sa=47,34`);
  await pg.evaluate(
    ([sv, st]) => {
      localStorage.clear();
      localStorage.setItem('of_mute', '1');
      localStorage.setItem('of_save_phaser_v1', JSON.stringify(sv));
      for (const [k, v] of Object.entries(st)) localStorage.setItem(k, v);
    },
    [SAVE, st],
  );
  await pg.reload();
  await active('Title');
  await pg.waitForTimeout(800);
  await pg.evaluate(() =>
    window.__ofis.scene.getScene('Title').scene.start('Game', { persona: 'pinar', seed: 7, manual: true }),
  );
  await active('UI');
  await pg.waitForTimeout(400);
  await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game');
    G.t = 150;
    for (let i = 0; i < 30; i++) G.step(1 / 60);
    for (const e of [...G.en]) if (!e.dead) G.kill(e, true);
    for (const g of G.gems) g.got = true;
    for (let i = 0; i < 2; i++) G.step(1 / 60);
    const p = G.p,
      e = G.spawn('kuyruk', p.x + 40, p.y - 70);
    e.maxhp *= 40;
    e.hp = e.maxhp * 0.4;
    e.spd = 0;
    const st = (e.atk ??= { t: {}, zone: {} });
    for (const k of Object.keys(st.t)) st.t[k] = 1e9;
    for (const k of ['lead', 'ladle', 'tray']) st.t[k] = 1e9;
    st.t.portion = 0.001;
    // üç kademe kristal: küçük (1), orta (4), büyük (12)
    const pts = [
      [-50, 30, 1],
      [-34, 44, 1],
      [-10, 52, 4],
      [12, 40, 4],
      [34, 54, 12],
      [52, 34, 12],
    ];
    for (const [dx, dy, v] of pts) G.addGem(p.x + dx, p.y + dy, v);
    window.__t34c = { e };
  });
  for (let f = 0; f < 4; f++)
    await pg.evaluate(() => {
      const G = window.__ofis.scene.getScene('Game'),
        { e } = window.__t34c;
      for (let i = 0; i < 6; i++) {
        G.p.hp = Math.max(G.p.hp, 60);
        for (const k of ['lead', 'ladle', 'tray']) e.atk.t[k] = 1e9;
        for (const g of G.gems) g.mag = false;
        G.step(1 / 60);
      }
    });
  await pg.waitForTimeout(300);
  await pg.screenshot({ path: path.join(OUT, `${name}.png`) });
  const info = await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game');
    return {
      zoom: G.cameras.main.zoom,
      gems: G.gems.filter((g) => !g.got).map((g) => g.tier),
      speed: G.speedMul(),
    };
  });
  console.log(name, JSON.stringify(info));
  await ctx.close();
}
console.log(errs.length ? errs.join('\n') : 'hata yok');
await b.close();
process.exit(errs.length ? 1 : 0);
