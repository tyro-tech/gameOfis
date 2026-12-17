#!/usr/bin/env node
// Faz 3 R16 Yıllık Hedefler önizleme kareleri (docs/ux/faz3-goals-screens.md): Sicil Karne + Hedefler (kapalı, akordeon
// açık), terfi kilitli B şeridi + baloncuk, tutanak "HEDEF TAMAM", başlıkta Sicil rozeti, Özlük kilitli kalemler,
// Karne başlığında kazanılan mühür damgaları + Mühür akordeonu.
// R19: Özlük sözleşme seçicisi + alt sayfa, Danışman terfisi 1/2 · 2/2.
// Telefon 402×874 (DPR 2). Önce: npm run game:build. Sessiz (?test, --mute-audio, of_mute=1). R16 + R19 canlıda
// açık (2026-12-02): kare kancasız (`?f3` yok) alınır, sevkiyattaki kapıyı gösterir.
// Kullanım: node game/tools/goals-shots.mjs [çıktı klasörü]
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { chromium } from 'playwright';

const here = path.dirname(fileURLToPath(import.meta.url));
const gameDir = path.resolve(here, '..');
const out = path.resolve(
  process.argv[2] ?? path.join(gameDir, '../docs/ux/playtests/2026-12-02-faz3-goals-impl'),
);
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
const URL = `http://localhost:${PORT}/?test`;
const b = await chromium.launch({ args: ['--mute-audio'] });
const errs = [];
// yeni oyuncu, 2 mesai sonrası: hedefler sürüyor, biri bitmiş (görülmemiş: YENİ / +N)
const SAVE = {
  seenTut: true,
  seenProlog: true,
  day: 2,
  gold: 640,
  earned: 900,
  schema: 12, // şema 12 göçü şemasız kaydın Özlük'ünü iade eder
  up: { sigorta: 1 },
  runs: 2,
  wins: 2,
  fesih: 0,
  kills: 420,
  seenUnlock: ['ibo'],
  bestKills: 212,
  bestPay: 90,
  friWins: 0,
  evoSeen: ['venti'],
  stats: {
    secs: 640,
    streak: 2,
    bestStreak: 2,
    per: { pinar: { runs: 2, wins: 2, bestKills: 212, bestPay: 90, bestLv: 9, perks: {} } },
    boss: { kuyruk: { kills: 1, best: 52 } },
  },
  goals: { v: 1, c: { 'kw:latte': 212, maxW: 3 }, done: ['m_excel'], seen: [] },
};
try {
  const ctx = await b.newContext({
    viewport: { width: 402, height: 874 },
    deviceScaleFactor: 2,
    hasTouch: true,
  });
  const pg = await ctx.newPage();
  pg.on('pageerror', (e) => errs.push(`PAGE ${e.message}`));
  pg.on('console', (m) => m.type() === 'error' && errs.push(`CONSOLE ${m.text()}`));
  const shot = (name) => pg.screenshot({ path: path.join(out, `402-${name}.png`) });
  const wait = (ms) => pg.waitForTimeout(ms);
  const active = (k) => pg.waitForFunction((k) => window.__ofis?.scene.isActive(k), k, { timeout: 20000 });
  await pg.goto(URL);
  await pg.evaluate((sv) => {
    localStorage.clear();
    localStorage.setItem('of_mute', '1');
    localStorage.setItem('of_save_phaser_v1', JSON.stringify(sv));
  }, SAVE);
  await pg.reload();
  await active('Title');
  await wait(900);
  await shot('1-baslik-sicil-rozeti');

  // Sicil: Karne (sekme + +N), Hedefler (kapalı), akordeon açık (Tadil B)
  await pg.evaluate(() => window.__ofis.scene.getScene('Title').scene.start('Sicil'));
  await active('Sicil');
  await wait(500);
  await shot('2-sicil-karne');
  await pg.evaluate(() => window.__ofis.scene.getScene('Sicil').scene.restart({ tab: 'goals' }));
  await wait(500);
  await shot('3-sicil-hedefler');
  await pg.evaluate(() =>
    window.__ofis.scene.getScene('Sicil').scene.restart({ tab: 'goals', open: 'mod', fresh: ['m_excel'] }),
  );
  await wait(500);
  await shot('4-sicil-hedefler-tadil');

  // Özlük: hedefe bağlı kalemler kilitli
  await pg.evaluate(() =>
    window.__ofis.scene.getScene('Sicil').scene.start('Shop', { weekend: false, persona: 'pinar' }),
  );
  await active('Shop');
  await wait(500);
  await shot('5-ozluk-kilitli');

  // Terfi: Ice Latte SV3, B kilitli → A + şerit + 2 normal kart
  await pg.evaluate(() =>
    window.__ofis.scene.getScene('Shop').scene.start('Game', { persona: 'pinar', seed: 7, manual: true }),
  );
  await active('UI');
  await wait(400);
  await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game');
    G.w = { latte: 3, cay: 2 };
    G.pendingLv = 1;
    G.openLevelUp();
  });
  await wait(900);
  const strip = await pg.evaluate(() => {
    const U = window.__ofis.scene.getScene('UI'),
      G = window.__ofis.scene.getScene('Game');
    return {
      lockedB: G.lockedB,
      kinds: G.options.map((o) => `${o.kind}:${o.id}${o.br ? ':' + o.br : ''}`),
      tip: !!U.cards?.getData('openTip'),
    };
  });
  console.log('terfi', JSON.stringify(strip));
  await shot('6-terfi-kilitli');
  await pg.evaluate(() => window.__ofis.scene.getScene('UI').cards.getData('openTip')());
  await wait(400);
  await shot('7-terfi-baloncuk');
  // baloncuk açıkken dokunuş yalnız kapatır: kart seçilmez
  await pg.mouse.click(201, 700);
  await wait(300);
  const still = await pg.evaluate(() => window.__ofis.scene.getScene('Game').choosing);
  console.log('baloncuk dokunuşu sonrası terfi açık:', still);
  await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game');
    G.choose(G.options[1]);
  });
  await wait(400);

  // Tutanak: bu run'da 3 hedef biter (o_zimmet 3. mesai, m_latte 260, t_kosu 320 ticket) → 2 satır + "+1 daha"
  await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game');
    G.gl.kw.latte = 48;
    G.p.kills = 320;
    G.t = 455;
    G.end(false);
  });
  await wait(1400);
  await shot('8-tutanak-hedef-tamam');

  // Mühür: 3 mühür kazanılmış kayıt → Karne başlığında damgalar, Hedefler'de Mühür akordeonu (biten satırda damga)
  await pg.evaluate((sv) => {
    sv.goals = { ...sv.goals, done: [...sv.goals.done, 'c_boss', 'c_seri', 'c_final'], seen: [] };
    localStorage.setItem('of_save_phaser_v1', JSON.stringify(sv));
  }, SAVE);
  await pg.reload();
  await active('Title');
  await pg.evaluate(() => window.__ofis.scene.getScene('Title').scene.start('Sicil'));
  await active('Sicil');
  await wait(500);
  await shot('9-sicil-karne-muhur');
  await pg.evaluate(() =>
    window.__ofis.scene.getScene('Sicil').scene.restart({ tab: 'goals', open: 'seal', fresh: [] }),
  );
  await wait(500);
  await pg.mouse.move(201, 500);
  await pg.mouse.wheel(0, 2000);
  await wait(400);
  await shot('10-sicil-hedefler-muhur');

  // R19 Sözleşme: Özlük seçici satırı + alt sayfa (Yarı Zamanlı ve Danışman hedefi bitmiş, Proje kilitli)
  await pg.evaluate((sv) => {
    sv.goals = { ...sv.goals, done: [...sv.goals.done, 's_yari', 's_danisman'] };
    sv.goals.seen = [...sv.goals.done];
    sv.contract = 'belirsiz';
    localStorage.setItem('of_save_phaser_v1', JSON.stringify(sv));
  }, SAVE);
  await pg.reload();
  await active('Title');
  await pg.evaluate(() =>
    window.__ofis.scene.getScene('Title').scene.start('Shop', { weekend: false, persona: 'pinar' }),
  );
  await active('Shop');
  await wait(500);
  await shot('11-ozluk-sozlesme');
  await pg.evaluate(() =>
    window.__ofis.scene.getScene('Shop').children.getByName('contractRow').list[0].emit('pointerup'),
  );
  await wait(400);
  await shot('12-ozluk-sozlesme-sayfa');
  await pg.evaluate(() => {
    const sheet = window.__ofis.scene.getScene('Shop').children.getByName('contractSheet');
    sheet.getByName('contract:danisman').list[0].emit('pointerup');
  });
  await wait(500);
  const picked = await pg.evaluate(() => JSON.parse(localStorage.getItem('of_save_phaser_v1')).contract);
  console.log('sözleşme seçildi:', picked);
  // Danışman: terfide aynı ekranda 2 seçim ("1/2", "2/2")
  await pg.evaluate(() =>
    window.__ofis.scene.getScene('Shop').scene.start('Game', { persona: 'pinar', seed: 11, manual: true }),
  );
  await active('UI');
  await wait(400);
  await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game');
    G.pendingLv = 1;
    G.openLevelUp();
  });
  await wait(900);
  await shot('13-terfi-danisman-1');
  const d2 = await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game');
    G.choose(G.options[0]);
    return { contract: G.contract, i: G.pickI, n: G.pickN, left: G.options.length, choosing: G.choosing };
  });
  console.log('danışman', JSON.stringify(d2));
  await wait(500);
  await shot('14-terfi-danisman-2');
} finally {
  await b.close();
  server.kill();
}
console.log('kareler:', out);
console.log('ERR', errs);
process.exit(errs.length ? 1 : 0);
