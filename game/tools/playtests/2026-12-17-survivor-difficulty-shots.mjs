// Mülakat Günü zorluk ayarı (2026-12-17, Bedo) önce/sonra kareleri: telefon 402×874 DPR 3 (geniş kamera z3), aynı tohum
// ve persona, 10:00 / 13:00 / 15:30 / 17:30 anları. Kahraman ölmesin diye can yarının altına inince doldurulur (kare
// yoğunluğu gösterir, hayatta kalmayı değil); terfi kartı ilk seçenek. Sessiz (?test, --mute-audio, of_mute=1).
//   OFIS_URL=http://localhost:4173 node game/tools/playtests/2026-12-17-survivor-difficulty-shots.mjs <klasör> [önek]
//   → <klasör>/<önek>-{1000,1300,1530,1730}.png, <önek>-probe.json (canlı düşman, ekrandaki, zoom, kahraman seviyesi)
//   SEED=7 PERSONA=pinar FORM=1 (kuşatma/süpürme anları: <önek>-ring-1500.png, <önek>-sweep-1530.png)
//   DRAIN=1 (temas tavanı, 2026-12-18): 17:30'dan sonra can doldurulur, kahraman kalabalıkta durur; can %55'e inince
//   <önek>-drain-1730.png, sonra ölüme dek can izi probe.json'da (drain: [sn, can]) → tam candan ölüm süresi
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const URL = process.env.OFIS_URL;
if (!URL) throw new Error('OFIS_URL gerekli (vite preview ya da dev)');
const OUT = path.resolve(process.argv[2] || 'docs/generated/survivor-difficulty');
const PRE = process.argv[3] || 'shot';
mkdirSync(OUT, { recursive: true });
const SEED = +(process.env.SEED || 7),
  PERSONA = process.env.PERSONA || 'pinar';
// FORM=1: diziliş anları da (15:00 kuşatma kapanırken, 15:30 çift süpürme geçerken), önce/sonra karşılaştırması
const MARKS = [
  ['1000', 100],
  ['1300', 400],
  ...(process.env.FORM === '1'
    ? [
        ['ring-1500', 612],
        ['sweep-1530', 653],
      ]
    : []),
  ['1530', 650],
  ['1730', 850],
].sort((a, b) => a[1] - b[1]);
const b = await chromium.launch({ args: ['--mute-audio'] });
const ctx = await b.newContext({
  viewport: { width: 402, height: 874 },
  deviceScaleFactor: 3,
  hasTouch: true,
  isMobile: true,
});
const pg = await ctx.newPage();
pg.setDefaultTimeout(240000);
const errs = [];
pg.on('pageerror', (e) => errs.push(e.message));
await pg.goto(`${URL}/?test&modes=0&ocak=0&iv=1`);
await pg.waitForFunction(() => window.__ofis?.scene.getScenes(true).length > 0, null, { timeout: 30000 });
await pg.evaluate(() => {
  localStorage.clear();
  localStorage.setItem('of_mute', '1');
  localStorage.setItem('of_ride', '0');
  localStorage.setItem(
    'of_save_phaser_v1',
    JSON.stringify({ seenTut: true, seenProlog: true, seenOpening: true, day: 2, runs: 4, wins: 2 }),
  );
});
await pg.reload();
await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 30000 });
await pg.evaluate(
  ([persona, seed]) =>
    window.__ofis.scene.getScene('Title').scene.start('Game', { persona, seed, manual: true, iv: true }),
  [PERSONA, SEED],
);
await pg.waitForFunction(
  () => window.__ofis.scene.isActive('UI') && window.__ofis.scene.getScene('Game').p,
  null,
  { timeout: 20000 },
);
await pg.evaluate(() => (window.__ofis.scene.getScene('Game').iv.card = 0));
const probe = {};
for (const [k, T] of MARKS) {
  probe[k] = await pg.evaluate((T) => {
    const G = window.__ofis.scene.getScene('Game');
    for (let f = 0; f < 200000 && !G.over && G.t < T; f++) {
      if (!G.revealing)
        G.joy = { ox: 200, oy: 400, x: 200 + Math.cos(f / 90) * 50, y: 400 + Math.sin(f / 70) * 50 };
      G.step(1 / 20);
      if (G.p.hp < G.p.maxHp * 0.5) G.p.hp = G.p.maxHp;
      if (G.choosing) G.choose(G.options[0]);
    }
    G.joy = null;
    const live = G.en.filter((e) => !e.dead);
    return {
      t: +G.t.toFixed(1),
      rt: +G.rt.toFixed(1),
      alive: live.length,
      onScreen: live.filter((e) => G.onScreen(e)).length,
      zoom: G.cameras.main.zoom,
      lv: G.p.level,
    };
  }, T);
  // boss giriş kartı gerçek saatle oynar: kapanmazsa dokunarak geç (sahne karesi; kart geçişi kendi korumasıyla)
  for (let i = 0; i < 40; i++) {
    const busy = await pg.evaluate(
      () =>
        !!window.__ofis.scene.getScene('UI').intro?.active || window.__ofis.scene.getScene('Game').revealing,
    );
    if (!busy) break;
    await pg.waitForTimeout(500);
    if (i > 6) await pg.touchscreen.tap(201, 437);
  }
  await pg.waitForTimeout(200);
  await pg.screenshot({ path: path.join(OUT, `${PRE}-${k}.png`) });
}
if (process.env.DRAIN === '1') {
  const shot = async (k) => pg.screenshot({ path: path.join(OUT, `${PRE}-${k}.png`) });
  const run = (stop) =>
    pg.evaluate((stop) => {
      const G = window.__ofis.scene.getScene('Game');
      if (stop === 'start') {
        G.p.hp = G.p.maxHp;
        G.__dr = { t0: G.t, rt0: G.rt, tr: [] };
        return null;
      }
      G.joy = null;
      for (let f = 0; f < 20 * 30 && !G.over && G.p.hp > 0; f++) {
        if (G.choosing) G.choose(G.options[0]);
        G.step(1 / 20);
        G.__dr.tr.push([+((G.__dr.tr.length + 1) / 20).toFixed(2), Math.round(G.p.hp)]);
        if (stop === 'half' && G.p.hp <= G.p.maxHp * 0.55) break;
      }
      const near = G.en.filter((e) => !e.dead && Math.hypot(e.x - G.p.x, e.y - G.p.y) < 24).length;
      return { maxHp: G.p.maxHp, hp: Math.round(G.p.hp), near, over: !!G.over, tr: G.__dr.tr };
    }, stop);
  await run('start');
  const half = await run('half');
  await pg.waitForTimeout(200);
  await shot('drain-1730');
  const end = await run('end');
  const dead = end.tr.find(([, h]) => h <= 0);
  probe.drain = {
    maxHp: half.maxHp,
    nearAtShot: half.near,
    hpAtShot: half.hp,
    secToShot: half.tr.at(-1)?.[0],
    secToDeath: dead?.[0] ?? null,
    trace: end.tr.filter((_, i) => i % 5 === 0),
  };
}
await b.close();
writeFileSync(
  path.join(OUT, `${PRE}-probe.json`),
  JSON.stringify({ seed: SEED, persona: PERSONA, probe, errs }, null, 2),
);
console.log(JSON.stringify({ probe, errs }));
if (errs.length) process.exit(1);
