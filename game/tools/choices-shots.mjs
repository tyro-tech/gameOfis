#!/usr/bin/env node
// Faz E kareleri (docs/engineering/2026-12-03-faz-e.md): seçim düğmesi etkisi (boss öncesi Bedo sahnesi), HUD SEÇİM
// çipi + öfkeli boss (kırmızı halka, adın yanında ÖFKELİ), müdür sahnesi. Sessiz: ?test + of_mute=1 + --mute-audio.
// Kullanım (build önizlemesi açıkken): BASE=http://localhost:4179 OUT=/tmp/kareler node game/tools/choices-shots.mjs [pc1920 phone402]
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import path from 'node:path';

const BASE = process.env.BASE ?? 'http://localhost:5173';
const OUT = process.env.OUT ?? path.resolve('game/tests/shots-choices');
mkdirSync(OUT, { recursive: true });
// 2. hafta: Pazartesi (gün 5) boss sahnesi, Salı (gün 6) müdür sahnesi; ilişki sayacı biraz dolu
const SAVE = (day) => ({
  seenTut: true,
  seenProlog: true,
  day,
  runs: 9,
  gold: 0,
  up: {},
  tips: ['terfi', 'choice', 'curse', 'agenda', 'bossRing', 'kepce'],
  rel: { murat: 2, mudur: 1, bedo: -1 },
  gifts: [],
});
const ALL = [
  ['pc1920', 1920, 1080, 1, false, '0,0'],
  ['pc1440', 1440, 900, 1, false, '0,0'],
  ['pclow', 1280, 600, 1, false, '0,0'],
  ['phone402', 402, 874, 2, true, '47,34'],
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
  const active = (k) => pg.waitForFunction((k) => window.__ofis?.scene.isActive(k), k, { timeout: 60000 });
  const shot = (s) => pg.screenshot({ path: path.join(OUT, `e-${name}-${s}.png`) });
  const open = async (day, t) => {
    await pg.goto(`${BASE}/?test&sa=${sa}`);
    await pg.evaluate((sv) => {
      localStorage.clear();
      localStorage.setItem('of_mute', '1');
      localStorage.setItem('of_save_phaser_v1', JSON.stringify(sv));
    }, SAVE(day));
    await pg.reload();
    // açılış lobide biter; akış dışı kare için doğrudan başlık
    await active('Modes');
    await pg.evaluate(() => window.__ofis.scene.getScene('Modes').scene.start('Title'));
    await active('Title');
    await pg.waitForTimeout(600);
    await pg.evaluate(() =>
      window.__ofis.scene
        .getScene('Title')
        .scene.start('Game', { persona: 'pinar', seed: 7, agenda: 'none', curse: 'none' }),
    );
    await active('UI');
    await pg.waitForTimeout(800);
    await pg.evaluate((t) => {
      const G = window.__ofis.scene.getScene('Game');
      G.timeline.due(t - 0.05);
      G.t = t;
    }, t);
    // aradaki gün içi sahneler (seçimsiz) geçilir; seçim sahnesi gelene kadar
    for (let k = 0; k < 6; k++) {
      await active('Cut');
      const has = await pg.evaluate(() => {
        const C = window.__ofis.scene.getScene('Cut');
        if (C.chc) return true;
        C.end();
        return false;
      });
      if (has) break;
      await pg.waitForTimeout(400);
    }
    // seçim paneline kadar ilerlet, satırı bitir, düğmeler belirsin
    await pg.evaluate(() => {
      const C = window.__ofis.scene.getScene('Cut');
      let g = 0;
      while (C.i < C.chc.at && g++ < 20) {
        for (let k = 0; k < 300 && C.typing; k++) C.update(0, 16);
        C.next();
      }
      for (let k = 0; k < 300 && C.typing; k++) C.update(0, 16);
      for (let k = 0; k < 40; k++) C.update(0, 16);
    });
    await pg.waitForTimeout(500);
  };
  // 1) boss öncesi (Bedo, Pazartesi): dört düğme, etki satırı + ilişki
  await open(5, 749.9);
  await shot('buton-bedo');
  // 2) Karşı çık → kural kartı + SEÇİM çipi; Bedo öfkeli doğar
  await pg.evaluate(() => {
    const C = window.__ofis.scene.getScene('Cut');
    C.chc.clock.doneAt = C.clk - 300;
    C.choose('b');
    for (let k = 0; k < 300 && C.typing; k++) C.update(0, 16);
    C.end();
  });
  await pg.waitForFunction(() => !window.__ofis.scene.getScene('Game').revealing, null, { timeout: 30000 });
  await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game'),
      e = G.bosses.find((x) => x.type === 'bedo' && !x.dead);
    if (e) {
      e.x = G.p.x + 70;
      e.y = G.p.y - 30;
    }
    G.p.hp = G.p.maxHp;
  });
  await pg.waitForTimeout(700);
  await shot('ofkeli-bedo-hud');
  // bildirim kalkınca HUD'da SEÇİM çipi
  await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game');
    G.p.hp = G.p.maxHp;
  });
  await pg.waitForTimeout(4500);
  await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game');
    G.paused = true;
  });
  await shot('hud-cip');
  // 3) müdür (Salı 15:00)
  await open(6, 599.9);
  await shot('buton-mudur');
  // 4) Murat (10:30): Murat önce yürüyerek ekrana girer; yavaş headless telefonda terfi kartı araya girer, yalnız PC
  if (!touch) {
    await open(6, 149.9);
    await shot('buton-murat');
  }
  await ctx.close();
}
await b.close();
console.log('ERR', JSON.stringify(errs));
if (errs.length) process.exit(1);
