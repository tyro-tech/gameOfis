#!/usr/bin/env node
// Faz 3 R22 Işıklar kapandı önizleme kareleri: 3. hafta Cuma 17:29 (ışık açık) / 17:31 (Bedo karartması + VT323
// sistem satırı + persona tepkisi), boss renk kayması %66 ve %33 (gündüz Bedo, karanlıkta GM). R22 açık (Cenk onayı
// 2026-12-02): kareler kancasız (`?f3` yok), sevkiyattaki kapıyla alınır. Gün testi: 3. hafta Perşembe 17:31'de
// karanlık yok (renk kayması güne bağlı değil, açık). Kapalı kapı birim testte (systems/lights.test.ts). Telefon 402×874 (DPR 2). Önce: npm run game:build. Sessiz (?test,
// --mute-audio, of_mute=1). Kullanım: node game/tools/dark-shots.mjs [çıktı klasörü]
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { chromium } from 'playwright';

const here = path.dirname(fileURLToPath(import.meta.url));
const gameDir = path.resolve(here, '..');
const out = path.resolve(process.argv[2] ?? path.join(gameDir, '../docs/ux/playtests/2026-12-02-faz3-dark'));
mkdirSync(out, { recursive: true });
const PORT = await new Promise((res) => {
  const srv = net.createServer().listen(0, () => {
    const p = srv.address().port;
    srv.close(() => res(p));
  });
});
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { cwd: gameDir });
await new Promise((res, rej) => {
  const to = setTimeout(() => rej(new Error('vite preview başlamadı')), 20000);
  server.stdout.on('data', (d) => String(d).includes(String(PORT)) && (clearTimeout(to), res()));
});
// 3. hafta Cuma (day 14 → hafta 3, gün 4), final görülmemiş
const SAVE = {
  seenTut: true,
  seenProlog: true,
  day: 14,
  gold: 0,
  earned: 0,
  up: {},
  runs: 14,
  wins: 14,
  fesih: 0,
};
const b = await chromium.launch({ args: ['--mute-audio'] });
const errs = [];
let fail = 0;
const ok = (c, m) => (console.log(`${c ? 'OK  ' : 'FAIL'} ${m}`), c || fail++);
try {
  const ctx = await b.newContext({
    viewport: { width: 402, height: 874 },
    deviceScaleFactor: 2,
    hasTouch: true,
  });
  const pg = await ctx.newPage();
  pg.on('pageerror', (e) => errs.push(`PAGE ${e.message}`));
  pg.on('console', (m) => m.type() === 'error' && errs.push(`CONSOLE ${m.text()}`));
  // headless kare hızı düşük: boss giriş kartı (UI zamanlayıcısı) kendiliğinden kapanmaz; kareden önce kaldır
  const shot = async (name) => {
    await pg.evaluate(() => {
      const U = window.__ofis.scene.getScene('UI');
      U.intro?.destroy();
      U.intro = undefined;
      window.__ofis.scene.getScene('Game').holdForReveal(false);
    });
    await pg.waitForTimeout(700);
    await pg.screenshot({ path: path.join(out, `402-${name}.png`) });
  };
  const wait = (ms) => pg.waitForTimeout(ms);
  const start = async (q, sv = SAVE) => {
    await pg.goto(`http://localhost:${PORT}/${q}`);
    await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 20000 });
    await pg.evaluate((sv) => {
      localStorage.clear();
      localStorage.setItem('of_mute', '1');
      localStorage.setItem('of_save_phaser_v1', JSON.stringify(sv));
    }, sv);
    await pg.reload();
    await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 20000 });
    await pg.evaluate(() =>
      window.__ofis.scene.getScene('Title').scene.start('Game', { persona: 'pinar', seed: 7, manual: true }),
    );
    await pg.waitForFunction(() => window.__ofis.scene.isActive('UI'), null, { timeout: 10000 });
  };
  // dünya saatine kadar adımla (kahraman ölmez, kart ilk seçenek); giriş kartı açıksa gerçek zamanda kapanmasını bekle
  const runTo = async (t, maxSec = 30) => {
    for (;;) {
      const st = await pg.evaluate(
        ([t, maxSec]) => {
          const G = window.__ofis.scene.getScene('Game'),
            dt = 1 / 20,
            rt0 = G.rt;
          while (G.t < t && !G.over && G.rt - rt0 < maxSec) {
            G.joy = { ox: 200, oy: 400, x: 200 + Math.cos(G.rt) * 40, y: 400 + Math.sin(G.rt * 0.8) * 40 };
            G.step(dt);
            G.p.hp = G.p.maxHp;
            if (G.choosing) G.choose(G.options[0]);
            if (G.revealing) return { t: G.t, rev: true };
          }
          G.joy = null;
          return { t: G.t, rev: false, over: G.over };
        },
        [t, maxSec],
      );
      if (st.over) throw new Error(`gün erken bitti t=${st.t}`);
      if (st.t >= t) return st;
      if (!st.rev) continue;
      await pg.waitForFunction(() => !window.__ofis.scene.getScene('Game').revealing, null, {
        timeout: 10000,
      });
      await wait(200);
    }
  };
  // `pin`: boss canını bu oranda tut (kahramanın silahları kareden önce bitirmesin)
  const simSec = (sec, pin = null) =>
    pg.evaluate(
      ([sec, pin]) => {
        const G = window.__ofis.scene.getScene('Game');
        for (let i = 0; i < sec * 20; i++) {
          G.step(1 / 20);
          G.p.hp = G.p.maxHp;
          if (pin) for (const e of G.bosses) if (e.type === pin[0] && !e.dead) e.hp = e.maxhp * pin[1];
          if (G.choosing) G.choose(G.options[0]);
        }
      },
      [sec, pin],
    );
  const near = (type, frac) =>
    pg.evaluate(
      ([type, frac]) => {
        const G = window.__ofis.scene.getScene('Game'),
          e = G.bosses.find((b) => b.type === type && !b.dead);
        if (!e) return null;
        e.x = G.p.x + 36;
        e.y = G.p.y - 28;
        // çevreyi boşalt: halka okunsun (kozmetik kare)
        for (const x of G.en)
          if (!x.boss && !x.dead && Math.hypot(x.x - G.p.x, x.y - G.p.y) < 90) G.kill(x, true);
        if (frac != null) e.hp = e.maxhp * frac;
        return { hp: e.hp / e.maxhp, cs: e.cs ?? null };
      },
      [type, frac],
    );
  const state = () =>
    pg.evaluate(() => {
      const G = window.__ofis.scene.getScene('Game'),
        m = 540 + Math.floor((540 * Math.min(G.t, 900)) / 900);
      return {
        clock: `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`,
        dark: +G.dark.toFixed(3),
        lightsOut: G.lightsOut,
        lightsDone: G.lightsDone,
        darkBy: G.darkBy,
        shift: G.shift,
      };
    });

  // --- sevkiyat (kancasız): R22 açık ---
  await start('?test');
  let s = await state();
  ok(s.lightsOut && s.shift, `kancasız: 3. hafta Cuma karartma + renk kayması (${JSON.stringify(s)})`);
  // gündüz Bedo (t 750): %66 ve %33 renk kayması
  await runTo(752);
  await near('bedo', 0.6);
  await simSec(0.6, ['bedo', 0.6]);
  let r = await near('bedo', null);
  ok(r?.cs?.k === 1, `Bedo %60 → evre 1 (${JSON.stringify(r)})`);
  await wait(300);
  await shot('3-bedo-66');
  await near('bedo', 0.3);
  await simSec(0.6, ['bedo', 0.3]);
  r = await near('bedo', null);
  ok(r?.cs?.k === 2, `Bedo %30 → evre 2 (${JSON.stringify(r)})`);
  await wait(300);
  await shot('4-bedo-33');
  // 17:29: ışık açık
  await runTo(849.2);
  s = await state();
  ok(s.clock === '17:29' && s.dark === 0 && !s.lightsDone, `17:29 ışık açık (${JSON.stringify(s)})`);
  await wait(400);
  await shot('1-1729-once');
  // 17:30: GM girer (kart), kart kapanınca Bedo ışığı kapatır
  await runTo(851.7);
  await simSec(0.1);
  s = await state();
  ok(s.lightsDone && s.darkBy === 'r22', `17:30 sonrası karartma tetiklendi (${JSON.stringify(s)})`);
  // iniş hızı: hedefe 2 sn (headless kare hızı düşük, gerçek süre ölçülmez; hız parametresi ölçülür)
  const rate = await pg.evaluate(() => window.__ofis.scene.getScene('Game').darkRate * 2000);
  ok(Math.abs(rate - 0.887) < 0.02, `2 sn iniş: hız × 2000 ms ≈ hedef düzey (${rate.toFixed(3)})`);
  // headless ~2 kare/sn (rAF kısıtlı, kare süresi ≤ 1/60 sn'ye kırpılır): gerçek zamanlı iniş beklenmez, sona alınır
  await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game');
    G.dark = G.darkMax;
  });
  await wait(600);
  s = await state();
  ok(Math.abs(s.dark - 0.887) < 0.01, `hedef düzey ≈ 0,89 (alfa 0,55): ${s.dark}`);
  await shot('2-1731-sonra-sistem-satiri');
  await simSec(2.6);
  await wait(500);
  await shot('2b-1731-persona-tepkisi');
  // GM karanlıkta, %66 ve %33
  await near('gm', 0.6);
  await simSec(0.6, ['gm', 0.6]);
  r = await near('gm', null);
  ok(r?.cs?.k === 1, `GM %60 → evre 1 (${JSON.stringify(r)})`);
  await wait(300);
  await shot('5-gm-karanlik-66');
  await near('gm', 0.3);
  await simSec(0.6, ['gm', 0.3]);
  r = await near('gm', null);
  ok(r?.cs?.k === 2, `GM %30 → evre 2 (${JSON.stringify(r)})`);
  await wait(300);
  await shot('6-gm-karanlik-33');
  // 18:00 GM hâlâ ofiste: karanlık devralınır, düzey sıçramaz
  for (let i = 0; i < 40 && (await state()).darkBy !== 'gm'; i++) await simSec(1, ['gm', 0.3]);
  s = await state();
  ok(
    s.darkBy === 'gm' && Math.abs(s.dark - 0.887) < 0.01,
    `18:00 GM anı devraldı, sıçrama yok (${JSON.stringify(s)})`,
  );

  // --- başka gün: 3. hafta Perşembe (day 13), kancasız ---
  await start('?test', { ...SAVE, day: 13, runs: 13, wins: 13 });
  s = await state();
  ok(!s.lightsOut && s.shift, `Perşembe: karartma yok, renk kayması açık (${JSON.stringify(s)})`);
  await runTo(853);
  await simSec(0.2);
  await wait(800);
  s = await state();
  ok(s.dark === 0 && !s.lightsDone, `Perşembe: 17:31'de karanlık yok (${JSON.stringify(s)})`);
  await shot('7-persembe-1731');
} finally {
  await b.close();
  server.kill();
}
ok(!errs.length, `konsol/sayfa hatası yok ${errs.join(' | ')}`);
console.log(`kareler: ${out}`);
process.exit(fail ? 1 : 0);
