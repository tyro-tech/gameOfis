// G/D Survivor evrim kuralı + zarf açılış anı kareleri (CEO 2026-12-18): telefon 402×874 DPR 3 ve PC 1920×1080.
// Önce `npm run game:build`; sessiz (?test, --mute-audio, of_mute=1).
//   node game/tools/playtests/2026-12-18-survivor-evo-shots.mjs [klasör]   (ONLY=phone|pc)
//   → <klasör>/<view>-stamp-{1..4}.png  kaşe dizisi (12:00 sonrası boss zarfı, evrim; UI saati ×0,04 yavaş çekimle yakalanır)
//     <view>-triple.png                 3'lü ödül (zar zorla 0)
//     <view>-karne.png                  run sonu formunda ipucu satırı
//     <view>-handbook-{top,recipes,end}.png El Kitabı Silahlar sekmesi, "Kurum İçi Tarifler" (açık / görülen / kilitli)
//     probe.json
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.resolve(process.argv[2] || path.join(here, '../docs/generated/survivor-evo'));
mkdirSync(OUT, { recursive: true });
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
const PORT = await new Promise((res) => {
  const srv = net.createServer().listen(0, () => {
    const p = srv.address().port;
    srv.close(() => res(p));
  });
});
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], {
  cwd: here,
  detached: true,
});
const stop = () => {
  try {
    process.kill(-server.pid);
  } catch {
    /* zaten kapalı */
  }
};
process.on('exit', stop);
await new Promise((res, rej) => {
  const to = setTimeout(() => rej(new Error('vite preview başlamadı')), 30000);
  server.stdout.on('data', (d) => String(d).includes(String(PORT)) && (clearTimeout(to), res()));
});
const SAVE = {
  seenTut: true,
  seenProlog: true,
  seenOpening: true,
  day: 2,
  runs: 4,
  wins: 2,
  gold: 420,
  prefs: { mode: 'survivor', persona: 'pinar' },
};
const VIEWS = [
  ['phone', { viewport: { width: 402, height: 874 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true }],
  ['pc', { viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 }],
];
const b = await chromium.launch({ args: ['--mute-audio'] });
const probe = {};
const errs = [];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function open(vp, q, sv) {
  const ctx = await b.newContext(vp);
  const pg = await ctx.newPage();
  pg.setDefaultTimeout(120000);
  pg.on('pageerror', (e) => errs.push(`PAGE ${e.message}`));
  pg.on('console', (m) => m.type() === 'error' && errs.push(`CONSOLE ${m.text()}`));
  await pg.goto(`http://localhost:${PORT}/?test${q}`);
  await pg.waitForFunction(() => window.__ofis?.scene.getScenes(true).length > 0, null, { timeout: 60000 });
  await pg.evaluate((s) => {
    localStorage.clear();
    localStorage.setItem('of_mute', '1');
    localStorage.setItem('of_ride', '0');
    localStorage.setItem('of_save_phaser_v1', JSON.stringify(s));
  }, sv);
  await pg.reload();
  await pg.waitForFunction(
    () => window.__ofis?.scene.isActive('Title') || window.__ofis?.scene.isActive('Modes'),
    null,
    { timeout: 60000 },
  );
  return { ctx, pg };
}

/** UI sahnesinin saatini yavaşlat (kaşe ~1,3 sn → ~8,7 sn): ekran görüntüsü zamanlaması yükte de tutar */
const uiSlow = (pg, k) =>
  pg.evaluate((k) => {
    const U = window.__ofis.scene.getScene('UI');
    U.tweens.timeScale = k;
    U.time.timeScale = k;
  }, k);

/** Zarfı kahramanın ayağına düşür, toplanana dek adımla; dönen: zarfLast + evoLog */
const dropZarf = (pg, src, roll) =>
  pg.evaluate(
    ([src, roll]) => {
      const G = window.__ofis.scene.getScene('Game'),
        U = window.__ofis.scene.getScene('UI'),
        n0 = U.zarfShown;
      G.zarfRng = { next: () => roll, seed: 0 };
      G.dropPick('zarf', G.p.x, G.p.y, src);
      for (let f = 0; f < 20 && G.picks.some((p) => p.k === 'zarf' && !p.got); f++) G.step(1 / 60);
      return { n0, evoLog: G.evoLog.slice(), w: { ...G.w }, pas: { ...G.pas }, t: G.t };
    },
    [src, roll],
  );

for (const [view, vp] of VIEWS) {
  if (ONLY && !ONLY.includes(view)) continue;
  const p = (probe[view] = {});
  const shot = (n) => pg.screenshot({ path: path.join(OUT, `${view}-${n}.png`) });
  // --- run: Mülakat Günü, Pınar; 12:00'ye atla, olay kuyruğu boş (boss/elit gelmez, kare temiz) ---
  let { ctx, pg } = await open(vp, '&iv=1&modes=0', SAVE);
  await pg.evaluate(() =>
    window.__ofis.scene
      .getScene('Title')
      .scene.start('Game', { persona: 'pinar', seed: 7, manual: true, iv: true }),
  );
  await pg.waitForFunction(
    () => window.__ofis.scene.isActive('UI') && window.__ofis.scene.getScene('Game').p,
  );
  p.jump = await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game'),
      tl = G.timeline,
      end = tl.q.find((e) => e.do === 'end');
    G.iv.card = 0;
    tl.q = tl.q.filter((e) => e === end);
    G.t = end.t / 3 + 2; // 12:00 = 09:00–18:00'in üçte biri; +2 oyun sn
    G.en.length = 0;
    G.w = { latte: 3, atas: 2 };
    G.pas = { espresso: 1 };
    G.recompute?.();
    for (let f = 0; f < 30; f++) G.step(1 / 60);
    return { t: +G.t.toFixed(1), end: end.t, rule: G.evoRule && G.evoRule.src };
  });
  await sleep(400);
  // 1) kaşe dizisi: yavaş çekim, 4 kare
  await uiSlow(pg, 0.04);
  p.stamp = await dropZarf(pg, 'boss', 0.99);
  const t0 = Date.now();
  for (const [i, ms] of [
    [1, 1200],
    [2, 4800],
    [3, 13000],
    [4, 29000],
  ]) {
    await sleep(Math.max(0, ms - (Date.now() - t0)));
    await shot(`stamp-${i}`);
  }
  p.stampUi = await pg.evaluate(() => window.__ofis.scene.getScene('UI').zarfLast);
  await uiSlow(pg, 1);
  await sleep(1800);
  // 2) 3'lü ödül: evrim + en düşük kademeli silah + en düşük kademeli pasif
  await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game');
    G.w = { kart: 3, atas: 2, excel: 1 };
    G.pas = { terfi: 1, monitor: 2 };
    G.recompute?.();
  });
  await uiSlow(pg, 0.15);
  p.triple = await dropZarf(pg, 'boss', 0);
  await sleep(4600);
  await shot('triple');
  p.tripleUi = await pg.evaluate(() => window.__ofis.scene.getScene('UI').zarfLast);
  await uiSlow(pg, 1);
  await sleep(1800);
  // 3) karne: Excel son kademede, Pivot açılmamış → ipucu satırı
  await pg.evaluate(() => {
    const G = window.__ofis.scene.getScene('Game');
    G.w = { excel: 3, atas: 2 };
    G.endInterview(false);
  });
  await sleep(2500);
  p.karne = await pg.evaluate(() => {
    const U = window.__ofis.scene.getScene('UI'),
      texts = [];
    const walk = (o) => {
      if (o.type === 'Text' && o.visible) texts.push(o.text);
      if (o.list) o.list.forEach(walk);
    };
    U.children.list.forEach(walk);
    const sv = JSON.parse(localStorage.getItem('of_save_phaser_v1'));
    return { hint: texts.filter((t) => /tanışmadı/.test(t)), evoSeen: sv.evoSeen, evoHint: sv.evoHint };
  });
  await shot('karne');
  await ctx.close();

  // --- 4) Kat Rehberi: lobi → danışma → El Kitabı → Silahlar, liste sonu ---
  ({ ctx, pg } = await open(vp, view === 'phone' ? '&modes' : '', {
    ...SAVE,
    runs: 6,
    evoSeen: ['venti'],
    evoHint: ['pivot'],
  }));
  await pg.waitForFunction(() => window.__ofis.scene.isActive('Modes'), null, { timeout: 60000 });
  await sleep(800);
  const q0 = await pg.evaluate(() => ({
    ...window.__ofis.scene.getScene('Modes').probe,
    s: window.__layout.current.s,
  }));
  const mid = (r) => ({ x: (r.x + r.w / 2) * q0.s, y: (r.y + r.h / 2) * q0.s });
  const click = async (r) => {
    const m = mid(r);
    if (view === 'phone') await pg.touchscreen.tap(m.x, m.y);
    else await pg.mouse.click(m.x, m.y);
  };
  await click(q0.deskTap);
  await pg.waitForFunction(() => window.__ofis.scene.getScene('Modes').probe.desk.open === 'desk');
  const items = await pg.evaluate(() => window.__ofis.scene.getScene('Modes').probe.desk.items);
  await click(items.find((i) => i.id === 'handbook'));
  await pg.waitForFunction(() => window.__ofis.scene.getScene('Modes').probe.desk.open === 'handbook');
  await sleep(300);
  const tabs = await pg.evaluate(() => window.__ofis.scene.getScene('Modes').probe.desk.tabs);
  await click(tabs.find((t) => t.id === 'weapons'));
  await pg.waitForFunction(() => window.__ofis.scene.getScene('Modes').probe.desk.tab === 'weapons');
  await sleep(400);
  await shot('handbook-top');
  // tarif başlığına kadar kaydır (açık + görülen satırlar başlığın hemen altında), sonra liste sonu (kilitliler)
  for (let i = 0; i < 80; i++) {
    await pg.keyboard.press('ArrowDown');
    const on = await pg.evaluate(() => {
      const S = window.__ofis.scene.getScene('Modes'),
        H = S.scale.height / (S.cameras.main.zoom || 1); // mantıksal yükseklik
      let y = null;
      const walk = (o) => {
        if (o.type === 'Text' && o.text === 'KURUM İÇİ TARİFLER') y = o.getBounds().y;
        if (o.list) o.list.forEach(walk);
      };
      S.children.list.forEach(walk);
      return y != null && y < H * 0.3;
    });
    if (on) break;
  }
  await sleep(500);
  await shot('handbook-recipes');
  for (let i = 0; i < 80; i++) await pg.keyboard.press('ArrowDown');
  await sleep(500);
  await shot('handbook-end');
  p.handbook = await pg.evaluate(() => {
    const rows = window.__ofis.scene.getScene('Modes').probe.desk.rows;
    return { recipes: rows.filter((r) => r.includes('→') || r.startsWith('? ·')) };
  });
  await ctx.close();
}
await b.close();
stop();
writeFileSync(path.join(OUT, 'probe.json'), JSON.stringify({ probe, errs }, null, 2));
console.log(JSON.stringify({ probe, errs }, null, 1).slice(0, 6000));
process.exit(errs.length ? 1 : 0);
