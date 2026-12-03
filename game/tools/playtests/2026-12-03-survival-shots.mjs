#!/usr/bin/env node
// FS2 hayatta kalma aracı kareleri (docs/ux/playtests/2026-12-03-survival/): persona kartı + HUD (Pınar kalkan şeridi,
// Hüseyin tutanak ikonu, Nuri "+N"), PC ve telefon. Sessiz: ?test + of_mute=1 + --mute-audio; dünya `manual: true`.
// Kullanım (dev sunucu açıkken): BASE=http://localhost:5173 OUT=docs/ux/playtests/2026-12-03-survival TAG=after \
//   node game/tools/playtests/2026-12-03-survival-shots.mjs
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import path from 'node:path';

const BASE = process.env.BASE ?? 'http://localhost:5173';
const OUT = process.env.OUT ?? path.resolve('docs/ux/playtests/2026-12-03-survival');
const TAG = process.env.TAG ?? 'after';
mkdirSync(OUT, { recursive: true });
const SAVE = {
  seenTut: true,
  seenProlog: true,
  day: 2,
  gold: 640,
  earned: 900,
  runs: 10,
  wins: 4,
  kills: 420,
  bestPay: 300,
  seenUnlock: ['mahmut', 'ibo', 'hale', 'huseyin', 'nuri'],
};
const PERSONAS = ['pinar', 'nuri', 'huseyin'];
// ad, genişlik, yükseklik, dsf, dokunmatik, güvenli alan, HUD kırpması (genişlik, yükseklik)
const VIEWS = [
  ['pc1920', 1920, 1080, 1, false, '0,0', [700, 220]],
  ['pc1366', 1366, 768, 1, false, '0,0', [420, 130]],
  ['phone402', 402, 874, 3, true, '47,34', [402, 170]],
  ['se375', 375, 667, 2, true, '20,0', [375, 140]],
];
const pick = process.argv.slice(2);
const b = await chromium.launch({ args: ['--mute-audio'] });
const errs = [];
for (const [name, w, h, dsf, touch, sa, clip] of VIEWS.filter((v) => !pick.length || pick.includes(v[0]))) {
  for (const id of PERSONAS) {
    const ctx = await b.newContext({
      viewport: { width: w, height: h },
      deviceScaleFactor: dsf,
      hasTouch: touch,
      isMobile: touch,
    });
    const pg = await ctx.newPage();
    pg.on('pageerror', (e) => errs.push(`${name} ${id} PAGE ${e.message}`));
    const active = (k) => pg.waitForFunction((k) => window.__ofis?.scene.isActive(k), k, { timeout: 30000 });
    const file = (s) => path.join(OUT, `${TAG}-${name}-${id}-${s}.png`);
    await pg.goto(`${BASE}/?test&sa=${sa}`);
    await pg.evaluate(
      ([sv, id]) => {
        localStorage.clear();
        localStorage.setItem('of_mute', '1');
        localStorage.setItem('of_persona', id);
        localStorage.setItem('of_save_phaser_v1', JSON.stringify(sv));
      },
      [SAVE, id],
    );
    await pg.reload();
    await active('Title');
    await pg.waitForTimeout(1500);
    await pg.screenshot({ path: file('card') });
    await pg.evaluate(
      (id) =>
        window.__ofis.scene.getScene('Title').scene.start('Game', { persona: id, seed: 7, manual: true }),
      id,
    );
    await active('UI');
    await pg.waitForTimeout(500);
    await pg.evaluate((id) => {
      const G = window.__ofis.scene.getScene('Game');
      G.t = 150;
      for (let i = 0; i < 120; i++) G.step(1 / 60);
      G.p.hp = Math.round(G.p.maxHp * 0.7);
      if (id === 'pinar') G.damagePlayer(20); // kalkan yarıya
      if (id === 'huseyin') {
        G.damagePlayer(20); // tutanak işler, bekleme başlar
        G.surv.cd = 4.5; // 7 sn beklemenin 2,5 sn'si geçmiş (adım atmadan: terfi açılmasın)
      }
      if (id === 'nuri') {
        const s = G.surv;
        if ('pop' in s) {
          s.pop = 4;
          s.popT = 1;
        } else {
          s.shown = 4; // prototip: saniye sonunda floatText
          s.winT = 0.001;
          G.step(1 / 60);
        }
      }
    }, id);
    await pg.waitForTimeout(400);
    await pg.screenshot({ path: file('hud'), clip: { x: 0, y: 0, width: clip[0], height: clip[1] } });
    await ctx.close();
  }
}
console.log(errs.length ? errs.join('\n') : 'hata yok');
await b.close();
